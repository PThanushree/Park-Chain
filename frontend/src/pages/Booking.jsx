import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { api, fmtDT, fmtNum } from "../api";
import { Alert, StatusBadge, TxHash } from "../components/Ui";

export default function Booking() {
  const { id } = useParams();
  const [r, setR] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.get("/reservations/" + id).then(setR).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <div className="wrap page"><Alert>{err}</Alert></div>;
  if (!r) return <div className="wrap page mut">Loading…</div>;
  return (
    <div className="wrap page" style={{ maxWidth: 640 }}>
      <div className="card">
        <div className="center" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={54} color="#22c55e" />
          <h1>Booking confirmed</h1><p className="mut">Payment verified on the blockchain.</p>
        </div>
        <div className="kv"><span className="mut">Booking ID</span><b>{r.bookingId}</b></div>
        <div className="kv"><span className="mut">Status</span><StatusBadge status={r.status} /></div>
        <div className="kv"><span className="mut">Slot</span><b>{r.slotId} — {r.location}</b></div>
        <div className="kv"><span className="mut">Start</span><b>{fmtDT(r.startTime)}</b></div>
        <div className="kv"><span className="mut">End</span><b>{fmtDT(r.endTime)}</b></div>
        <div className="kv"><span className="mut">Duration</span><b>{Math.floor(r.minutes / 60)}h {r.minutes % 60}m</b></div>
        <div className="kv"><span className="mut">Hourly price</span><b>{r.hourlyPrice} PARK</b></div>
        <div className="kv"><span className="mut">Amount paid</span><b style={{ color: "#22c55e" }}>{fmtNum(r.amount)} PARK</b></div>
        <div className="kv"><span className="mut">Payment tx</span><TxHash hash={r.paymentTxHash} /></div>
        <div className="row" style={{ marginTop: 20 }}>
          <Link to="/reservations" className="btn">My Bookings</Link><Link to="/slots" className="btn sec">Book another</Link>
        </div>
      </div>
    </div>
  );
}
