import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ethers } from "ethers";
import { api, fmtDT, fmtNum } from "../api";
import { getContracts, readProvider } from "../chain";
import { useWallet } from "../context/Wallet";
import { Alert, Modal, StatusBadge, TxHash } from "../components/Ui";

export default function Reservations() {
  const { signer, address, refresh } = useWallet();
  const [list, setList] = useState([]);
  const [tab, setTab] = useState("All");
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const load = () => api.get("/reservations").then(setList);
  useEffect(() => { load(); }, []);

  async function openCancel(r) {
    setErr(""); setOk("");
    try {
      // Refund quote is read directly from the smart contract
      const q = await getContracts(readProvider).parking.refundQuote(r.bookingId);
      setQuote({ r, percent: Number(q[0]), amount: ethers.formatUnits(q[1], 18) });
    } catch (e) { setErr(e.shortMessage || e.reason || e.message); }
  }

  async function doCancel() {
    const { r } = quote;
    setBusy(true); setErr("");
    try {
      if (!signer) throw new Error("Connect the wallet you paid with (Wallet page).");
      if (address.toLowerCase() !== r.walletAddress.toLowerCase()) throw new Error(`Switch to the wallet used for this booking: ${r.walletAddress}`);
      const tx = await getContracts(signer).parking.cancel(r.bookingId);
      await tx.wait();
      await api.post(`/reservations/${r._id}/cancel`, { txHash: tx.hash });
      setOk(`Booking ${r.bookingId} cancelled. ${quote.amount} PARK refunded to your wallet.`);
      setQuote(null); await load(); await refresh();
    } catch (e) { setErr(e.shortMessage || e.reason || e.message); }
    finally { setBusy(false); }
  }

  const shown = tab === "All" ? list : list.filter((r) => r.status === tab);
  return (
    <div className="wrap page">
      <div className="row between wrapx"><h1>My Reservations</h1><Link to="/slots" className="btn">Find Parking</Link></div>
      <div className="row wrapx" style={{ margin: "16px 0" }}>
        {["All", "Reserved", "Completed", "Cancelled"].map((t) => <button key={t} className={`btn sm ${tab === t ? "" : "sec"}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <Alert>{!quote && err}</Alert><Alert type="ok">{ok}</Alert>
      <div className="grid">
        {shown.length === 0 && <p className="mut">No reservations here yet.</p>}
        {shown.map((r) => (
          <div className="card" key={r._id}>
            <div className="row between wrapx">
              <div><h3>{r.slotId} · {r.location}</h3><p className="mut sm">Booking {r.bookingId}</p></div>
              <StatusBadge status={r.status} />
            </div>
            <div className="grid g4" style={{ marginTop: 14 }}>
              <div><div className="mut sm">Start</div>{fmtDT(r.startTime)}</div>
              <div><div className="mut sm">End</div>{fmtDT(r.endTime)}</div>
              <div><div className="mut sm">Paid</div>{fmtNum(r.amount)} PARK</div>
              <div><div className="mut sm">Payment tx</div><TxHash hash={r.paymentTxHash} /></div>
            </div>
            {r.status === "Cancelled" && (
              <div className="alert info sm" style={{ margin: "14px 0 0" }}>
                Cancelled {fmtDT(r.cancelledAt)} · Refund: {fmtNum(r.refundAmount)} PARK ({r.refundPercent}%) · Tx: <TxHash hash={r.cancelTxHash} />
              </div>
            )}
            {r.status === "Reserved" && <button className="btn red sm" style={{ marginTop: 14 }} onClick={() => openCancel(r)}>Cancel booking</button>}
          </div>
        ))}
      </div>

      {quote && (
        <Modal title="Cancel booking?" onClose={() => !busy && setQuote(null)}>
          <div className="kv"><span className="mut">Booking</span><b>{quote.r.bookingId}</b></div>
          <div className="kv"><span className="mut">Paid</span><b>{fmtNum(quote.r.amount)} PARK</b></div>
          <div className="kv"><span className="mut">Refund (from contract)</span><b style={{ color: "#22c55e" }}>{quote.amount} PARK ({quote.percent}%)</b></div>
          <p className="mut sm" style={{ margin: "12px 0" }}>The smart contract will return the refund to your wallet automatically.</p>
          <Alert>{err}</Alert>
          <div className="row"><button className="btn red" disabled={busy} onClick={doCancel}>{busy ? "Processing…" : "Confirm cancellation"}</button><button className="btn sec" disabled={busy} onClick={() => setQuote(null)}>Keep booking</button></div>
        </Modal>
      )}
    </div>
  );
}
