const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const H = 3600;
const e = (n) => ethers.parseEther(String(n));

async function deploy() {
  const [owner, user, other] = await ethers.getSigners();
  const token = await (await ethers.getContractFactory("ParkToken")).deploy();
  const parking = await (await ethers.getContractFactory("ParkingPayment")).deploy(await token.getAddress());
  await token.transfer(user.address, e(1000));
  await token.connect(user).approve(await parking.getAddress(), ethers.MaxUint256);
  return { owner, user, other, token, parking };
}

async function book(parking, user, id, startOffset, amount = 10) {
  const start = (await time.latest()) + startOffset;
  await parking.connect(user).pay(id, e(amount), start, start + H);
  return start;
}

describe("PARK token", () => {
  it("has demo balances and a faucet", async () => {
    const { other, token } = await loadFixture(deploy);
    await token.connect(other).faucet();
    expect(await token.balanceOf(other.address)).to.equal(e(500));
    await expect(token.connect(other).faucet()).to.be.revertedWith("Faucet cooldown active");
  });
});

describe("ParkingPayment", () => {
  it("accepts payment, escrows tokens and emits event", async () => {
    const { user, token, parking } = await loadFixture(deploy);
    const start = (await time.latest()) + 5 * H;
    await expect(parking.connect(user).pay("B1", e(10), start, start + H)).to.emit(parking, "PaymentMade");
    expect(await token.balanceOf(user.address)).to.equal(e(990));
    expect(await token.balanceOf(await parking.getAddress())).to.equal(e(10));
    expect(await parking.verifyPayment("B1", user.address, e(10))).to.equal(true);
    expect(await parking.verifyPayment("B1", user.address, e(9))).to.equal(false);
  });

  it("rejects duplicate booking IDs, bad times and insufficient balance", async () => {
    const { user, other, parking } = await loadFixture(deploy);
    await book(parking, user, "B1", 5 * H);
    await expect(book(parking, user, "B1", 5 * H)).to.be.revertedWith("Booking already paid");
    const now = await time.latest();
    await expect(parking.connect(user).pay("B2", e(1), now - 10, now + H)).to.be.revertedWith("Start must be in the future");
    await expect(parking.connect(other).pay("B3", e(1), now + H, now + 2 * H)).to.be.reverted; // no allowance/balance
  });

  it("refunds 100% when cancelled more than 2 hours before start", async () => {
    const { user, token, parking } = await loadFixture(deploy);
    await book(parking, user, "B1", 5 * H);
    await expect(parking.connect(user).cancel("B1")).to.emit(parking, "RefundProcessed").withArgs(user.address, "B1", e(10));
    expect(await token.balanceOf(user.address)).to.equal(e(1000));
  });

  it("refunds 50% within 2 hours of start", async () => {
    const { user, token, parking } = await loadFixture(deploy);
    const start = await book(parking, user, "B1", 3 * H);
    await time.increaseTo(start - H);
    await parking.connect(user).cancel("B1");
    expect(await token.balanceOf(user.address)).to.equal(e(995));
  });

  it("gives no refund after the session started", async () => {
    const { user, token, parking } = await loadFixture(deploy);
    const start = await book(parking, user, "B1", 3 * H);
    await time.increaseTo(start + 60);
    await expect(parking.connect(user).cancel("B1")).to.emit(parking, "ReservationCancelled").withArgs(user.address, "B1", 0, 0);
    expect(await token.balanceOf(user.address)).to.equal(e(990));
  });

  it("prevents repeated refunds and cancellation by others", async () => {
    const { user, other, parking } = await loadFixture(deploy);
    await book(parking, user, "B1", 5 * H);
    await expect(parking.connect(other).cancel("B1")).to.be.revertedWith("Not the payer");
    await parking.connect(user).cancel("B1");
    await expect(parking.connect(user).cancel("B1")).to.be.revertedWith("No active payment");
  });
});
