import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/Auth";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import { Login, Register } from "./pages/AuthPages";
import Dashboard from "./pages/Dashboard";
import Slots from "./pages/Slots";
import SlotDetails from "./pages/SlotDetails";
import Booking from "./pages/Booking";
import Reservations from "./pages/Reservations";
import WalletPage from "./pages/WalletPage";
import Transactions from "./pages/Transactions";
import AdminDashboard from "./pages/AdminDashboard";
import AdminSlots from "./pages/AdminSlots";

function Guard({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="wrap page mut">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/slots" element={<Guard><Slots /></Guard>} />
        <Route path="/slots/:id" element={<Guard><SlotDetails /></Guard>} />
        <Route path="/dashboard" element={<Guard role="user"><Dashboard /></Guard>} />
        <Route path="/booking/:id" element={<Guard role="user"><Booking /></Guard>} />
        <Route path="/reservations" element={<Guard role="user"><Reservations /></Guard>} />
        <Route path="/wallet" element={<Guard role="user"><WalletPage /></Guard>} />
        <Route path="/transactions" element={<Guard role="user"><Transactions /></Guard>} />
        <Route path="/admin" element={<Guard role="admin"><AdminDashboard /></Guard>} />
        <Route path="/admin/slots" element={<Guard role="admin"><AdminSlots /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
