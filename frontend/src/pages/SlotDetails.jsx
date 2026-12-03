import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MapPin, Wallet as WalletIcon } from "lucide-react";
import { api, fmtDT } from "../api";
import { deployment, getContracts } from "../chain";
import { useWallet } from "../context/Wallet";
import { useAuth } from "../context/Auth";
import { Alert, StatusBadge } from "../components/Ui";

const tomorrow = () => { const d = new Date(Date.now() + 864e5); return d.toISOString().slice(0, 10); };

export default function SlotDetails() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const { signer, address, refresh } = useWallet();
  const [slot, setSlot] = useState(null);
  const [date, setDate] = useState(tomorrow());
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("12:00");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState("");
  const [err, setErr] = useState("");

  const load = () => api.get("/slots/" + id).then(setSlot).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);

  if (!slot) return <div className="wrap page"><Alert>{err}</Alert><p className="mut">Loading…</p></div>;

  const startD = new Date(`${date}T${start}`), endD = new Date(`${date}T${end}`);
  const minutes = Math.round((endD - startD) / 60000);
  const valid = minutes >= 30 && minutes <= 1440;
  const amount = valid ? ((slot.hourlyPrice * minutes) / 60).toFixed(2) : "0.00";
  const duration = valid ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "—";
  const bookable = user.role === "user" && slot.status === "Available";

  async function confirmAndPay() {
    setErr(""); setBusy(true);
    let r = null, paid = false;
    try {
      if (!signer) throw new Error("Connect a wallet first (MetaMask or Demo Wallet) from the Wallet page.");
      if (startD.getTime() < Date.now() + 120000) throw new Error("Start time must be at least 2 minutes in the future.");
      setStep("Creating reservation…");
      r = await api.post("/reservations", { slotId: slot.slotId, startTime: startD.toISOString(), endTime: endD.toISOString(), walletAddress: address });
      const { token, parking } = getContracts(signer);
      if ((await token.balanceOf(address)) < BigInt(r.amountWei)) throw new Error("Insufficient PARK balance. Claim free tokens on the Wallet page.");
      setStep("Step 1/2 — Approve PARK spending (confirm in wallet)…");
      await (await token.approve(deployment.parking.address, r.amountWei)).wait();
      setStep("Step 2/2 — Paying via smart contract (confirm in wallet)…");
      const tx = await parking.pay(r.bookingId, r.amountWei, r.startUnix, r.endUnix);
      await tx.wait();
      paid = true;
      setStep("Verifying payment on server…");
      const confirmed = await api.post(`/reservations/${r._id}/confirm`, { txHash: tx.hash });
      await refresh();
      nav(`/booking/${confirmed._id}`);
    } catch (e) {
      if (r && !paid) api.post(`/reservations/${r._id}/fail`).catch(() => {});
      setErr((paid ? "Payment was sent on-chain but server verification failed: " : "") + (e.shortMessage || e.reason || e.message));
      load();
    } finally { setBusy(false); setStep(""); }
  }

  return (
    <div className="wrap page">
      <Link to="/slots" className="mut sm">← Back to parking</Link>
      <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card">
          <div className="row between"><h1>Slot {slot.slotId}</h1><StatusBadge status={slot.liveStatus} /></div>
          <p className="mut" style={{ margin: "6px 0 16px" }}><MapPin size={14} style={{ verticalAlign: -2 }} /> {slot.location}</p>
          <div className="kv"><span className="mut">Vehicle type</span><b>{slot.vehicleType}</b></div>
          <div className="kv"><span className="mut">Category</span><b>{slot.category}</b></div>
          <div className="kv"><span className="mut">Hourly price</span><b>{slot.hourlyPrice} PARK</b></div>
          <h3 style={{ margin: "20px 0 8px" }}>Already booked windows</h3>
          {slot.bookedWindows.length === 0 ? <p className="mut sm">No upcoming bookings — all times are free.</p> :
            slot.bookedWindows.map((w, i) => <div key={i} className="kv sm"><span>{fmtDT(w.startTime)}</span><b>→ {fmtDT(w.endTime)}</b></div>)}
          <div className="alert info sm" style={{ marginTop: 16, marginBottom: 0 }}>Refund policy: &gt;2h before start 100% · within 2h 50% · after start 0%.</div>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: 14 }}>Reserve this slot</h2>
          {!bookable ? <Alert type="info">{user.role === "admin" ? "Admins cannot book slots." : `This slot is ${slot.status} and cannot be booked.`}</Alert> : (
            <>
              <div className="field"><label>Date</label><input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></div>
              <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <div className="field"><label>Start time</label><input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></div>
                <div className="field"><label>End time</label><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
              </div>
              <h3 style={{ margin: "6px 0" }}>Booking summary</h3>
              <div className="kv"><span className="mut">Slot ID</span><b>{slot.slotId}</b></div>
              <div className="kv"><span className="mut">Location</span><b>{slot.location}</b></div>
              <div className="kv"><span className="mut">Date</span><b>{date}</b></div>
              <div className="kv"><span className="mut">Start / End</span><b>{start} – {end}</b></div>
              <div className="kv"><span className="mut">Duration</span><b>{duration}</b></div>
              <div className="kv"><span className="mut">Hourly price</span><b>{slot.hourlyPrice} PARK</b></div>
              <div className="kv"><span className="mut">Total amount</span><b style={{ color: "#22c55e", fontSize: 18 }}>{amount} PARK</b></div>
              {!valid && <Alert>End time must be after start time (30 min – 24 h).</Alert>}
              <Alert>{err}</Alert>
              {step && <Alert type="info">{step}</Alert>}
              {!signer ? (
                <Link to="/wallet" className="btn blue" style={{ width: "100%", marginTop: 10 }}><WalletIcon size={16} /> Connect wallet to pay</Link>
              ) : (
                <button className="btn" style={{ width: "100%", marginTop: 10 }} disabled={!valid || busy} onClick={confirmAndPay}>{busy ? "Processing…" : `Confirm & Pay ${amount} PARK`}</button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
