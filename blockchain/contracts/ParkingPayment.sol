// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Parking payment escrow using PARK tokens.
/// Refund policy (enforced on-chain using block.timestamp):
///   > 2 hours before start : 100% refund
///   <= 2 hours before start: 50% refund
///   after session start    : 0% refund
contract ParkingPayment is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status { None, Paid, Cancelled }

    struct Payment {
        address payer;
        uint256 amount;
        uint256 startTime;
        uint256 endTime;
        uint256 refunded;
        Status status;
    }

    uint256 public constant FULL_REFUND_WINDOW = 2 hours;

    IERC20 public immutable token;
    mapping(string => Payment) public payments; // bookingId => payment
    uint256 public totalPaid;
    uint256 public totalRefunded;

    event PaymentMade(address indexed payer, string bookingId, uint256 amount, uint256 startTime, uint256 endTime);
    event ReservationCancelled(address indexed payer, string bookingId, uint256 refundAmount, uint256 refundPercent);
    event RefundProcessed(address indexed payer, string bookingId, uint256 amount);

    constructor(address tokenAddress) {
        require(tokenAddress != address(0), "Invalid token");
        token = IERC20(tokenAddress);
    }

    /// @notice Pay for a reservation. Caller must first approve this contract for `amount` PARK.
    function pay(string calldata bookingId, uint256 amount, uint256 startTime, uint256 endTime) external nonReentrant {
        require(bytes(bookingId).length > 0, "Empty booking ID");
        require(payments[bookingId].status == Status.None, "Booking already paid");
        require(amount > 0, "Amount is zero");
        require(startTime > block.timestamp, "Start must be in the future");
        require(endTime > startTime, "Invalid time range");

        payments[bookingId] = Payment(msg.sender, amount, startTime, endTime, 0, Status.Paid);
        totalPaid += amount;
        token.safeTransferFrom(msg.sender, address(this), amount);

        emit PaymentMade(msg.sender, bookingId, amount, startTime, endTime);
    }

    function refundPercent(uint256 startTime) public view returns (uint256) {
        if (block.timestamp >= startTime) return 0;
        if (startTime - block.timestamp > FULL_REFUND_WINDOW) return 100;
        return 50;
    }

    /// @notice What would be refunded if the booking were cancelled right now
    function refundQuote(string calldata bookingId) external view returns (uint256 percent, uint256 refundAmount) {
        Payment storage p = payments[bookingId];
        require(p.status == Status.Paid, "No active payment");
        percent = refundPercent(p.startTime);
        refundAmount = (p.amount * percent) / 100;
    }

    /// @notice Cancel a paid booking; eligible PARK tokens are returned to the payer automatically.
    function cancel(string calldata bookingId) external nonReentrant {
        Payment storage p = payments[bookingId];
        require(p.status == Status.Paid, "No active payment");
        require(p.payer == msg.sender, "Not the payer");
        require(block.timestamp < p.endTime, "Session already ended");

        uint256 percent = refundPercent(p.startTime);
        uint256 refundAmount = (p.amount * percent) / 100;

        p.status = Status.Cancelled; // state updated before transfer (checks-effects-interactions)
        p.refunded = refundAmount;
        totalRefunded += refundAmount;

        emit ReservationCancelled(msg.sender, bookingId, refundAmount, percent);
        if (refundAmount > 0) {
            token.safeTransfer(msg.sender, refundAmount);
            emit RefundProcessed(msg.sender, bookingId, refundAmount);
        }
    }

    /// @notice Payment verification helper
    function verifyPayment(string calldata bookingId, address payer, uint256 amount) external view returns (bool) {
        Payment storage p = payments[bookingId];
        return p.status == Status.Paid && p.payer == payer && p.amount == amount;
    }
}
