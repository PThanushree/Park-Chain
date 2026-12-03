import { Link, NavLink, useNavigate } from "react-router-dom";
import { Car, LayoutDashboard, Search, CalendarCheck, Wallet, Receipt, Settings, LogOut } from "lucide-react";
import { useAuth } from "../context/Auth";
import { useWallet } from "../context/Wallet";

const userLinks = [
  ["/dashboard", "Dashboard", LayoutDashboard], ["/slots", "Find Parking", Search], ["/reservations", "My Bookings", CalendarCheck],
  ["/wallet", "Wallet", Wallet], ["/transactions", "Transactions", Receipt],
];
const adminLinks = [["/admin", "Dashboard", LayoutDashboard], ["/admin/slots", "Manage Slots", Settings], ["/slots", "Availability", Search]];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { balance, address } = useWallet();
  const nav = useNavigate();
  const links = user ? (user.role === "admin" ? adminLinks : userLinks) : [];
  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/" className="brand"><Car color="#22c55e" /> Park<span>Chain</span></Link>
        <nav className="links">
          {links.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? "active" : "")}><Icon size={16} /><span>{label}</span></NavLink>
          ))}
        </nav>
        <div className="row">
          {user ? (
            <>
              {user.role === "user" && address && <span className="chip"><span className="dot" />{Number(balance ?? 0).toLocaleString()} PARK</span>}
              <button className="btn sec sm" onClick={() => { logout(); nav("/"); }}><LogOut size={14} /> Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn sec sm">Login</Link>
              <Link to="/register" className="btn sm">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
