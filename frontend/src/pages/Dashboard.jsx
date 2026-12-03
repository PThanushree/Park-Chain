import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CheckCircle2, XCircle, Wallet, Search, Receipt, ListChecks, Clock } from "lucide-react";
import { api, fmtDT, fmtNum } from "../api";
import { useAuth } from "../context/Auth";
import { useWallet } from "../context/Wallet";
import { Stat, StatusBadge, TxHash } from "../components/Ui";

export default function Dashboard() {
  const { user } = useAuth();
  const { balance, address } = useWallet();
  const [res, setRes] = useState([]);
  const [txs, setTxs] = useState([]);
  useEffect(() => { api.get("/reservations").then(setRes); api.get("/transactions").then(setTxs); }, []);
  const upcoming = res.filter((r) => r.status === "Reserved");
  const quick = [[Search, "Find Parking", "/slots"], [ListChecks, "My Bookings", "/reservations"], [Receipt, "Transaction History", "/transactions"], [Wallet, "My Wallet", "/wallet"]];
  return (
    <div className="wrap page">
      <h1>Hello, {user.name} 👋</h1><p className="mut" style={{ marginBottom: 22 }}>Vehicle: {user.vehicleNumber}</p>
      <div className="grid g4">
        <Stat icon={ListChecks} label="Total bookings" value={res.length} />
        <Stat icon={Clock} label="Upcoming" value={upcoming.length} />
        <Stat icon={CheckCircle2} label="Completed" value={res.filter((r) => r.status === "Completed").length} />
        <Stat icon={XCircle} label="Cancelled" value={res.filter((r) => r.status === "Cancelled").length} />
        <Stat icon={Wallet} label="PARK balance" value={address && balance !== null ? fmtNum(balance) : "—"} sub={address ? "Wallet connected" : "Connect a wallet"} />
      </div>
      <div className="grid g4" style={{ margin: "22px 0" }}>
        {quick.map(([Icon, t, to]) => <Link key={t} to={to} className="card hover row"><Icon color="#22c55e" /><b>{t}</b></Link>)}
      </div>
      <div className="card">
        <h2 style={{ marginBottom: 12 }}>Recent payment transactions</h2>
        {txs.length === 0 ? <p className="mut">No transactions yet. <Link to="/slots" style={{ color: "#22c55e" }}>Book your first slot</Link></p> : (
          <div className="tablewrap"><table><thead><tr><th>Type</th><th>Booking</th><th>Amount</th><th>Tx hash</th><th>Date</th></tr></thead>
            <tbody>{txs.slice(0, 5).map((t) => (
              <tr key={t._id}><td><StatusBadge status={t.type} /></td><td>{t.bookingId}</td><td>{fmtNum(t.amount)} PARK</td><td><TxHash hash={t.txHash} /></td><td>{fmtDT(t.createdAt)}</td></tr>
            ))}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
