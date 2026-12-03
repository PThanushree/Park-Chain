const router = require("express").Router();
const { Slot, Reservation, Transaction, User } = require("../models");
const { wrap, auth, adminOnly } = require("../middleware");
const { present, withLiveStatus } = require("../services");

// Public landing-page statistics
router.get("/stats/public", wrap(async (req, res) => {
  const slots = await withLiveStatus(await Slot.find());
  const volume = await Transaction.aggregate([{ $match: { type: "Parking Payment" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]);
  res.json({
    totalSlots: slots.length,
    availableSlots: slots.filter((s) => s.liveStatus === "Available").length,
    reservations: await Reservation.countDocuments({ status: { $in: ["Reserved", "Cancelled"] } }),
    volume: volume[0]?.total || 0,
  });
}));

// User transaction history
router.get("/transactions", auth, wrap(async (req, res) => {
  res.json(await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }));
}));

// Admin statistics
router.get("/admin/stats", auth, adminOnly, wrap(async (req, res) => {
  const slots = await withLiveStatus(await Slot.find());
  const all = (await Reservation.find({ status: { $in: ["Reserved", "Cancelled"] } }).populate("user", "name email").sort({ createdAt: -1 })).map(present);
  const payments = await Transaction.find({ type: "Parking Payment" });
  const refunds = await Transaction.find({ type: "Refund" });

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const next = new Date(d); next.setDate(d.getDate() + 1);
    days.push({ day: d.toLocaleDateString([], { month: "short", day: "numeric" }), bookings: all.filter((r) => new Date(r.createdAt) >= d && new Date(r.createdAt) < next).length });
  }
  const byCategory = ["Two-wheeler", "Four-wheeler", "EV Charging", "Premium"].map((c) => ({ name: c, value: slots.filter((s) => s.category === c).length }));

  res.json({
    totalSlots: slots.length,
    availableSlots: slots.filter((s) => s.liveStatus === "Available").length,
    occupiedReserved: slots.filter((s) => ["Occupied", "Reserved"].includes(s.liveStatus)).length,
    totalReservations: all.length,
    paymentVolume: payments.reduce((a, t) => a + t.amount, 0),
    refundVolume: refunds.reduce((a, t) => a + t.amount, 0),
    totalUsers: await User.countDocuments({ role: "user" }),
    recentBookings: all.slice(0, 6),
    bookingsPerDay: days,
    slotsByCategory: byCategory,
  });
}));

router.get("/admin/reservations", auth, adminOnly, wrap(async (req, res) => {
  const list = await Reservation.find({ status: { $in: ["Reserved", "Cancelled"] } }).populate("user", "name email").sort({ createdAt: -1 });
  res.json(list.map(present));
}));

module.exports = router;
