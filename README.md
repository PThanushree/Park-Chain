# ParkChain – Blockchain-Based Smart Parking & Payment System (Group 9)

Reserve parking slots, pay with **PARK** demo tokens through a Solidity smart contract, and get **automatic on-chain refunds** on cancellation. Runs 100% locally on a Hardhat blockchain — no real money, no external networks.

**Stack:** React + Vite · Node/Express · MongoDB · Solidity + Hardhat + OpenZeppelin · Ethers.js · MetaMask (or labelled demo wallet)

```
smart-parking-system/
  blockchain/   contracts (ParkToken, ParkingPayment), deploy script, tests
  backend/      Express API, MongoDB models, seed + e2e test scripts
  frontend/     React app (12 pages)
```

## 1. Prerequisites (Windows)
- **Node.js 20 LTS** (https://nodejs.org) – check with `node -v`
- **MongoDB Community Server** (https://www.mongodb.com/try/download/community) – install as a Windows Service (default), *or* use Docker
- **VS Code**, and optionally the **MetaMask** browser extension
- Internet is needed once for `npm install` and for Hardhat to download the Solidity compiler

## 2. Install (once)
Open the extracted folder in VS Code → Terminal → from the project root:
```bash
npm run install:all
```
Create env files (defaults also work if you skip this):
```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

## 3. Run – use 4 terminals (in the project root)
| # | Purpose | Command |
|---|---------|---------|
| 0 | **MongoDB** (skip if the Windows service is running) | `mongod --dbpath C:\data\db`  *(or Docker: `docker run -d -p 27017:27017 --name mongo mongo:7`)* |
| 1 | Local blockchain (keep open) | `npm run chain` |
| 2 | Deploy contracts + seed DB | `npm run deploy` then `npm run seed` |
| 3 | Backend API (http://localhost:5000) | `npm run backend` |
| 4 | Frontend (http://localhost:5173) | `npm run frontend` |

> ⚠️ Every time you restart `npm run chain`, the chain is wiped: run `npm run deploy` and `npm run seed` again, then restart the backend and frontend. In MetaMask also do *Settings → Advanced → Clear activity tab data* for the local account.

## 4. Demo credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@parking.com | Admin@123 |
| User | user@parking.com | User@123 |

You can also register new users from the UI (they are always normal users).

## 5. Wallet options
**A. Demo Wallet (no MetaMask needed):** Wallet page → *Use Demo Wallet*. This signs **real transactions on the local Hardhat chain** with Hardhat's public test account #1 (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`, pre-funded with 1000 PARK). It is a test key — never use it anywhere real.

**B. MetaMask:**
1. Wallet page → *Connect MetaMask*. The network **Hardhat Local** (RPC `http://127.0.0.1:8545`, Chain ID `31337`, symbol ETH) is added automatically. (Manual: Settings → Networks → Add network.)
2. MetaMask → *Import account* → paste a private key shown in the `npm run chain` terminal (e.g. Account #1; accounts #1–#4 each get 1000 PARK on deploy).
3. Optional: *Import tokens* → PARK token address shown on the Wallet page, 18 decimals.

**Getting demo PARK:** accounts #1–#4 already have 1000 PARK. Any other wallet: Wallet page → **Claim 500 PARK** (on-chain faucet, 1-minute cooldown).

## 6. How to demo the workflow
1. Login as **admin** → *Manage Slots*: add / edit / delete slots, change status.
2. Login as **user** → *Wallet* → connect wallet.
3. *Find Parking* → filter/search → open a slot → pick date/time → review the summary → **Confirm & Pay**. Two wallet prompts appear: `approve` and `pay`.
4. The backend verifies the `PaymentMade` event on-chain; booking becomes **Reserved** and slot availability updates.
5. *My Bookings* → **Cancel booking**: the refund amount shown is read from the contract; confirming calls `cancel()` on-chain, tokens return to your wallet, and the backend verifies the `ReservationCancelled` event.
6. *Transactions* shows Parking Payment / Cancellation / Refund; click any hash for real tx details from the chain.
7. Admin dashboard shows updated statistics and charts.

**Refund policy (enforced in the smart contract):** > 2 h before start → 100% · within 2 h of start → 50% · after start → 0%.
To see the 50% case, book a slot starting ~1.5 hours from now (start must be ≥ 2 minutes ahead) and cancel.

## 7. Tests
```bash
npm run test:contracts   # Solidity unit tests (payment, 100/50/0% refunds, duplicates, double refund, unauthorized cancel)
npm run test:e2e         # full API+blockchain workflow; needs chain, deploy, seed and backend running
```
The e2e script covers: register/login, admin vs user access, slot creation, overlapping/duplicate bookings, on-chain payment, fake tx hash rejection, failed payment, cancellation + refund, repeated cancel/refund, transaction history and admin stats.

## 8. How blockchain is integrated
- `ParkToken.sol` – ERC-20 (OpenZeppelin) with faucet. `ParkingPayment.sol` – escrow: `pay`, `cancel` (policy + refund), `refundQuote`, `verifyPayment`; events `PaymentMade`, `ReservationCancelled`, `RefundProcessed`.
- The **user's wallet** sends `approve`/`pay`/`cancel` via Ethers.js. The **backend never trusts the client**: it reads the transaction receipt from the node, checks the event (payer, amount, times, booking ID) and, for cancellations, re-computes the refund from the block timestamp before updating MongoDB.
- Safety: per-slot booking lock + overlap check, 10-minute pending hold, failed payments never become bookings, contract state prevents double refunds, JWT + role checks on all routes.
- Known limitations (academic scope): tokens stay escrowed in the contract after a completed session (no operator withdrawal); MongoDB runs standalone (no multi-document transactions), so consistency relies on the pending → verified workflow above.

## 9. Push to GitHub
```bash
git init
git add .
git commit -m "Blockchain smart parking system"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
(Create the empty repo on github.com first. `node_modules`, `.env` and build output are git-ignored.)

## Troubleshooting
- *"Smart contracts not deployed"* → run `npm run deploy`, then restart backend & frontend.
- *MetaMask "nonce too high"* after restarting the chain → clear activity tab data for the account.
- *Mongo connection failed* → start MongoDB (step 0) or fix `MONGO_URI` in `backend/.env`.
- *Hardhat warns about Node version* → use Node 20 LTS.
