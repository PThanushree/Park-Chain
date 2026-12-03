import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Boxes, CheckCircle2, Lock, CalendarCheck, Coins, Users } from "lucide-react";
import { api, fmtDT, fmtNum } from "../api";
import { Alert, Stat, StatusBadge } from "../components/Ui";

const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#a855f7"];

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.get("/admin/stats").then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="wrap page"><Alert>{err}</Alert></div>;
  if (!s) return <div className="wrap page mut">Loading…</div>;
  return (
    <div className="wrap page">
      <div className="row between wrapx"><h1>Admin Dashboard</h1><Link to="/admin/slots" className="btn">Manage Slots</Link></div>
      <div className="grid g4" style={{ margin: "20px 0" }}>
        <Stat icon={Boxes} label="Total slots" value={s.totalSlots} />
        <Stat icon={CheckCircle2} label="Available now" value={s.availableSlots} />
        <Stat icon={Lock} label="Occupied / reserved" value={s.occupiedReserved} />
        <Stat icon={CalendarCheck} label="Total reservations" value={s.totalReservations} />
        <Stat icon={Coins} label="Payment volume" value={`${fmtNum(s.paymentVolume)} PARK`} sub={`Refunded: ${fmtNum(s.refundVolume)} PARK`} />
        <Stat icon={Users} label="Registered users" value={s.totalUsers} />
      </div>
      <div className="grid g2">
        <div className="card"><h3 style={{ marginBottom: 12 }}>Bookings — last 7 days</h3>
          <ResponsiveContainer width="100%" height={240}><BarChart data={s.bookingsPerDay}>
            <CartesianGrid stroke="#22304f" strokeDasharray="3 3" /><XAxis dataKey="day" stroke="#8da0c4" fontSize={12} /><YAxis allowDecimals={false} stroke="#8da0c4" fontSize={12} />
            <Tooltip contentStyle={{ background: "#121c33", border: "1px solid #22304f" }} /><Bar dataKey="bookings" fill="#22c55e" radius={[6, 6, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        <div className="card"><h3 style={{ marginBottom: 12 }}>Slots by category</h3>
          <ResponsiveContainer width="100%" height={240}><PieChart>
            <Pie data={s.slotsByCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85}>{s.slotsByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % 4]} />)}</Pie>
            <Tooltip contentStyle={{ background: "#121c33", border: "1px solid #22304f" }} /><Legend />
          </PieChart></ResponsiveContainer></div>
      </div>
      <div className="card tablewrap" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 8 }}>Recent bookings</h3>
        {s.recentBookings.length === 0 ? <p className="mut">No bookings yet.</p> : (
          <table><thead><tr><th>Booking</th><th>User</th><th>Slot</th><th>Time</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>{s.recentBookings.map((r) => (
              <tr key={r._id}><td>{r.bookingId}</td><td>{r.user?.name}</td><td>{r.slotId}</td><td>{fmtDT(r.startTime)}</td><td>{fmtNum(r.amount)} PARK</td><td><StatusBadge status={r.status} /></td></tr>
            ))}</tbody></table>
        )}
      </div>
    </div>
  );
}
