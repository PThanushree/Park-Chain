// End-to-end workflow test. Requires: hardhat node + deployed contracts + seeded DB + backend running.
// Run: npm run test:e2e
const { ethers } = require("ethers");
const deployment = require("../src/contracts.json");

const API = "http://localhost:" + (process.env.PORT || 5000) + "/api";
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
const MNEMONIC = "test test test test test test test test test test test junk";
const wallet = ethers.HDNodeWallet.fromPhrase(MNEMONIC, undefined, "m/44'/60'/0'/0/1").connect(provider);
const token = new ethers.Contract(deployment.token.address, deployment.token.abi, wallet);
const parking = new ethers.Contract(deployment.parking.address, deployment.parking.abi, wallet);

let passed = 0, failed = 0;
const check = (name, cond) => { cond ? passed++ : failed++; console.log((cond ? "  PASS " : "  FAIL ") + name); };

async function call(method, path, body, tok) {
  const res = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(tok ? { Authorization: "Bearer " + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const bal = async () => token.balanceOf(wallet.address);

(async () => {
  const stamp = Date.now().toString().slice(-5);
  console.log("1. Auth");
  const reg = await call("POST", "/auth/register", { name: "Test " + stamp, email: `t${stamp}@x.com`, password: "secret1", vehicleNumber: "KA99ZZ" + stamp.slice(-2) });
  check("user registers", reg.status === 201);
  const user = await call("POST", "/auth/login", { email: "user@parking.com", password: "User@123" });
  const admin = await call("POST", "/auth/login", { email: "admin@parking.com", password: "Admin@123" });
  check("user & admin login", user.status === 200 && admin.status === 200);
  check("wrong password rejected", (await call("POST", "/auth/login", { email: "user@parking.com", password: "bad" })).status === 401);
  const U = user.data.token, A = admin.data.token;

  console.log("2. Admin slot management & access control");
  const slotId = "T-" + stamp;
  check("normal user blocked from admin route", (await call("POST", "/slots", { slotId }, U)).status === 403);
  check("admin creates slot", (await call("POST", "/slots", { slotId, location: "Test Lot", vehicleType: "Four-wheeler", category: "Premium", hourlyPrice: 10 }, A)).status === 201);
  check("duplicate slot ID rejected", (await call("POST", "/slots", { slotId, location: "x", vehicleType: "Four-wheeler", category: "Premium", hourlyPrice: 1 }, A)).status === 409);
  check("slot visible in availability", (await call("GET", "/slots?search=" + slotId)).data[0]?.liveStatus === "Available");

  console.log("3. Reservation + on-chain payment");
  const start = new Date(Date.now() + 5 * 3600e3), end = new Date(start.getTime() + 2 * 3600e3);
  const body = { slotId, startTime: start.toISOString(), endTime: end.toISOString(), walletAddress: wallet.address };
  const r = await call("POST", "/reservations", body, U);
  check("reservation created (Pending)", r.status === 201 && r.data.status === "Pending");
  check("amount = 2h x 10 = 20 PARK", r.data.amount === "20.0");
  const overlap = await call("POST", "/reservations", { ...body, startTime: new Date(start.getTime() + 3600e3).toISOString() }, U);
  check("overlapping booking rejected", overlap.status === 409);

  const before = await bal();
  await (await token.approve(deployment.parking.address, r.data.amountWei)).wait();
  const tx = await parking.pay(r.data.bookingId, r.data.amountWei, r.data.startUnix, r.data.endUnix);
  await tx.wait();
  check("tokens deducted on chain", before - (await bal()) === BigInt(r.data.amountWei));
  check("fake tx hash rejected", (await call("POST", `/reservations/${r.data._id}/confirm`, { txHash: "0x" + "ab".repeat(32) }, U)).status === 400);
  const conf = await call("POST", `/reservations/${r.data._id}/confirm`, { txHash: tx.hash }, U);
  check("payment verified -> Reserved", conf.status === 200 && conf.data.status === "Reserved");
  check("slot shows Reserved", (await call("GET", "/slots/" + slotId)).data.liveStatus === "Reserved");
  check("booking in My Reservations", (await call("GET", "/reservations", null, U)).data.some((x) => x.bookingId === r.data.bookingId));
  check("other users cannot read booking", (await call("GET", "/reservations/" + r.data._id, null, reg.data.token)).status === 403);

  console.log("4. Failed payment creates no booking");
  const slot2 = await call("POST", "/reservations", { ...body, startTime: new Date(start.getTime() + 10 * 3600e3).toISOString(), endTime: new Date(start.getTime() + 12 * 3600e3).toISOString() }, U);
  await call("POST", `/reservations/${slot2.data._id}/fail`, null, U);
  check("failed reservation is not confirmable", (await call("POST", `/reservations/${slot2.data._id}/confirm`, { txHash: tx.hash }, U)).status === 400);

  console.log("5. Cancellation + automatic refund");
  const b2 = await bal();
  const ctx = await parking.cancel(r.data.bookingId);
  await ctx.wait();
  check("100% refund returned to wallet", (await bal()) - b2 === BigInt(r.data.amountWei));
  const can = await call("POST", `/reservations/${r.data._id}/cancel`, { txHash: ctx.hash }, U);
  check("backend records cancellation (100%)", can.status === 200 && can.data.status === "Cancelled" && can.data.refundPercent === 100);
  check("repeat cancel rejected by API", (await call("POST", `/reservations/${r.data._id}/cancel`, { txHash: ctx.hash }, U)).status === 400);
  let repeatReverted = false;
  try { await (await parking.cancel(r.data.bookingId)).wait(); } catch { repeatReverted = true; }
  check("repeat refund reverted by contract", repeatReverted);
  check("slot available again", (await call("GET", "/slots/" + slotId)).data.liveStatus === "Available");

  console.log("6. History & admin stats");
  const types = (await call("GET", "/transactions", null, U)).data.filter((t) => t.bookingId === r.data.bookingId).map((t) => t.type).sort();
  check("Payment, Cancellation & Refund recorded", types.join() === "Cancellation,Parking Payment,Refund");
  const stats = await call("GET", "/admin/stats", null, A);
  check("admin stats available", stats.status === 200 && stats.data.totalReservations >= 1);
  check("user cannot see admin stats", (await call("GET", "/admin/stats", null, U)).status === 403);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
