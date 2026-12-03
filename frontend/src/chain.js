import { ethers } from "ethers";
import deployment from "./contracts.json";

export const RPC = import.meta.env.VITE_RPC_URL || "http://127.0.0.1:8545";
export const readProvider = new ethers.JsonRpcProvider(RPC);
export { deployment };

export const isDeployed = () =>
  Boolean(deployment.parking.address && deployment.token.address);

export function getContracts(runner) {
  if (!isDeployed())
    throw new Error(
      "Smart contracts are not deployed. Run `npm run deploy` and restart the frontend.",
    );
  return {
    token: new ethers.Contract(
      deployment.token.address,
      deployment.token.abi,
      runner,
    ),
    parking: new ethers.Contract(
      deployment.parking.address,
      deployment.parking.abi,
      runner,
    ),
  };
}

// Hardhat's well-known test mnemonic (local use only). Account #1 is the demo wallet.
const HARDHAT_MNEMONIC =
  "test test test test test test test test test test test junk";
export function demoSigner(index = 1) {
  const w = ethers.HDNodeWallet.fromPhrase(
    HARDHAT_MNEMONIC,
    undefined,
    `m/44'/60'/0'/0/${index}`,
  ).connect(readProvider);
  const send = w.sendTransaction.bind(w);
  w.sendTransaction = async (tx) => {
    const hex = await readProvider.send("eth_getTransactionCount", [
      w.address,
      "latest",
    ]);
    return send({ ...tx, nonce: Number(hex) });
  };
  return w;
}
export async function switchToLocalChain() {
  const chainId = "0x" + deployment.chainId.toString(16);
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId }],
    });
  } catch (e) {
    if (e.code === 4902 || e.code === -32603) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId,
            chainName: "Hardhat Local",
            rpcUrls: [RPC],
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
          },
        ],
      });
    } else throw e;
  }
}
