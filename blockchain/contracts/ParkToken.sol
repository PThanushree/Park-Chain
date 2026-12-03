// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title PARK demo token (local/academic use only - has no real value)
contract ParkToken is ERC20, Ownable {
    uint256 public constant FAUCET_AMOUNT = 500 ether; // 500 PARK
    uint256 public constant FAUCET_COOLDOWN = 1 minutes;
    mapping(address => uint256) public lastFaucetClaim;

    constructor() ERC20("Park Token", "PARK") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 ether);
    }

    /// @notice Anyone can claim free demo tokens (rate limited per address)
    function faucet() external {
        require(
            lastFaucetClaim[msg.sender] == 0 || block.timestamp >= lastFaucetClaim[msg.sender] + FAUCET_COOLDOWN,
            "Faucet cooldown active"
        );
        lastFaucetClaim[msg.sender] = block.timestamp;
        _mint(msg.sender, FAUCET_AMOUNT);
    }
}
