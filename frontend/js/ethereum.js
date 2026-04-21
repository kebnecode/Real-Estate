// Ethereum and MetaMask Integration

class EthereumIntegration {
    constructor() {
        this.web3 = null;
        this.accounts = [];
        this.contract = null;
        this.networkId = null;
        this.isInitialized = false;
    }

    async initialize() {
        try {
            // Check if MetaMask is installed
            if (typeof window.ethereum === 'undefined') {
                throw new Error('MetaMask is not installed');
            }

            // Initialize Web3
            this.web3 = new Web3(window.ethereum);

            // Get network ID
            this.networkId = await this.web3.eth.net.getId();
            
            // Load contract
            await this.loadContract();

            // Get accounts
            await this.getAccounts();

            // Setup event listeners
            this.setupEventListeners();

            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Failed to initialize Ethereum integration:', error);
            throw error;
        }
    }

    async loadContract() {
        try {
            // Load contract ABI and address
            const response = await fetch('js/contract-abi.json');
            const abi = await response.json();
            
            const contractResponse = await fetch('js/contracts.json');
            const contracts = await contractResponse.json();
            
            this.contract = new this.web3.eth.Contract(abi, contracts.PropertyToken);
            console.log('Contract loaded:', this.contract);
        } catch (error) {
            console.error('Failed to load contract:', error);
            throw error;
        }
    }

    async getAccounts() {
        try {
            this.accounts = await this.web3.eth.getAccounts();
            return this.accounts;
        } catch (error) {
            console.error('Failed to get accounts:', error);
            throw error;
        }
    }

    async connectWallet() {
        try {
            // Request account access
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            await this.getAccounts();
            
            if (this.accounts.length > 0) {
                this.showNotification('Wallet connected successfully', 'success');
                this.updateWalletUI();
                return this.accounts[0];
            }
        } catch (error) {
            console.error('Failed to connect wallet:', error);
            this.showNotification('Failed to connect wallet', 'error');
            throw error;
        }
    }

    async switchNetwork(networkName) {
        try {
            const networks = {
                'mainnet': {
                    chainId: '0x1',
                    chainName: 'Ethereum Mainnet',
                    rpcUrls: ['https://mainnet.infura.io/v3/'],
                    nativeCurrency: {
                        name: 'Ether',
                        symbol: 'ETH',
                        decimals: 18
                    }
                },
                'sepolia': {
                    chainId: '0xaa36a7',
                    chainName: 'Sepolia Testnet',
                    rpcUrls: ['https://sepolia.infura.io/v3/'],
                    nativeCurrency: {
                        name: 'Ether',
                        symbol: 'ETH',
                        decimals: 18
                    }
                }
            };

            const network = networks[networkName];
            if (!network) {
                throw new Error('Unknown network');
            }

            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: network.chainId }]
            });
        } catch (error) {
            if (error.code === 4902) {
                // Network doesn't exist, add it
                await this.addNetwork(networkName);
            } else {
                throw error;
            }
        }
    }

    async addNetwork(networkName) {
        const networks = {
            'sepolia': {
                chainId: '0xaa36a7',
                chainName: 'Sepolia Testnet',
                rpcUrls: ['https://sepolia.infura.io/v3/'],
                nativeCurrency: {
                    name: 'Ether',
                    symbol: 'ETH',
                    decimals: 18
                }
            }
        };

        const network = networks[networkName];
        if (!network) {
            throw new Error('Unknown network');
        }

        await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [network]
        });
    }

    async getBalance(address = null) {
        try {
            const account = address || this.accounts[0];
            if (!account) {
                throw new Error('No account available');
            }

            const balance = await this.web3.eth.getBalance(account);
            return this.web3.utils.fromWei(balance, 'ether');
        } catch (error) {
            console.error('Failed to get balance:', error);
            throw error;
        }
    }

    async getTokenBalance(address = null) {
        try {
            const account = address || this.accounts[0];
            if (!account) {
                throw new Error('No account available');
            }

            const balance = await this.contract.methods.balanceOf(account).call();
            return this.web3.utils.fromWei(balance, 'ether');
        } catch (error) {
            console.error('Failed to get token balance:', error);
            throw error;
        }
    }

    async getProperty(propertyId) {
        try {
            const property = await this.contract.methods.getProperty(propertyId).call();
            return {
                name: property[0],
                location: property[1],
                totalValue: this.web3.utils.fromWei(property[2], 'ether'),
                totalTokens: this.web3.utils.fromWei(property[3], 'ether'),
                tokensSold: this.web3.utils.fromWei(property[4], 'ether'),
                minInvestment: this.web3.utils.fromWei(property[5], 'ether'),
                maxInvestment: this.web3.utils.fromWei(property[6], 'ether'),
                rentalYield: property[7],
                isActive: property[8],
                creator: property[9],
                createdAt: new Date(property[10] * 1000),
                propertyDocumentHash: property[11]
            };
        } catch (error) {
            console.error('Failed to get property:', error);
            throw error;
        }
    }

    async getInvestorProperties(address = null) {
        try {
            const account = address || this.accounts[0];
            if (!account) {
                throw new Error('No account available');
            }

            const result = await this.contract.methods.getInvestorProperties(account).call();
            return {
                propertyIds: result[0],
                tokenAmounts: result[1].map(amount => this.web3.utils.fromWei(amount, 'ether'))
            };
        } catch (error) {
            console.error('Failed to get investor properties:', error);
            throw error;
        }
    }

    async invest(propertyId, tokenAmount, ethAmount) {
        try {
            if (!this.accounts[0]) {
                throw new Error('No account available');
            }

            const value = this.web3.utils.toWei(ethAmount.toString(), 'ether');
            const tokens = this.web3.utils.toWei(tokenAmount.toString(), 'ether');

            // Estimate gas
            const gasEstimate = await this.contract.methods.invest(propertyId, tokens).estimateGas({
                from: this.accounts[0],
                value: value
            });

            // Get current gas price
            const gasPrice = await this.web3.eth.getGasPrice();

            // Execute transaction
            const transaction = await this.contract.methods.invest(propertyId, tokens).send({
                from: this.accounts[0],
                value: value,
                gas: Math.floor(gasEstimate * 1.2), // Add 20% buffer
                gasPrice: gasPrice
            });

            return transaction;
        } catch (error) {
            console.error('Failed to invest:', error);
            throw error;
        }
    }

    async withdrawInvestment(propertyId, tokenAmount) {
        try {
            if (!this.accounts[0]) {
                throw new Error('No account available');
            }

            const tokens = this.web3.utils.toWei(tokenAmount.toString(), 'ether');

            // Estimate gas
            const gasEstimate = await this.contract.methods.withdrawInvestment(propertyId, tokens).estimateGas({
                from: this.accounts[0]
            });

            // Get current gas price
            const gasPrice = await this.web3.eth.getGasPrice();

            // Execute transaction
            const transaction = await this.contract.methods.withdrawInvestment(propertyId, tokens).send({
                from: this.accounts[0],
                gas: Math.floor(gasEstimate * 1.2),
                gasPrice: gasPrice
            });

            return transaction;
        } catch (error) {
            console.error('Failed to withdraw investment:', error);
            throw error;
        }
    }

    async distributeRental(propertyId, amount) {
        try {
            if (!this.accounts[0]) {
                throw new Error('No account available');
            }

            const value = this.web3.utils.toWei(amount.toString(), 'ether');

            // Estimate gas
            const gasEstimate = await this.contract.methods.distributeRental(propertyId).estimateGas({
                from: this.accounts[0],
                value: value
            });

            // Get current gas price
            const gasPrice = await this.web3.eth.getGasPrice();

            // Execute transaction
            const transaction = await this.contract.methods.distributeRental(propertyId).send({
                from: this.accounts[0],
                value: value,
                gas: Math.floor(gasEstimate * 1.2),
                gasPrice: gasPrice
            });

            return transaction;
        } catch (error) {
            console.error('Failed to distribute rental:', error);
            throw error;
        }
    }

    async getTransactionStatus(txHash) {
        try {
            const receipt = await this.web3.eth.getTransactionReceipt(txHash);
            const transaction = await this.web3.eth.getTransaction(txHash);

            if (!receipt) {
                return { status: 'pending', message: 'Transaction is pending' };
            }

            if (receipt.status === false) {
                return { status: 'failed', message: 'Transaction failed' };
            }

            return {
                status: 'completed',
                receipt: receipt,
                transaction: transaction,
                message: 'Transaction completed successfully'
            };
        } catch (error) {
            console.error('Failed to get transaction status:', error);
            throw error;
        }
    }

    setupEventListeners() {
        // Account changed
        window.ethereum.on('accountsChanged', async (accounts) => {
            this.accounts = accounts;
            this.updateWalletUI();
            
            if (accounts.length === 0) {
                this.showNotification('Wallet disconnected', 'warning');
            } else {
                this.showNotification('Account changed', 'info');
                await this.loadUserData();
            }
        });

        // Network changed
        window.ethereum.on('chainChanged', (chainId) => {
            this.networkId = parseInt(chainId, 16);
            this.showNotification('Network changed. Please refresh the page.', 'info');
            setTimeout(() => window.location.reload(), 2000);
        });

        // Connect event
        window.ethereum.on('connect', (connectInfo) => {
            console.log('Connected to blockchain:', connectInfo);
        });

        // Disconnect event
        window.ethereum.on('disconnect', (error) => {
            console.log('Disconnected from blockchain:', error);
            this.showNotification('Disconnected from blockchain', 'error');
        });
    }

    updateWalletUI() {
        const connectButton = document.getElementById('connectWallet');
        if (!connectButton) return;

        if (this.accounts.length > 0) {
            const address = this.accounts[0];
            const shortAddress = `${address.substring(0, 6)}...${address.substring(38, 42)}`;
            
            connectButton.innerHTML = `
                <i class="fas fa-wallet me-2"></i>${shortAddress}
            `;
            connectButton.classList.remove('btn-outline-light');
            connectButton.classList.add('btn-light');
            
            // Update wallet info in UI
            this.updateWalletInfo();
        } else {
            connectButton.innerHTML = `
                <i class="fas fa-wallet me-2"></i>Connect Wallet
            `;
            connectButton.classList.remove('btn-light');
            connectButton.classList.add('btn-outline-light');
        }
    }

    async updateWalletInfo() {
        try {
            if (this.accounts.length === 0) return;

            const ethBalance = await this.getBalance();
            const tokenBalance = await this.getTokenBalance();

            // Update wallet info elements
            const ethBalanceElement = document.getElementById('ethBalance');
            const tokenBalanceElement = document.getElementById('tokenBalance');

            if (ethBalanceElement) {
                ethBalanceElement.textContent = `${parseFloat(ethBalance).toFixed(4)} ETH`;
            }

            if (tokenBalanceElement) {
                tokenBalanceElement.textContent = `${parseFloat(tokenBalance).toFixed(2)} RET`;
            }
        } catch (error) {
            console.error('Failed to update wallet info:', error);
        }
    }

    async loadUserData() {
        try {
            if (this.accounts.length === 0) return;

            const investorProperties = await this.getInvestorProperties();
            
            // Update portfolio UI
            this.updatePortfolioUI(investorProperties);
        } catch (error) {
            console.error('Failed to load user data:', error);
        }
    }

    updatePortfolioUI(investorProperties) {
        // Update portfolio elements
        const portfolioCount = document.getElementById('portfolioCount');
        const portfolioValue = document.getElementById('portfolioValue');

        if (portfolioCount) {
            portfolioCount.textContent = investorProperties.propertyIds.length;
        }

        if (portfolioValue) {
            // Calculate portfolio value (simplified)
            const totalTokens = investorProperties.tokenAmounts.reduce((sum, amount) => sum + parseFloat(amount), 0);
            portfolioValue.textContent = `${totalTokens.toFixed(2)} tokens`;
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
        notification.style.zIndex = '9999';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    async waitForTransaction(txHash, timeout = 300000) {
        const startTime = Date.now();
        
        return new Promise((resolve, reject) => {
            const checkTransaction = async () => {
                try {
                    const receipt = await this.web3.eth.getTransactionReceipt(txHash);
                    
                    if (receipt) {
                        if (receipt.status === true) {
                            resolve(receipt);
                        } else {
                            reject(new Error('Transaction failed'));
                        }
                    } else if (Date.now() - startTime > timeout) {
                        reject(new Error('Transaction timeout'));
                    } else {
                        setTimeout(checkTransaction, 2000);
                    }
                } catch (error) {
                    if (Date.now() - startTime > timeout) {
                        reject(new Error('Transaction timeout'));
                    } else {
                        setTimeout(checkTransaction, 2000);
                    }
                }
            };
            
            checkTransaction();
        });
    }

    formatAddress(address) {
        if (!address) return '';
        return `${address.substring(0, 6)}...${address.substring(38, 42)}`;
    }

    formatAmount(amount, decimals = 4) {
        if (!amount) return '0';
        return parseFloat(amount).toFixed(decimals);
    }

    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency
        }).format(amount);
    }
}

// Export for use in main application
window.EthereumIntegration = EthereumIntegration;
