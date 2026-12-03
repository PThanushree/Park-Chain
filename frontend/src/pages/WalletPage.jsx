import { useState } from "react";
import { Coins, PlugZap, FlaskConical } from "lucide-react";
import { deployment, getContracts, isDeployed } from "../chain";
import { useWallet } from "../context/Wallet";
import { fmtNum } from "../api";
import { Alert } from "../components/Ui";

export default function WalletPage() {
  const { address, mode, balance, signer, refresh, connectMetaMask, connectDemo, disconnect } = useWallet();
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn) => { setErr(""); setOk(""); setBusy(true); try { await fn(); } catch (e) { setErr(e.shortMessage || e.reason || e.message); } finally { setBusy(false); } };
  const faucet = () => run(async () => { await (await getContracts(signer).token.faucet()).wait(); await refresh(); setOk("500 demo PARK tokens added to your wallet."); });

  return (
    <div className="wrap page">
      <h1>My Wallet</h1><p className="mut" style={{ marginBottom: 20 }}>Local Hardhat blockchain · PARK demo tokens have no real value.</p>
      {!isDeployed() && <Alert>Contracts not deployed. Run <code>npm run deploy</code> then restart the frontend.</Alert>}
      <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>
      <div className="grid g2">
        <div className="card">
          <h2>Balance</h2>
          <div style={{ fontSize: 40, fontWeight: 800, margin: "10px 0" }}>{address && balance !== null ? fmtNum(balance) : "—"} <span style={{ fontSize: 18 }} className="mut">PARK</span></div>
          {address ? (
            <>
              <div className="kv"><span className="mut">Mode</span><b>{mode === "metamask" ? "MetaMask" : "Local demo wallet (Hardhat account #1)"}</b></div>
              <div className="kv"><span className="mut">Address</span><b className="sm" style={{ wordBreak: "break-all" }}>{address}</b></div>
              <div className="row wrapx" style={{ marginTop: 16 }}>
                <button className="btn" disabled={busy} onClick={faucet}><Coins size={16} /> Claim 500 PARK</button>
                <button className="btn sec" onClick={() => refresh()}>Refresh</button>
                <button className="btn sec" onClick={disconnect}>Disconnect</button>
              </div>
              <p className="mut sm" style={{ marginTop: 10 }}>The faucet is an on-chain call to the PARK contract (1-minute cooldown).</p>
            </>
          ) : (
            <div className="row wrapx" style={{ marginTop: 10 }}>
              <button className="btn blue" onClick={() => run(connectMetaMask)}><PlugZap size={16} /> Connect MetaMask</button>
              <button className="btn sec" onClick={() => run(connectDemo)}><FlaskConical size={16} /> Use Demo Wallet</button>
            </div>
          )}
        </div>
        <div className="card">
          <h2>MetaMask setup</h2>
          <ol className="sm mut" style={{ paddingLeft: 18, marginTop: 10, lineHeight: 1.9 }}>
            <li>Start the node: <code>npm run chain</code></li>
            <li>Click <b>Connect MetaMask</b> — the Hardhat Local network (chain 31337, RPC http://127.0.0.1:8545) is added automatically.</li>
            <li>Import a Hardhat account: MetaMask → Import account → paste a private key printed by the node (Account #1 has 1000 PARK).</li>
            <li>Import the token: Import tokens → address below, symbol PARK, 18 decimals.</li>
          </ol>
          <div className="kv"><span className="mut">PARK token</span><b className="sm" style={{ wordBreak: "break-all" }}>{deployment.token.address || "not deployed"}</b></div>
          <div className="kv"><span className="mut">Payment contract</span><b className="sm" style={{ wordBreak: "break-all" }}>{deployment.parking.address || "not deployed"}</b></div>
          <Alert type="info"><b>Demo wallet mode</b> signs real transactions on the local chain with Hardhat's public test key — it is clearly a test account, not a private wallet.</Alert>
        </div>
      </div>
    </div>
  );
}
