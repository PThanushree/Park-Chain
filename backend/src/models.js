const mongoose = require("mongoose");
const { Schema } = mongoose;

const User = mongoose.model("User", new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  vehicleNumber: { type: String, trim: true, uppercase: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
}, { timestamps: true }));

const Slot = mongoose.model("Slot", new Schema({
  slotId: { type: String, required: true, unique: true, trim: true, uppercase: true },
  location: { type: String, required: true, trim: true },
  vehicleType: { type: String, enum: ["Two-wheeler", "Four-wheeler"], required: true },
  category: { type: String, enum: ["Two-wheeler", "Four-wheeler", "EV Charging", "Premium"], required: true },
  hourlyPrice: { type: Number, required: true, min: 0.01 }, // in PARK tokens
  status: { type: String, enum: ["Available", "Occupied", "Maintenance"], default: "Available" },
}, { timestamps: true }));

const Reservation = mongoose.model("Reservation", new Schema({
  bookingId: { type: String, unique: true, required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  slot: { type: Schema.Types.ObjectId, ref: "Slot", required: true },
  slotId: String,
  location: String,
  hourlyPrice: Number,
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  minutes: Number,
  amountWei: { type: String, required: true },
  walletAddress: { type: String, required: true },
  // Pending -> Reserved (payment verified on-chain) -> Cancelled. Failed = payment never confirmed.
  status: { type: String, enum: ["Pending", "Reserved", "Cancelled", "Failed"], default: "Pending" },
  paymentTxHash: String,
  cancelTxHash: String,
  refundWei: { type: String, default: "0" },
  refundPercent: { type: Number, default: 0 },
  cancelledAt: Date,
}, { timestamps: true }));

const Transaction = mongoose.model("Transaction", new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  bookingId: String,
  slotId: String,
  type: { type: String, enum: ["Parking Payment", "Cancellation", "Refund"], required: true },
  amount: { type: Number, default: 0 }, // PARK
  txHash: { type: String, required: true },
  walletAddress: String,
}, { timestamps: true }));

module.exports = { User, Slot, Reservation, Transaction };
