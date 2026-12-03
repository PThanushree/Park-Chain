const router = require("express").Router();
const { Slot, Reservation } = require("../models");
const { wrap, httpError, auth, adminOnly } = require("../middleware");
const { withLiveStatus, findOverlap } = require("../services");

const escapeRe = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FIELDS = ["slotId", "location", "vehicleType", "category", "hourlyPrice", "status"];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Public: list/filter/search slots. Optional ?start=&end= checks the time window.
router.get("/", wrap(async (req, res) => {
  const { vehicleType, category, location, maxPrice, search, status, start, end } = req.query;
  const q = {};
  if (vehicleType) q.vehicleType = vehicleType;
  if (category) q.category = category;
  if (location) q.location = location;
  if (maxPrice) q.hourlyPrice = { $lte: Number(maxPrice) };
  if (search) { const rx = new RegExp(escapeRe(search), "i"); q.$or = [{ slotId: rx }, { location: rx }]; }
  let slots = await withLiveStatus(await Slot.find(q).sort({ slotId: 1 }));
  if (start && end) {
    const s = new Date(start), e = new Date(end);
    for (const slot of slots) {
      const clash = slot.status === "Available" && (await findOverlap(slot._id, s, e));
      slot.availableForWindow = slot.status === "Available" && !clash;
    }
  }
  if (status) slots = slots.filter((s) => s.liveStatus === status);
  res.json(slots);
}));

router.get("/:id", wrap(async (req, res) => {
  const slot = await Slot.findOne({ slotId: req.params.id.toUpperCase() });
  if (!slot) throw httpError(404, "Slot not found");
  const [live] = await withLiveStatus([slot]);
  const upcoming = await Reservation.find({ slot: slot._id, status: "Reserved", endTime: { $gt: new Date() } })
    .sort({ startTime: 1 }).select("startTime endTime");
  live.bookedWindows = upcoming.map((r) => ({ startTime: r.startTime, endTime: r.endTime }));
  res.json(live);
}));

// Admin CRUD
router.post("/", auth, adminOnly, wrap(async (req, res) => {
  const data = pick(req.body);
  if (!data.slotId || !data.location || !data.vehicleType || !data.category || !(Number(data.hourlyPrice) > 0))
    throw httpError(400, "Slot ID, location, vehicle type, category and a positive hourly price are required");
  if (await Slot.findOne({ slotId: String(data.slotId).toUpperCase() })) throw httpError(409, "Slot ID already exists");
  res.status(201).json(await Slot.create(data));
}));

router.put("/:id", auth, adminOnly, wrap(async (req, res) => {
  const slot = await Slot.findOne({ slotId: req.params.id.toUpperCase() });
  if (!slot) throw httpError(404, "Slot not found");
  const data = pick(req.body);
  delete data.slotId; // slot ID is the permanent identifier
  if (data.hourlyPrice !== undefined && !(Number(data.hourlyPrice) > 0)) throw httpError(400, "Invalid hourly price");
  slot.set(data);
  await slot.save();
  res.json(slot);
}));

router.patch("/:id/status", auth, adminOnly, wrap(async (req, res) => {
  const slot = await Slot.findOne({ slotId: req.params.id.toUpperCase() });
  if (!slot) throw httpError(404, "Slot not found");
  if (!["Available", "Occupied", "Maintenance"].includes(req.body.status)) throw httpError(400, "Invalid status");
  slot.status = req.body.status;
  await slot.save();
  res.json(slot);
}));

router.delete("/:id", auth, adminOnly, wrap(async (req, res) => {
  const slot = await Slot.findOne({ slotId: req.params.id.toUpperCase() });
  if (!slot) throw httpError(404, "Slot not found");
  const active = await Reservation.countDocuments({ slot: slot._id, status: "Reserved", endTime: { $gt: new Date() } });
  if (active) throw httpError(409, "Slot has active reservations and cannot be deleted");
  await slot.deleteOne();
  res.json({ message: "Slot deleted" });
}));

module.exports = router;
