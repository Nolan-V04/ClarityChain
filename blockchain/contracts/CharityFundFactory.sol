// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./CharityFund.sol";

/**
 * @title CharityFundFactory
 * @dev Factory contract to deploy and manage multiple charity funds
 */
contract CharityFundFactory {
    address[] public deployedFunds;
    mapping(address => bool) public isFundDeployed;
    mapping(address => address) public fundToOwner;

    event FundDeployed(
        address indexed fundAddress,
        address indexed owner,
        string fundName,
        uint256 goalAmount,
        uint256 timestamp
    );

    event FundRemoved(address indexed fundAddress, uint256 timestamp);

    /**
     * @dev Deploy a new charity fund
     */
    function createFund(
        string memory _fundName,
        uint256 _goalAmount
    ) public returns (address) {
        require(_goalAmount > 0, "Goal amount must be greater than 0");
        require(bytes(_fundName).length > 0, "Fund name cannot be empty");

        CharityFund newFund = new CharityFund(
            _fundName,
            _goalAmount,
            msg.sender
        );

        address fundAddress = address(newFund);

        deployedFunds.push(fundAddress);
        isFundDeployed[fundAddress] = true;
        fundToOwner[fundAddress] = msg.sender;

        emit FundDeployed(
            fundAddress,
            msg.sender,
            _fundName,
            _goalAmount,
            block.timestamp
        );

        return fundAddress;
    }

    /**
     * @dev Get all deployed funds count
     */
    function getDeployedFundsCount() public view returns (uint256) {
        return deployedFunds.length;
    }

    /**
     * @dev Get all deployed fund addresses
     */
    function getDeployedFunds() public view returns (address[] memory) {
        return deployedFunds;
    }

    /**
     * @dev Get fund address by index
     */
    function getFundByIndex(uint256 _index)
        public
        view
        returns (address)
    {
        require(_index < deployedFunds.length, "Index out of bounds");
        return deployedFunds[_index];
    }

    /**
     * @dev Get user's funds
     */
    function getUserFunds(address _user)
        public
        view
        returns (address[] memory)
    {
        uint256 count = 0;

        // Count user's funds
        for (uint256 i = 0; i < deployedFunds.length; i++) {
            if (fundToOwner[deployedFunds[i]] == _user) {
                count++;
            }
        }

        // Create array of user's funds
        address[] memory userFunds = new address[](count);
        uint256 index = 0;

        for (uint256 i = 0; i < deployedFunds.length; i++) {
            if (fundToOwner[deployedFunds[i]] == _user) {
                userFunds[index] = deployedFunds[i];
                index++;
            }
        }

        return userFunds;
    }
}
