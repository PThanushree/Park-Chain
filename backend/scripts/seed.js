// Resets the database with demo accounts and sample slots. Run again after redeploying contracts.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User, Slot, Reservation, Transaction } = require("../src/models");

(async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_parking");
  await Promise.all([User.deleteMany({}), Slot.deleteMany({}), Reservation.deleteMany({}), Transaction.deleteMany({})]);
  await User.create([
    { name: "Admin", email: "admin@parking.com", password: await bcrypt.hash("Admin@123", 10), vehicleNumber: "ADMIN-001", role: "admin" },
    { name: "Demo User", email: "user@parking.com", password: await bcrypt.hash("User@123", 10), vehicleNumber: "KA01AB1234", role: "user" },
  ]);
  const s = (slotId, location, vehicleType, category, hourlyPrice) => ({ slotId, location, vehicleType, category, hourlyPrice });
  await Slot.create([
    s("A-01", "Central Mall", "Four-wheeler", "Four-wheeler", 5),
    s("A-02", "Central Mall", "Four-wheeler", "Four-wheeler", 5),
    s("A-03", "Central Mall", "Four-wheeler", "Premium", 12),
    s("B-01", "Tech Park", "Four-wheeler", "EV Charging", 8),
    s("B-02", "Tech Park", "Four-wheeler", "EV Charging", 8),
    s("B-03", "Tech Park", "Two-wheeler", "Two-wheeler", 2),
    s("C-01", "Airport Road", "Two-wheeler", "Two-wheeler", 1.5),
    s("C-02", "Airport Road", "Four-wheeler", "Premium", 15),
  ]);
  console.log("Seeded.\n  Admin: admin@parking.com / Admin@123\n  User : user@parking.com  / User@123");
  await mongoose.disconnect();
})();
