const jwt = require("jsonwebtoken");
const { User } = require("./models");

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

// Wrap async handlers so errors reach the Express error handler
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, SECRET, { expiresIn: "7d" });

const auth = wrap(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw httpError(401, "Login required");
  let payload;
  try { payload = jwt.verify(token, SECRET); } catch { throw httpError(401, "Session expired, please login again"); }
  const user = await User.findById(payload.id).select("-password");
  if (!user) throw httpError(401, "User not found");
  req.user = user;
  next();
});

const adminOnly = (req, res, next) =>
  req.user && req.user.role === "admin" ? next() : next(httpError(403, "Administrator access required"));

module.exports = { httpError, wrap, auth, adminOnly, signToken };
