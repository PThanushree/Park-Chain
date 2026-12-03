const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer, ...others] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();

  const token = await (await hre.ethers.getContractFactory("ParkToken")).deploy();
  await token.waitForDeployment();
  const parking = await (await hre.ethers.getContractFactory("ParkingPayment")).deploy(await token.getAddress());
  await parking.waitForDeployment();

  // Give demo accounts #1-#4 1000 PARK each
  for (const acc of others.slice(0, 4)) {
    await (await token.transfer(acc.address, hre.ethers.parseEther("1000"))).wait();
  }

  const out = {
    chainId: Number(network.chainId),
    token: { address: await token.getAddress(), abi: (await hre.artifacts.readArtifact("ParkToken")).abi },
    parking: { address: await parking.getAddress(), abi: (await hre.artifacts.readArtifact("ParkingPayment")).abi },
  };
  for (const target of ["../../backend/src/contracts.json", "../../frontend/src/contracts.json"]) {
    fs.writeFileSync(path.join(__dirname, target), JSON.stringify(out, null, 2));
  }

  console.log("PARK token     :", out.token.address);
  console.log("ParkingPayment :", out.parking.address);
  console.log("Deployer       :", deployer.address);
  console.log("1000 PARK sent to accounts #1-#4. Contract info written to backend/ and frontend/.");
}

main().catch((e) => { console.error(e); process.exit(1); });
