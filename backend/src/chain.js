const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");
const { httpError } = require("./middleware");

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");

function loadDeployment() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "contracts.json"), "utf8"));
  if (!d.parking.address) throw httpError(503, "Smart contracts not deployed yet. Run: npm run deploy");
  return d;
}

/**
 * Verifies a transaction on the local chain and returns the matching parking-contract event
 * for the given booking. Throws if the tx is missing, failed, or has no such event.
 */
async function getBookingEvent(txHash, eventName, bookingId) {
  const d = loadDeployment();
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || "")) throw httpError(400, "Invalid transaction hash");
  let receipt;
  try { receipt = await provider.getTransactionReceipt(txHash); }
  catch { throw httpError(503, "Cannot reach blockchain node. Is `npm run chain` running?"); }
  if (!receipt) throw httpError(400, "Transaction not found on chain");
  if (receipt.status !== 1) throw httpError(400, "Transaction failed on chain");

  const iface = new ethers.Interface(d.parking.abi);
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== d.parking.address.toLowerCase()) continue;
    let parsed;
    try { parsed = iface.parseLog(log); } catch { continue; }
    if (parsed && parsed.name === eventName && parsed.args.bookingId === bookingId) {
      const block = await provider.getBlock(receipt.blockNumber);
      return { args: parsed.args, blockTimestamp: block.timestamp };
    }
  }
  throw httpError(400, `${eventName} event for this booking was not found in the transaction`);
}

// Mirrors the refund policy implemented in ParkingPayment.sol
function expectedRefundPercent(timestamp, startUnix) {
  if (timestamp >= startUnix) return 0;
  return startUnix - timestamp > 2 * 3600 ? 100 : 50;
}

module.exports = { provider, getBookingEvent, expectedRefundPercent };
