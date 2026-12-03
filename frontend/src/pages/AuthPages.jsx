import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/Auth";
import { Alert } from "../components/Ui";

function Box({ title, sub, children, footer }) {
  return (
    <div className="wrap"><div className="card authbox">
      <h1>{title}</h1><p className="mut" style={{ marginBottom: 20 }}>{sub}</p>
      {children}
      <p className="mut sm center" style={{ marginTop: 16 }}>{footer}</p>
    </div></div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try { const u = await login(f.email, f.password); nav(u.role === "admin" ? "/admin" : "/dashboard"); }
    catch (e2) { setErr(e2.message); }
  };
  return (
    <Box title="Welcome back" sub="Login to manage your parking." footer={<>New here? <Link to="/register" style={{ color: "#22c55e" }}>Create an account</Link></>}>
      <Alert>{err}</Alert>
      <form onSubmit={submit}>
        <div className="field"><label>Email</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="field"><label>Password</label><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <button className="btn" style={{ width: "100%" }}>Login</button>
      </form>
      <div className="alert info sm" style={{ marginTop: 16, marginBottom: 0 }}>
        Demo — User: user@parking.com / User@123<br />Admin: admin@parking.com / Admin@123
      </div>
    </Box>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", vehicleNumber: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try { await register(f); nav("/dashboard"); } catch (e2) { setErr(e2.message); }
  };
  return (
    <Box title="Create account" sub="Register to start booking parking." footer={<>Already registered? <Link to="/login" style={{ color: "#22c55e" }}>Login</Link></>}>
      <Alert>{err}</Alert>
      <form onSubmit={submit}>
        <div className="field"><label>Full name</label><input required value={f.name} onChange={set("name")} /></div>
        <div className="field"><label>Email</label><input type="email" required value={f.email} onChange={set("email")} /></div>
        <div className="field"><label>Password (min 6 characters)</label><input type="password" required minLength={6} value={f.password} onChange={set("password")} /></div>
        <div className="field"><label>Vehicle number</label><input required placeholder="KA01AB1234" value={f.vehicleNumber} onChange={set("vehicleNumber")} /></div>
        <button className="btn" style={{ width: "100%" }}>Register</button>
      </form>
    </Box>
  );
}
