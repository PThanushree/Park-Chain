import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import { demoSigner, getContracts, isDeployed, readProvider, switchToLocalChain } from "../chain";

const Ctx = createContext(null);
export const useWallet = () => useContext(Ctx);

export function WalletProvider({ children }) {
  const [signer, setSigner] = useState(null);
  const [address, setAddress] = useState("");
  const [mode, setMode] = useState(""); // "metamask" | "demo"
  const [balance, setBalance] = useState(null);

  const refresh = useCallback(async (addr = address) => {
    if (!addr || !isDeployed()) return setBalance(null);
    try {
      const b = await getContracts(readProvider).token.balanceOf(addr);
      setBalance(ethers.formatUnits(b, 18));
    } catch { setBalance(null); }
  }, [address]);

  useEffect(() => { refresh(); }, [address, refresh]);

  const connectMetaMask = async () => {
    if (!window.ethereum) throw new Error("MetaMask not detected. Install it, or use the Demo Wallet.");
    await window.ethereum.request({ method: "eth_requestAccounts" });
    await switchToLocalChain();
    const s = await new ethers.BrowserProvider(window.ethereum).getSigner();
    setSigner(s); setAddress(await s.getAddress()); setMode("metamask");
    localStorage.setItem("walletMode", "metamask");
  };

  const connectDemo = async () => {
    const s = demoSigner(1);
    setSigner(s); setAddress(s.address); setMode("demo");
    localStorage.setItem("walletMode", "demo");
  };

  const disconnect = () => { setSigner(null); setAddress(""); setMode(""); setBalance(null); localStorage.removeItem("walletMode"); };

  // Restore the previous wallet on page load
  useEffect(() => {
    const saved = localStorage.getItem("walletMode");
    if (saved === "demo") connectDemo();
    if (saved === "metamask" && window.ethereum) {
      window.ethereum.request({ method: "eth_accounts" }).then((a) => a.length && connectMetaMask()).catch(() => {});
    }
    if (window.ethereum?.on) window.ethereum.on("accountsChanged", () => localStorage.getItem("walletMode") === "metamask" && connectMetaMask().catch(disconnect));
    // eslint-disable-next-line
  }, []);

  return <Ctx.Provider value={{ signer, address, mode, balance, refresh, connectMetaMask, connectDemo, disconnect }}>{children}</Ctx.Provider>;
}
