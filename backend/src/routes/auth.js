const router = require("express").Router();
const bcrypt = require("bcryptjs");
const { User } = require("../models");
const { wrap, httpError, auth, signToken } = require("../middleware");

const clean = (u) => ({ id: u._id, name: u.name, email: u.email, vehicleNumber: u.vehicleNumber, role: u.role });

router.post("/register", wrap(async (req, res) => {
  const { name, email, password, vehicleNumber } = req.body;
  if (!name || !email || !password || !vehicleNumber) throw httpError(400, "Name, email, password and vehicle number are required");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, "Invalid email address");
  if (password.length < 6) throw httpError(400, "Password must be at least 6 characters");
  if (await User.findOne({ email: email.toLowerCase() })) throw httpError(409, "Email already registered");
  const user = await User.create({ name, email, vehicleNumber, password: await bcrypt.hash(password, 10), role: "user" });
  res.status(201).json({ token: signToken(user), user: clean(user) });
}));

router.post("/login", wrap(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ""), user.password))) throw httpError(401, "Invalid email or password");
  res.json({ token: signToken(user), user: clean(user) });
}));

router.get("/me", auth, (req, res) => res.json({ user: clean(req.user) }));

module.exports = router;
