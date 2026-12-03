const router = require("express").Router();
const crypto = require("crypto");
const { ethers } = require("ethers");
const { Slot, Reservation, Transaction } = require("../models");
const { wrap, httpError, auth } = require("../middleware");
const { findOverlap, withLock, present } = require("../services");
const { getBookingEvent, expectedRefundPercent } = require("../chain");

router.use(auth);

// Create a Pending reservation (reserves the time window for 10 min while the user pays on-chain)
router.post("/", wrap(async (req, res) => {
  const { slotId, startTime, endTime, walletAddress } = req.body;
  if (!ethers.isAddress(walletAddress || "")) throw httpError(400, "Connect a valid wallet before booking");
  const slot = await Slot.findOne({ slotId: String(slotId || "").toUpperCase() });
  if (!slot) throw httpError(404, "Slot not found");
  if (slot.status !== "Available") throw httpError(400, `Slot is currently ${slot.status}`);

  const start = new Date(startTime), end = new Date(endTime);
  if (isNaN(start) || isNaN(end)) throw httpError(400, "Invalid start or end time");
  if (start.getTime() < Date.now() + 2 * 60 * 1000) throw httpError(400, "Start time must be at least 2 minutes in the future");
  const minutes = Math.round((end - start) / 60000);
  if (minutes < 30) throw httpError(400, "Minimum booking is 30 minutes");
  if (minutes > 24 * 60) throw httpError(400, "Maximum booking is 24 hours");

  const priceWei = ethers.parseUnits(slot.hourlyPrice.toFixed(2), 18);
  const amountWei = ((priceWei * BigInt(minutes)) / 60n).toString();

  const reservation = await withLock(slot.slotId, async () => {
    if (await findOverlap(slot._id, start, end)) throw httpError(409, "This slot is already booked for an overlapping time period");
    return Reservation.create({
      bookingId: "PK-" + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString("hex").toUpperCase(),
      user: req.user._id, slot: slot._id, slotId: slot.slotId, location: slot.location,
      hourlyPrice: slot.hourlyPrice, startTime: start, endTime: end, minutes, amountWei,
      walletAddress, status: "Pending",
    });
  });
  res.status(201).json(present(reservation));
}));

async function ownReservation(req) {
  const r = await Reservation.findById(req.params.id).catch(() => null);
  if (!r) throw httpError(404, "Reservation not found");
  if (String(r.user) !== String(req.user._id) && req.user.role !== "admin") throw httpError(403, "This reservation belongs to another user");
  return r;
}

// Confirm after on-chain payment: verifies the PaymentMade event before marking the slot Reserved
router.post("/:id/confirm", wrap(async (req, res) => {
  const r = await ownReservation(req);
  if (String(r.user) !== String(req.user._id)) throw httpError(403, "Not your reservation");
  if (r.status !== "Pending") throw httpError(400, `Reservation is already ${r.status}`);

  const { args } = await getBookingEvent(req.body.txHash, "PaymentMade", r.bookingId);
  const p = present(r);
  const ok = args.payer.toLowerCase() === r.walletAddress.toLowerCase() &&
    args.amount.toString() === r.amountWei &&
    Number(args.startTime) === p.startUnix && Number(args.endTime) === p.endUnix;
  if (!ok) throw httpError(400, "On-chain payment does not match this reservation");

  await withLock(r.slotId, async () => {
    if (await findOverlap(r.slot, r.startTime, r.endTime, r._id).then((o) => o && o.status === "Reserved")) {
      r.status = "Failed";
      await r.save();
      throw httpError(409, "Slot was booked by someone else. Cancel this booking ID on the contract to recover your tokens.");
    }
    r.status = "Reserved";
    r.paymentTxHash = req.body.txHash;
    await r.save();
  });
  await Transaction.create({
    user: r.user, bookingId: r.bookingId, slotId: r.slotId, type: "Parking Payment",
    amount: Number(p.amount), txHash: req.body.txHash, walletAddress: r.walletAddress,
  });
  res.json(present(r));
}));

// Payment failed / rejected: release the hold (never creates a confirmed booking)
router.post("/:id/fail", wrap(async (req, res) => {
  const r = await ownReservation(req);
  if (r.status === "Pending") { r.status = "Failed"; await r.save(); }
  res.json({ status: r.status });
}));

// Cancel: user calls cancel() on the contract (refund happens there); backend verifies the event and records it
router.post("/:id/cancel", wrap(async (req, res) => {
  const r = await ownReservation(req);
  if (String(r.user) !== String(req.user._id)) throw httpError(403, "Not your reservation");
  if (r.status !== "Reserved") throw httpError(400, `Cannot cancel a reservation that is ${r.status}`);
  if (r.endTime < new Date()) throw httpError(400, "This parking session has already ended");

  const { args, blockTimestamp } = await getBookingEvent(req.body.txHash, "ReservationCancelled", r.bookingId);
  if (args.payer.toLowerCase() !== r.walletAddress.toLowerCase()) throw httpError(400, "Cancellation was sent from a different wallet");
  const expected = expectedRefundPercent(blockTimestamp, present(r).startUnix);
  const expectedWei = (BigInt(r.amountWei) * BigInt(expected)) / 100n;
  if (Number(args.refundPercent) !== expected || args.refundAmount !== expectedWei)
    throw httpError(400, "Refund amount reported by contract does not match the cancellation policy");

  r.status = "Cancelled";
  r.cancelTxHash = req.body.txHash;
  r.refundWei = args.refundAmount.toString();
  r.refundPercent = expected;
  r.cancelledAt = new Date();
  await r.save();

  const base = { user: r.user, bookingId: r.bookingId, slotId: r.slotId, txHash: req.body.txHash, walletAddress: r.walletAddress };
  await Transaction.create({ ...base, type: "Cancellation", amount: 0 });
  if (expectedWei > 0n) await Transaction.create({ ...base, type: "Refund", amount: Number(ethers.formatUnits(expectedWei, 18)) });
  res.json(present(r));
}));

// My reservations (Pending/Failed attempts are hidden)
router.get("/", wrap(async (req, res) => {
  const list = await Reservation.find({ user: req.user._id, status: { $in: ["Reserved", "Cancelled"] } }).sort({ createdAt: -1 });
  res.json(list.map(present));
}));

router.get("/:id", wrap(async (req, res) => res.json(present(await ownReservation(req)))));

module.exports = router;
