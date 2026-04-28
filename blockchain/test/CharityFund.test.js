const { expect } = require("chai");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");

describe("CharityFund", function () {
  let charityFund;
  let owner, donor1, donor2;

  beforeEach(async function () {
    [owner, donor1, donor2] = await ethers.getSigners();

    const CharityFund = await ethers.getContractFactory("CharityFund");
    charityFund = await CharityFund.deploy(
      "Test Fund",
      ethers.parseEther("100"),
      owner.address
    );
  });

  it("Should initialize with correct values", async function () {
    const [name, goal, balance, isActive] = await charityFund.getFundDetails();
    expect(name).to.equal("Test Fund");
    expect(goal).to.equal(ethers.parseEther("100"));
    expect(balance).to.equal(0);
    expect(isActive).to.be.true;
  });

  it("Should accept donations", async function () {
    const donationAmount = ethers.parseEther("10");
    await donor1.sendTransaction({
      to: charityFund.getAddress(),
      value: donationAmount,
    });

    const [, , balance] = await charityFund.getFundDetails();
    expect(balance).to.equal(donationAmount);
  });

  it("Should emit DonationReceived event", async function () {
    const donationAmount = ethers.parseEther("5");
    await expect(
      charityFund.connect(donor1).donate("Test donation", { value: donationAmount })
    )
      .to.emit(charityFund, "DonationReceived")
      .withArgs(donor1.address, donationAmount, anyValue, "Test donation");
  });

  it("Should disburse funds", async function () {
    const donationAmount = ethers.parseEther("10");
    await donor1.sendTransaction({
      to: charityFund.getAddress(),
      value: donationAmount,
    });

    const disbursementAmount = ethers.parseEther("5");
    await charityFund.disburse(donor2.address, disbursementAmount, "Test disbursement");

    const [, , balance] = await charityFund.getFundDetails();
    expect(balance).to.equal(ethers.parseEther("5"));
  });

  it("Should not allow non-owner to disburse", async function () {
    const donationAmount = ethers.parseEther("10");
    await donor1.sendTransaction({
      to: charityFund.getAddress(),
      value: donationAmount,
    });

    await expect(
      charityFund.connect(donor1).disburse(donor2.address, ethers.parseEther("5"), "Unauthorized")
    ).to.be.revertedWith("Only owner can call this");
  });

  it("Should check goal reached", async function () {
    let isReached = await charityFund.isGoalReached();
    expect(isReached).to.be.false;

    await donor1.sendTransaction({
      to: charityFund.getAddress(),
      value: ethers.parseEther("100"),
    });

    isReached = await charityFund.isGoalReached();
    expect(isReached).to.be.true;
  });

  it("Should toggle fund status", async function () {
    let [, , , isActive] = await charityFund.getFundDetails();
    expect(isActive).to.be.true;

    await charityFund.toggleFundStatus();
    [, , , isActive] = await charityFund.getFundDetails();
    expect(isActive).to.be.false;
  });
});

describe("CharityFundFactory", function () {
  let factory;
  let owner, user1;

  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();
    const CharityFundFactory = await ethers.getContractFactory("CharityFundFactory");
    factory = await CharityFundFactory.deploy();
  });

  it("Should deploy a new fund", async function () {
    await factory.connect(user1).createFund("My Fund", ethers.parseEther("50"));

    const fundCount = await factory.getDeployedFundsCount();
    expect(fundCount).to.equal(1);
  });

  it("Should emit FundDeployed event", async function () {
    await expect(
      factory.connect(user1).createFund("My Fund", ethers.parseEther("50"))
    )
      .to.emit(factory, "FundDeployed")
      .withArgs(
        anyValue,
        user1.address,
        "My Fund",
        ethers.parseEther("50"),
        anyValue
      );
  });

  it("Should get user funds", async function () {
    await factory.connect(user1).createFund("Fund 1", ethers.parseEther("50"));
    await factory.connect(user1).createFund("Fund 2", ethers.parseEther("100"));

    const userFunds = await factory.getUserFunds(user1.address);
    expect(userFunds.length).to.equal(2);
  });
});
