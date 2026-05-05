const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying ClarityChain contracts...");

  const privateKey = process.env.PRIVATE_KEY || "";
  if (!/^0x[a-fA-F0-9]{64}$/.test(privateKey)) {
    throw new Error(
      "Missing or invalid PRIVATE_KEY in blockchain/.env. Set a real Sepolia deployer private key that starts with 0x and has 64 hex characters."
    );
  }

  // Deploy CharityFundFactory
  const CharityFundFactory = await hre.ethers.getContractFactory("CharityFundFactory");
  const factory = await CharityFundFactory.deploy();
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ CharityFundFactory deployed to:", factoryAddress);

  // Save deployment addresses
  const deploymentData = {
    CharityFundFactory: factoryAddress,
    network: hre.network.name,
    timestamp: new Date().toISOString(),
  };

  const fs = require("fs");
  fs.writeFileSync(
    "./deployments.json",
    JSON.stringify(deploymentData, null, 2)
  );

  console.log("📝 Deployment addresses saved to deployments.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
