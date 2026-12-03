import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Zap, Crown, Bike, Car } from "lucide-react";
import { api } from "../api";
import { StatusBadge } from "../components/Ui";

const icons = { "Two-wheeler": Bike, "Four-wheeler": Car, "EV Charging": Zap, Premium: Crown };

export default function Slots() {
  const [slots, setSlots] = useState([]);
  const [f, setF] = useState({ search: "", vehicleType: "", category: "", location: "", maxPrice: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [all, setAll] = useState([]);

  useEffect(() => { api.get("/slots").then(setAll); }, []);
  useEffect(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    setLoading(true);
    api.get("/slots?" + qs).then(setSlots).finally(() => setLoading(false));
  }, [f]);
  const locations = useMemo(() => [...new Set(all.map((s) => s.location))], [all]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="wrap page">
      <h1>Find Parking</h1><p className="mut" style={{ marginBottom: 20 }}>Live availability — updates immediately after every booking or cancellation.</p>
      <div className="card grid g4" style={{ marginBottom: 20 }}>
        <div><label>Search</label><input placeholder="Slot ID or location" value={f.search} onChange={set("search")} /></div>
        <div><label>Vehicle type</label><select value={f.vehicleType} onChange={set("vehicleType")}><option value="">All</option><option>Two-wheeler</option><option>Four-wheeler</option></select></div>
        <div><label>Category</label><select value={f.category} onChange={set("category")}><option value="">All</option>{["Two-wheeler", "Four-wheeler", "EV Charging", "Premium"].map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label>Location</label><select value={f.location} onChange={set("location")}><option value="">All</option>{locations.map((l) => <option key={l}>{l}</option>)}</select></div>
        <div><label>Max price / hour (PARK)</label><input type="number" min="0" value={f.maxPrice} onChange={set("maxPrice")} /></div>
        <div><label>Status</label><select value={f.status} onChange={set("status")}><option value="">All</option>{["Available", "Reserved", "Occupied", "Maintenance"].map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>
      {loading ? <p className="mut">Loading…</p> : slots.length === 0 ? <p className="mut">No slots match your filters.</p> : (
        <div className="grid g3">
          {slots.map((s) => { const Icon = icons[s.category] || Car; return (
            <Link to={`/slots/${s.slotId}`} className="card hover" key={s._id}>
              <div className="row between"><div className="icb" style={{ margin: 0 }}><Icon size={20} /></div><StatusBadge status={s.liveStatus} /></div>
              <h2 style={{ marginTop: 12 }}>{s.slotId}</h2>
              <p className="mut sm"><MapPin size={13} style={{ verticalAlign: -2 }} /> {s.location}</p>
              <div className="row between" style={{ marginTop: 12 }}><span className="mut sm">{s.category}</span><b style={{ color: "#22c55e" }}>{s.hourlyPrice} PARK/hr</b></div>
            </Link>); })}
        </div>
      )}
    </div>
  );
}
