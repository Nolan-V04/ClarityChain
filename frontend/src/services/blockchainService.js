import { ethers } from 'ethers';

// Smart Contract ABI for recording votes (simplified)
const CharityFundABI = [
  {
    stateMutability: 'payable',
    type: 'function',
    name: 'recordVote',
    inputs: [
      { name: 'requestId', type: 'string' },
      { name: 'voterAddress', type: 'address' },
      { name: 'vote', type: 'bool' },
    ],
    outputs: [],
  },
];

class BlockchainService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
  }

  /**
   * Initialize blockchain connection
   */
  async initialize() {
    try {
      // Check if MetaMask is installed
      if (!window.ethereum) {
        console.info('MetaMask not installed. Blockchain recording disabled.');
        return false;
      }

      this.provider = new ethers.BrowserProvider(window.ethereum);
      this.signer = await this.provider.getSigner();

      // Connect to contract
      const contractAddress = import.meta.env.VITE_CHARITY_FUND_ADDRESS || '0x';
      if (contractAddress === '0x') {
        return false;
      }

      if (!ethers.isAddress(contractAddress)) {
        console.info('Invalid contract address configured. Blockchain recording disabled.');
        return false;
      }

      this.contract = new ethers.Contract(contractAddress, CharityFundABI, this.signer);
      return true;
    } catch (error) {
      console.error('Error initializing blockchain:', error);
      return false;
    }
  }

  /**
   * Record a vote on blockchain
   */
  async recordVote(requestId, vote) {
    try {
      if (!this.signer || !this.contract) {
        const initialized = await this.initialize();
        if (!initialized) {
          console.warn('Blockchain not available for vote recording');
          return { success: true, blockchain: false, message: 'Vote recorded (blockchain not available)' };
        }
      }

      if (!this.contract) {
        console.warn('Blockchain contract not available for vote recording');
        return { success: true, blockchain: false, message: 'Vote recorded (blockchain not available)' };
      }

      const userAddress = await this.signer.getAddress();

      // Call contract method
      const tx = await this.contract.recordVote(requestId, userAddress, vote);

      // Wait for transaction to be mined
      const receipt = await tx.wait();

      console.log('Vote recorded on blockchain:', {
        requestId,
        vote,
        transactionHash: receipt.hash,
      });

      return {
        success: true,
        blockchain: true,
        transactionHash: receipt.hash,
        message: 'Vote recorded on blockchain successfully',
      };
    } catch (error) {
      // If blockchain fails, still allow vote to be recorded off-chain
      const errorMessage = String(error?.message || '');
      const isUserRejected =
        error?.code === 4001 ||
        error?.code === 'ACTION_REJECTED' ||
        error?.info?.error?.code === 4001 ||
        /user denied transaction signature|user rejected action|rejected/i.test(errorMessage);
      if (isUserRejected) {
        console.info('User rejected blockchain signature for vote recording. Continuing off-chain only.');
      } else {
        console.error('Error recording vote on blockchain:', error);
      }
      return {
        success: true,
        blockchain: false,
        message: isUserRejected
          ? 'Vote recorded off-chain. Blockchain signature was rejected.'
          : 'Vote recorded (blockchain recording failed, but vote saved)',
        error: isUserRejected ? undefined : errorMessage,
      };
    }
  }

  /**
   * Request wallet connection
   */
  async connectWallet() {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      return {
        success: true,
        account: accounts[0],
        message: 'Wallet connected successfully',
      };
    } catch (error) {
      console.error('Error connecting wallet:', error);
      return {
        success: false,
        message: error.message,
      };
    }
  }

  /**
   * Get current connected account
   */
  async getConnectedAccount() {
    try {
      if (!window.ethereum) {
        return null;
      }

      const accounts = await window.ethereum.request({
        method: 'eth_accounts',
      });

      return accounts.length > 0 ? accounts[0] : null;
    } catch (error) {
      console.error('Error getting connected account:', error);
      return null;
    }
  }

  /**
   * Get network info
   */
  async getNetworkInfo() {
    try {
      if (!this.provider) {
        await this.initialize();
      }

      if (!this.provider) {
        return null;
      }

      const network = await this.provider.getNetwork();
      return {
        chainId: network.chainId,
        name: network.name,
      };
    } catch (error) {
      console.error('Error getting network info:', error);
      return null;
    }
  }
}

export const blockchainService = new BlockchainService();
