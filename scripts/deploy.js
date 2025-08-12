const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("🚀 Deploying contracts with account:", deployer.address);

  // ✅ Deploy GameToken
  console.log("📦 Deploying GameToken...");
  const GameToken = await hre.ethers.getContractFactory("GameToken");
  const gameToken = await GameToken.deploy();
  await gameToken.waitForDeployment();
  console.log("✅ GameToken deployed at:", await gameToken.getAddress());

  // Example USDT address for local testnet (replace with real one on mainnet/testnet)
  const usdtAddress = "0x0000000000000000000000000000000000000001";

  // Set GT per USDT (6 decimals for USDT)
  const gtPerUsdt = hre.ethers.parseUnits("100", 6); // 1 USDT = 100 GT

  // ✅ Deploy TokenStore
  console.log("📦 Deploying TokenStore...");
  const TokenStore = await hre.ethers.getContractFactory("TokenStore");
  const tokenStore = await TokenStore.deploy(usdtAddress, await gameToken.getAddress(), gtPerUsdt);
  await tokenStore.waitForDeployment();
  console.log("✅ TokenStore deployed at:", await tokenStore.getAddress());

  // ✅ Give minting rights to TokenStore
  console.log("⚙️ Setting minter to TokenStore...");
  const tx = await gameToken.setTokenStore(await tokenStore.getAddress());
  await tx.wait();
  console.log("✅ Minter set to TokenStore");
}

// Hardhat execution
main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
