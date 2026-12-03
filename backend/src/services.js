const { ethers } = require("ethers");
const { Reservation } = require("./models");

const PENDING_MS = 10 * 60 * 1000; // unpaid holds expire after 10 minutes

// Reservations that block a time range for a slot
function blockingFilter() {
  return { $or: [{ status: "Reserved" }, { status: "Pending", createdAt: { $gt: new Date(Date.now() - PENDING_MS) } }] };
}

function findOverlap(slotObjectId, start, end, excludeId) {
  const q = { slot: slotObjectId, startTime: { $lt: end }, endTime: { $gt: start }, ...blockingFilter() };
  if (excludeId) q._id = { $ne: excludeId };
  return Reservation.findOne(q);
}

// Simple per-key mutex so two requests cannot book the same slot at the same moment
const tails = new Map();
async function withLock(key, fn) {
  const prev = tails.get(key) || Promise.resolve();
  let release;
  const gate = new Promise((r) => { release = r; });
  tails.set(key, prev.then(() => gate));
  await prev;
  try { return await fn(); } finally { release(); }
}

// Shape a reservation for the API (adds token amounts and the derived "Completed" status)
function present(r) {
  const o = r.toObject ? r.toObject() : { ...r };
  if (o.status === "Reserved" && new Date(o.endTime) < new Date()) o.status = "Completed";
  o.amount = ethers.formatUnits(o.amountWei, 18);
  o.refundAmount = ethers.formatUnits(o.refundWei || "0", 18);
  o.startUnix = Math.floor(new Date(o.startTime).getTime() / 1000);
  o.endUnix = Math.floor(new Date(o.endTime).getTime() / 1000);
  return o;
}

// Live slot status: admin status wins, otherwise Occupied/Reserved from confirmed bookings
async function withLiveStatus(slots) {
  const now = new Date();
  const rs = await Reservation.find({ status: "Reserved", endTime: { $gt: now } }).select("slot startTime endTime");
  const map = new Map();
  for (const r of rs) {
    const k = String(r.slot);
    if (map.get(k) !== "Occupied") map.set(k, r.startTime <= now ? "Occupied" : "Reserved");
  }
  return slots.map((s) => {
    const o = s.toObject();
    o.liveStatus = s.status !== "Available" ? s.status : map.get(String(s._id)) || "Available";
    return o;
  });
}

module.exports = { PENDING_MS, findOverlap, withLock, present, withLiveStatus };
