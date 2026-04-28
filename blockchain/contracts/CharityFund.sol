// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CharityFund
 * @dev Manages individual charity funds with donations and disbursements
 * Emits events for on-chain transparency and audit trails
 */
contract CharityFund {
    address public fundOwner;
    string public fundName;
    uint256 public goalAmount;
    uint256 public currentBalance;
    bool public isActive;

    // Events
    event DonationReceived(
        address indexed donor,
        uint256 amount,
        uint256 timestamp,
        string message
    );

    event FundReleased(
        address indexed recipient,
        uint256 amount,
        uint256 timestamp,
        string reason
    );

    event FundCreated(
        string fundName,
        uint256 goalAmount,
        address indexed owner,
        uint256 timestamp
    );

    event FundStatusChanged(
        bool isActive,
        uint256 timestamp
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == fundOwner, "Only owner can call this");
        _;
    }

    modifier onlyActive() {
        require(isActive, "Fund is not active");
        _;
    }

    /**
     * @dev Initialize fund
     */
    constructor(
        string memory _fundName,
        uint256 _goalAmount,
        address _fundOwner
    ) {
        fundName = _fundName;
        goalAmount = _goalAmount;
        fundOwner = _fundOwner;
        currentBalance = 0;
        isActive = true;

        emit FundCreated(_fundName, _goalAmount, _fundOwner, block.timestamp);
    }

    /**
     * @dev Accept donations to fund
     */
    function donate(string memory _message) public payable onlyActive {
        require(msg.value > 0, "Donation amount must be greater than 0");

        currentBalance += msg.value;

        emit DonationReceived(
            msg.sender,
            msg.value,
            block.timestamp,
            _message
        );
    }

    /**
     * @dev Disburse funds to recipient (only owner)
     */
    function disburse(
        address payable _recipient,
        uint256 _amount,
        string memory _reason
    ) public onlyOwner {
        require(_amount > 0, "Disbursement amount must be greater than 0");
        require(
            _amount <= currentBalance,
            "Insufficient funds in the contract"
        );
        require(_recipient != address(0), "Invalid recipient address");

        currentBalance -= _amount;

        (bool success, ) = _recipient.call{value: _amount}("");
        require(success, "Disbursement failed");

        emit FundReleased(_recipient, _amount, block.timestamp, _reason);
    }

    /**
     * @dev Get current fund details
     */
    function getFundDetails()
        public
        view
        returns (
            string memory,
            uint256,
            uint256,
            bool
        )
    {
        return (fundName, goalAmount, currentBalance, isActive);
    }

    /**
     * @dev Check if goal is reached
     */
    function isGoalReached() public view returns (bool) {
        return currentBalance >= goalAmount;
    }

    /**
     * @dev Toggle fund active status
     */
    function toggleFundStatus() public onlyOwner {
        isActive = !isActive;
        emit FundStatusChanged(isActive, block.timestamp);
    }

    /**
     * @dev Get progress percentage
     */
    function getProgressPercentage() public view returns (uint256) {
        if (goalAmount == 0) return 0;
        return (currentBalance * 100) / goalAmount;
    }

    /**
     * @dev Allow fund to receive ETH directly
     */
    receive() external payable onlyActive {
        currentBalance += msg.value;
        emit DonationReceived(
            msg.sender,
            msg.value,
            block.timestamp,
            "Direct ETH transfer"
        );
    }
}
