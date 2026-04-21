const { ethers } = require("hardhat");

async function main() {
  console.log("Deploying Real Estate SaaS Platform Contracts...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Deploy PropertyToken contract
  console.log("\n1. Deploying PropertyToken contract...");
  const PropertyToken = await ethers.getContractFactory("PropertyToken");
  const propertyToken = await PropertyToken.deploy(
    "Real Estate Token",
    "RET",
    deployer.address // fee wallet
  );
  await propertyToken.deployed();
  console.log("PropertyToken deployed to:", propertyToken.address);

  // Deploy RealEstateDEX contract
  console.log("\n2. Deploying RealEstateDEX contract...");
  const RealEstateDEX = await ethers.getContractFactory("RealEstateDEX");
  const realEstateDEX = await RealEstateDEX.deploy(deployer.address);
  await realEstateDEX.deployed();
  console.log("RealEstateDEX deployed to:", realEstateDEX.address);

  // Deploy MultiPaymentGateway contract
  console.log("\n3. Deploying MultiPaymentGateway contract...");
  const MultiPaymentGateway = await ethers.getContractFactory("MultiPaymentGateway");
  const multiPaymentGateway = await MultiPaymentGateway.deploy(deployer.address);
  await multiPaymentGateway.deployed();
  console.log("MultiPaymentGateway deployed to:", multiPaymentGateway.address);

  // Create a sample property for testing
  console.log("\n4. Creating sample property...");
  const createPropertyTx = await propertyToken.createProperty(
    "Luxury Downtown Apartment",
    "123 Main Street, New York, NY",
    ethers.utils.parseEther("100"), // $100,000 in ETH
    ethers.utils.parseEther("1000"), // 1000 tokens
    ethers.utils.parseEther("1"), // Min investment: 1 ETH
    ethers.utils.parseEther("100"), // Max investment: 100 ETH
    500, // 5% rental yield
    "QmSamplePropertyDocumentHash"
  );
  await createPropertyTx.wait();
  console.log("Sample property created");

  // Get the property ID (should be 0 since it's the first property)
  const property = await propertyToken.getProperty(0);
  console.log("Property details:", {
    name: property.name,
    location: property.location,
    totalValue: ethers.utils.formatEther(property.totalValue),
    totalTokens: ethers.utils.formatEther(property.totalTokens)
  });

  console.log("\n=== Deployment Summary ===");
  console.log("PropertyToken:", propertyToken.address);
  console.log("RealEstateDEX:", realEstateDEX.address);
  console.log("MultiPaymentGateway:", multiPaymentGateway.address);
  console.log("Deployer:", deployer.address);

  // Save contract addresses to a file for frontend use
  const fs = require("fs");
  const contractAddresses = {
    PropertyToken: propertyToken.address,
    RealEstateDEX: realEstateDEX.address,
    MultiPaymentGateway: multiPaymentGateway.address,
    network: hre.network.name,
    deployedAt: new Date().toISOString()
  };

  fs.writeFileSync(
    "frontend/js/contracts.json",
    JSON.stringify(contractAddresses, null, 2)
  );
  console.log("\nContract addresses saved to frontend/js/contracts.json");

  console.log("\n=== Verification Instructions ===");
  console.log("To verify contracts on Etherscan, run:");
  console.log(`npx hardhat verify --network ${hre.network.name} ${propertyToken.address} "Real Estate Token" "RET" "${deployer.address}"`);
  console.log(`npx hardhat verify --network ${hre.network.name} ${realEstateDEX.address} "${deployer.address}"`);
  console.log(`npx hardhat verify --network ${hre.network.name} ${multiPaymentGateway.address} "${deployer.address}"`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
