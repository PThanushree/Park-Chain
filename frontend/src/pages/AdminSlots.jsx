import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../api";
import { Alert, Modal, StatusBadge } from "../components/Ui";

const empty = { slotId: "", location: "", vehicleType: "Four-wheeler", category: "Four-wheeler", hourlyPrice: "" };

export default function AdminSlots() {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState(null); // null = closed
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState("");

  const load = () => api.get("/slots").then(setSlots);
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setErr("");
    try {
      const body = { ...form, hourlyPrice: Number(form.hourlyPrice) };
      if (editing) await api.put("/slots/" + form.slotId, body); else await api.post("/slots", body);
      setForm(null); load();
    } catch (e2) { setErr(e2.message); }
  }
  const remove = async (id) => { if (!confirm(`Delete slot ${id}?`)) return; setErr(""); try { await api.del("/slots/" + id); load(); } catch (e) { setErr(e.message); } };
  const setStatus = async (id, status) => { setErr(""); try { await api.patch(`/slots/${id}/status`, { status }); load(); } catch (e) { setErr(e.message); } };

  return (
    <div className="wrap page">
      <div className="row between wrapx"><h1>Parking Slot Management</h1><button className="btn" onClick={() => { setEditing(false); setErr(""); setForm(empty); }}><Plus size={16} /> Add slot</button></div>
      <div style={{ height: 16 }} /><Alert>{!form && err}</Alert>
      <div className="card tablewrap">
        <table><thead><tr><th>Slot ID</th><th>Location</th><th>Vehicle</th><th>Category</th><th>Price/hr</th><th>Live status</th><th>Set status</th><th></th></tr></thead>
          <tbody>{slots.map((s) => (
            <tr key={s._id}><td><b>{s.slotId}</b></td><td>{s.location}</td><td>{s.vehicleType}</td><td>{s.category}</td><td>{s.hourlyPrice} PARK</td>
              <td><StatusBadge status={s.liveStatus} /></td>
              <td><select style={{ width: 130, padding: 6 }} value={s.status} onChange={(e) => setStatus(s.slotId, e.target.value)}>{["Available", "Occupied", "Maintenance"].map((x) => <option key={x}>{x}</option>)}</select></td>
              <td><div className="row">
                <button className="btn sec sm" onClick={() => { setEditing(true); setErr(""); setForm({ ...s }); }}><Pencil size={14} /></button>
                <button className="btn red sm" onClick={() => remove(s.slotId)}><Trash2 size={14} /></button></div></td></tr>
          ))}</tbody></table>
      </div>
      {form && (
        <Modal title={editing ? `Edit ${form.slotId}` : "Add parking slot"} onClose={() => setForm(null)}>
          <Alert>{err}</Alert>
          <form onSubmit={save}>
            <div className="field"><label>Slot ID</label><input required disabled={editing} value={form.slotId} onChange={set("slotId")} placeholder="A-10" /></div>
            <div className="field"><label>Parking location</label><input required value={form.location} onChange={set("location")} /></div>
            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="field"><label>Vehicle type</label><select value={form.vehicleType} onChange={set("vehicleType")}><option>Two-wheeler</option><option>Four-wheeler</option></select></div>
              <div className="field"><label>Category</label><select value={form.category} onChange={set("category")}>{["Two-wheeler", "Four-wheeler", "EV Charging", "Premium"].map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="field"><label>Hourly price (PARK)</label><input type="number" step="0.01" min="0.01" required value={form.hourlyPrice} onChange={set("hourlyPrice")} /></div>
            <button className="btn" style={{ width: "100%" }}>{editing ? "Save changes" : "Add slot"}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
