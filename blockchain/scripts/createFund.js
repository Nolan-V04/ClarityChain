const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Creating fund with account: ${deployer.address}`);

  // Get deployed factory
  const factoryAbi = require("../artifacts/contracts/CharityFundFactory.sol/CharityFundFactory.json");
  const factoryAddress = process.env.FACTORY_ADDRESS || require("../deployments.json").CharityFundFactory;

  const factory = new hre.ethers.Contract(
    factoryAddress,
    factoryAbi.abi,
    deployer
  );

  // Create a new fund
  const tx = await factory.createFund(
    "Education Fund",
    hre.ethers.parseEther("10")
  );
  const receipt = await tx.wait();

  console.log("✅ Fund created!");
  console.log("Transaction hash:", receipt.hash);

  // Get deployed funds
  const fundCount = await factory.getDeployedFundsCount();
  console.log(`Total funds created: ${fundCount}`);

  const funds = await factory.getDeployedFunds();
  console.log("All funds:", funds);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
