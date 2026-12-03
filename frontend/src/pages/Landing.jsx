import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Car, ShieldCheck, Zap, RefreshCcw, Wallet, Search, CalendarCheck, CreditCard, Receipt, Activity, ArrowRight } from "lucide-react";
import { api, fmtNum } from "../api";

const steps = [
  [Search, "Find a slot", "Browse live availability and filter by location, type and price."],
  [CalendarCheck, "Reserve", "Pick a date and time; overlapping bookings are blocked."],
  [CreditCard, "Pay with PARK", "Tokens are escrowed by a smart contract on the blockchain."],
  [RefreshCcw, "Cancel & refund", "Eligible tokens return to your wallet automatically."],
];
const features = [
  [ShieldCheck, "Transparent payments", "Every payment and refund is a verifiable on-chain transaction."],
  [Zap, "Automated refunds", "The contract enforces the 100% / 50% / 0% refund policy."],
  [Activity, "Live availability", "Slot status updates instantly after booking or cancellation."],
  [Wallet, "Wallet integration", "Use MetaMask on a local Hardhat chain, or the labelled demo wallet."],
  [Receipt, "Full history", "Bookings, payments, cancellations and refunds with tx hashes."],
  [Car, "Multiple categories", "Two-wheeler, four-wheeler, EV charging and premium parking."],
];

export default function Landing() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/stats/public").then(setS).catch(() => {}); }, []);
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <span className="chip"><span className="dot" /> Smart contracts · Local blockchain demo</span>
          <h1 style={{ marginTop: 18 }}>Park smarter with <em>blockchain-secured</em> reservations</h1>
          <p>Reserve a slot, pay with PARK tokens and get automatic refunds on cancellation — all enforced by Solidity smart contracts.</p>
          <div className="row wrapx">
            <Link to="/register" className="btn lg">Get Started <ArrowRight size={18} /></Link>
            <Link to="/slots" className="btn sec lg">Find Parking</Link>
          </div>
        </div>
      </section>

      <section className="section"><div className="wrap">
        <div className="grid g4">
          {[["Total slots", s?.totalSlots], ["Available now", s?.availableSlots], ["Bookings made", s?.reservations], ["PARK paid", s && fmtNum(s.volume)]].map(([l, v]) => (
            <div key={l} className="card stat center"><div className="mut sm">{l}</div><div className="v">{v ?? "—"}</div></div>
          ))}
        </div>
      </div></section>

      <section className="section"><div className="wrap center">
        <h1>How it works</h1><p className="mut">Four simple steps from search to refund.</p>
        <div className="grid g4" style={{ textAlign: "left" }}>
          {steps.map(([Icon, t, d], i) => (
            <div className="card hover" key={t}><div className="step">{i + 1}</div><h3><Icon size={16} style={{ verticalAlign: -2 }} /> {t}</h3><p className="mut sm">{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="section"><div className="wrap center">
        <h1>Features</h1><p className="mut">What makes ParkChain different from a normal booking app.</p>
        <div className="grid g3" style={{ textAlign: "left" }}>
          {features.map(([Icon, t, d]) => (
            <div className="card hover" key={t}><div className="icb"><Icon size={20} /></div><h3>{t}</h3><p className="mut sm">{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="section"><div className="wrap">
        <div className="card center" style={{ padding: 48 }}>
          <h1>Ready to park?</h1><p className="mut">Create an account and try the full payment → cancellation → refund flow.</p>
          <Link to="/register" className="btn lg">Create free account</Link>
        </div>
      </div></section>

      <footer><div className="wrap row between wrapx"><span>© ParkChain — Group 9: Blockchain-Based Smart Parking & Payment System</span><span>Academic demo · local test tokens only</span></div></footer>
    </>
  );
}
