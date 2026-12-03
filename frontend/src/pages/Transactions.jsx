import { useEffect, useState } from "react";
import { api, fmtDT, fmtNum } from "../api";
import { StatusBadge, TxHash } from "../components/Ui";

export default function Transactions() {
  const [txs, setTxs] = useState([]);
  const [type, setType] = useState("All");
  useEffect(() => { api.get("/transactions").then(setTxs); }, []);
  const shown = type === "All" ? txs : txs.filter((t) => t.type === type);
  return (
    <div className="wrap page">
      <h1>Transaction History</h1><p className="mut" style={{ marginBottom: 16 }}>Click a hash to inspect the transaction on the local chain.</p>
      <div className="row wrapx" style={{ marginBottom: 16 }}>
        {["All", "Parking Payment", "Cancellation", "Refund"].map((t) => <button key={t} className={`btn sm ${type === t ? "" : "sec"}`} onClick={() => setType(t)}>{t}</button>)}
      </div>
      <div className="card tablewrap">
        {shown.length === 0 ? <p className="mut">No transactions.</p> : (
          <table><thead><tr><th>Type</th><th>Booking ID</th><th>Slot</th><th>Amount</th><th>Tx hash</th><th>Date</th></tr></thead>
            <tbody>{shown.map((t) => (
              <tr key={t._id}><td><StatusBadge status={t.type} /></td><td>{t.bookingId}</td><td>{t.slotId}</td>
                <td>{t.type === "Cancellation" ? "—" : `${t.type === "Refund" ? "+" : "-"}${fmtNum(t.amount)} PARK`}</td>
                <td><TxHash hash={t.txHash} /></td><td>{fmtDT(t.createdAt)}</td></tr>
            ))}</tbody></table>
        )}
      </div>
    </div>
  );
}
