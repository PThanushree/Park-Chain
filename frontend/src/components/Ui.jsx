import { useEffect, useState } from "react";
import { Copy, ExternalLink, X } from "lucide-react";
import { readProvider } from "../chain";

export const StatusBadge = ({ status }) => <span className={`badge b-${String(status).replace(/ /g, "-")}`}>{status}</span>;

export const Stat = ({ icon: Icon, label, value, sub }) => (
  <div className="card stat">
    <div className="row between"><span className="mut sm">{label}</span><Icon size={20} className="ic" /></div>
    <div className="v">{value}</div>
    {sub && <div className="mut sm">{sub}</div>}
  </div>
);

export function Modal({ title, onClose, children }) {
  return (
    <div className="modalbg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="row between" style={{ marginBottom: 16 }}>
          <h2>{title}</h2>
          <button className="btn sec sm" onClick={onClose}><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Alert = ({ type = "err", children }) => (children ? <div className={`alert ${type}`}>{children}</div> : null);

// Shows a shortened tx hash; click opens real transaction details read from the local chain
export function TxHash({ hash }) {
  const [open, setOpen] = useState(false);
  if (!hash) return <span className="mut">—</span>;
  return (
    <>
      <button className="hash" onClick={() => setOpen(true)} title="View transaction details">
        {hash.slice(0, 10)}…{hash.slice(-6)} <ExternalLink size={12} />
      </button>
      {open && <TxModal hash={hash} onClose={() => setOpen(false)} />}
    </>
  );
}

function TxModal({ hash, onClose }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const [tx, rc] = await Promise.all([readProvider.getTransaction(hash), readProvider.getTransactionReceipt(hash)]);
        if (!tx || !rc) throw new Error("Transaction not found on the local chain (was the Hardhat node restarted?)");
        const block = await readProvider.getBlock(rc.blockNumber);
        setD({ tx, rc, time: new Date(block.timestamp * 1000).toLocaleString() });
      } catch (e) { setErr(e.message); }
    })();
  }, [hash]);
  return (
    <Modal title="Blockchain Transaction" onClose={onClose}>
      <div className="kv"><span className="mut">Hash</span><b className="sm" style={{ wordBreak: "break-all", maxWidth: 330 }}>{hash} <Copy size={12} style={{ cursor: "pointer" }} onClick={() => navigator.clipboard.writeText(hash)} /></b></div>
      {err && <Alert>{err}</Alert>}
      {!d && !err && <p className="mut">Loading from local node…</p>}
      {d && (
        <>
          <div className="kv"><span className="mut">Status</span><b>{d.rc.status === 1 ? "Success" : "Failed"}</b></div>
          <div className="kv"><span className="mut">Block</span><b>{d.rc.blockNumber}</b></div>
          <div className="kv"><span className="mut">Time</span><b>{d.time}</b></div>
          <div className="kv"><span className="mut">From</span><b className="sm">{d.tx.from}</b></div>
          <div className="kv"><span className="mut">To (contract)</span><b className="sm">{d.tx.to}</b></div>
          <div className="kv"><span className="mut">Gas used</span><b>{d.rc.gasUsed.toString()}</b></div>
          <div className="kv"><span className="mut">Event logs</span><b>{d.rc.logs.length}</b></div>
        </>
      )}
    </Modal>
  );
}
