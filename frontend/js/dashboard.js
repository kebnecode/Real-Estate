// Dashboard JavaScript

class Dashboard {
    constructor() {
        this.currentSection = 'overview';
        this.ethereumIntegration = null;
        this.paystackIntegration = null;
        this.allnetworkIntegration = null;
        this.userData = null;
        this.portfolioData = null;
    }

    async initialize() {
        try {
            // Initialize AOS
            AOS.init({
                duration: 1000,
                once: true,
                offset: 100
            });

            // Initialize payment integrations
            await this.initializeIntegrations();

            // Load user data
            await this.loadUserData();

            // Setup event listeners
            this.setupEventListeners();

            // Load dashboard data
            await this.loadDashboardData();

            console.log('Dashboard initialized successfully');
        } catch (error) {
            console.error('Failed to initialize dashboard:', error);
            this.showNotification('Failed to initialize dashboard', 'error');
        }
    }

    async initializeIntegrations() {
        try {
            // Initialize Ethereum integration
            if (window.EthereumIntegration) {
                this.ethereumIntegration = new window.EthereumIntegration();
                if (this.ethereumIntegration.isInitialized) {
                    await this.ethereumIntegration.updateWalletInfo();
                }
            }

            // Initialize PayStack integration
            if (window.PayStackIntegration) {
                this.paystackIntegration = new window.PayStackIntegration();
                await this.paystackIntegration.initialize();
            }

            // Initialize AllNetwork integration
            if (window.AllNetworkIntegration) {
                this.allnetworkIntegration = new window.AllNetworkIntegration();
                await this.allnetworkIntegration.initialize();
            }
        } catch (error) {
            console.error('Failed to initialize integrations:', error);
        }
    }

    async loadUserData() {
        try {
            // In a real application, this would load from backend API
            // For demo purposes, we'll use mock data
            this.userData = {
                id: 1,
                firstName: 'John',
                lastName: 'Doe',
                email: 'john.doe@example.com',
                phone: '+1234567890',
                walletAddress: '0x1234567890abcdef1234567890abcdef12345678',
                kycStatus: 'verified',
                memberSince: '2024-01-01'
            };

            // Update profile form
            this.updateProfileForm();
        } catch (error) {
            console.error('Failed to load user data:', error);
        }
    }

    async loadDashboardData() {
        try {
            // Load portfolio data
            await this.loadPortfolioData();

            // Load investments
            await this.loadInvestments();

            // Load transactions
            await this.loadTransactions();

            // Load dividends
            await this.loadDividends();

            // Update UI
            this.updateDashboardUI();
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    }

    async loadPortfolioData() {
        try {
            // Mock portfolio data
            this.portfolioData = {
                totalInvested: 25000,
                currentValue: 28500,
                monthlyReturns: 450,
                propertyCount: 12,
                performance: [
                    { month: 'Jan', invested: 20000, value: 21000 },
                    { month: 'Feb', invested: 21000, value: 22500 },
                    { month: 'Mar', invested: 22500, value: 23000 },
                    { month: 'Apr', invested: 23000, value: 24500 },
                    { month: 'May', invested: 24500, value: 25000 },
                    { month: 'Jun', invested: 25000, value: 28500 }
                ],
                distribution: [
                    { name: 'Residential', value: 15000, color: '#667eea' },
                    { name: 'Commercial', value: 8000, color: '#764ba2' },
                    { name: 'Industrial', value: 5500, color: '#f093fb' }
                ]
            };
        } catch (error) {
            console.error('Failed to load portfolio data:', error);
        }
    }

    async loadInvestments() {
        try {
            // Mock investment data
            this.investments = [
                {
                    id: 1,
                    propertyTitle: 'Luxury Downtown Apartment',
                    propertyLocation: 'Manhattan, New York',
                    investment: 5000,
                    tokens: 50,
                    currentValue: 5750,
                    returns: 12.5,
                    status: 'active',
                    purchaseDate: '2024-01-15'
                },
                {
                    id: 2,
                    propertyTitle: 'Commercial Office Space',
                    propertyLocation: 'San Francisco, CA',
                    investment: 10000,
                    tokens: 100,
                    currentValue: 11200,
                    returns: 10.2,
                    status: 'active',
                    purchaseDate: '2024-02-01'
                },
                {
                    id: 3,
                    propertyTitle: 'Beachfront Villa',
                    propertyLocation: 'Miami, Florida',
                    investment: 2500,
                    tokens: 25,
                    currentValue: 2650,
                    returns: 7.8,
                    status: 'active',
                    purchaseDate: '2024-03-10'
                }
            ];
        } catch (error) {
            console.error('Failed to load investments:', error);
        }
    }

    async loadTransactions() {
        try {
            // Mock transaction data
            this.transactions = [
                {
                    id: 1,
                    date: '2024-06-15 14:30:00',
                    type: 'investment',
                    amount: 5000,
                    method: 'ethereum',
                    status: 'completed',
                    reference: 'RET_ETH_1718466600000_abc123'
                },
                {
                    id: 2,
                    date: '2024-06-10 10:15:00',
                    type: 'dividend',
                    amount: 150,
                    method: 'ethereum',
                    status: 'completed',
                    reference: 'RET_DIV_1718016900000_def456'
                },
                {
                    id: 3,
                    date: '2024-06-05 16:45:00',
                    type: 'investment',
                    amount: 2500,
                    method: 'paystack',
                    status: 'completed',
                    reference: 'RET_PS_1717614300000_ghi789'
                }
            ];
        } catch (error) {
            console.error('Failed to load transactions:', error);
        }
    }

    async loadDividends() {
        try {
            // Mock dividend data
            this.dividends = [
                {
                    id: 1,
                    date: '2024-06-10',
                    propertyTitle: 'Luxury Downtown Apartment',
                    amount: 150,
                    tokenAmount: 50,
                    status: 'distributed'
                },
                {
                    id: 2,
                    date: '2024-06-01',
                    propertyTitle: 'Commercial Office Space',
                    amount: 200,
                    tokenAmount: 100,
                    status: 'distributed'
                },
                {
                    id: 3,
                    date: '2024-05-25',
                    propertyTitle: 'Beachfront Villa',
                    amount: 75,
                    tokenAmount: 25,
                    status: 'distributed'
                }
            ];
        } catch (error) {
            console.error('Failed to load dividends:', error);
        }
    }

    updateDashboardUI() {
        if (!this.portfolioData) return;

        // Update stat cards
        document.getElementById('totalInvested').textContent = this.formatCurrency(this.portfolioData.totalInvested);
        document.getElementById('currentValue').textContent = this.formatCurrency(this.portfolioData.currentValue);
        document.getElementById('monthlyReturns').textContent = this.formatCurrency(this.portfolioData.monthlyReturns);
        document.getElementById('propertyCount').textContent = this.portfolioData.propertyCount;

        // Initialize charts
        this.initializeCharts();

        // Load recent activity
        this.loadRecentActivity();
    }

    initializeCharts() {
        // Portfolio Performance Chart
        const performanceCtx = document.getElementById('portfolioChart');
        if (performanceCtx) {
            new Chart(performanceCtx.getContext('2d'), {
                type: 'line',
                data: {
                    labels: this.portfolioData.performance.map(p => p.month),
                    datasets: [{
                        label: 'Portfolio Value',
                        data: this.portfolioData.performance.map(p => p.value),
                        borderColor: 'rgb(13, 110, 253)',
                        backgroundColor: 'rgba(13, 110, 253, 0.1)',
                        tension: 0.4,
                        fill: true
                    }, {
                        label: 'Total Invested',
                        data: this.portfolioData.performance.map(p => p.invested),
                        borderColor: 'rgb(108, 117, 125)',
                        backgroundColor: 'rgba(108, 117, 125, 0.1)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: false,
                            ticks: {
                                callback: function(value) {
                                    return '$' + value.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
        }

        // Portfolio Distribution Chart
        const distributionCtx = document.getElementById('distributionChart');
        if (distributionCtx) {
            new Chart(distributionCtx.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: this.portfolioData.distribution.map(d => d.name),
                    datasets: [{
                        data: this.portfolioData.distribution.map(d => d.value),
                        backgroundColor: this.portfolioData.distribution.map(d => d.color),
                        borderWidth: 2,
                        borderColor: '#fff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'bottom'
                        }
                    }
                }
            });
        }
    }

    loadRecentActivity() {
        const activityFeed = document.getElementById('recentActivity');
        if (!activityFeed || !this.transactions) return;

        const recentTransactions = this.transactions.slice(0, 5);
        
        activityFeed.innerHTML = recentTransactions.map(transaction => `
            <div class="activity-item">
                <div class="activity-icon ${this.getActivityIconClass(transaction.type)}">
                    <i class="fas ${this.getActivityIcon(transaction.type)}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${this.getActivityTitle(transaction)}</div>
                    <div class="activity-meta">
                        <span class="text-muted">${this.formatDate(transaction.date)}</span>
                        <span class="badge ${this.getStatusBadgeClass(transaction.status)}">${transaction.status}</span>
                    </div>
                </div>
                <div class="activity-amount">
                    <div class="${transaction.type === 'investment' ? 'text-danger' : 'text-success'}">
                        ${transaction.type === 'investment' ? '-' : '+'}${this.formatCurrency(transaction.amount)}
                    </div>
                </div>
            </div>
        `).join('');
    }

    getActivityIcon(type) {
        const icons = {
            investment: 'fa-chart-line',
            dividend: 'fa-dollar-sign',
            withdrawal: 'fa-arrow-up',
            refund: 'fa-undo'
        };
        return icons[type] || 'fa-exchange-alt';
    }

    getActivityIconClass(type) {
        const classes = {
            investment: 'bg-primary',
            dividend: 'bg-success',
            withdrawal: 'bg-warning',
            refund: 'bg-danger'
        };
        return classes[type] || 'bg-secondary';
    }

    getActivityTitle(transaction) {
        const titles = {
            investment: `Investment in ${transaction.method.toUpperCase()}`,
            dividend: 'Dividend Received',
            withdrawal: 'Withdrawal',
            refund: 'Refund Processed'
        };
        return titles[transaction.type] || 'Transaction';
    }

    getStatusBadgeClass(status) {
        const classes = {
            completed: 'bg-success',
            pending: 'bg-warning',
            failed: 'bg-danger'
        };
        return classes[status] || 'bg-secondary';
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.sidebar .nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('href').substring(1);
                this.showSection(section);
            });
        });

        // Performance period selector
        const performancePeriod = document.getElementById('performancePeriod');
        if (performancePeriod) {
            performancePeriod.addEventListener('change', () => {
                this.updatePerformanceChart();
            });
        }

        // Profile form
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveProfile();
            });
        }

        // Connect wallet button
        const connectWalletBtn = document.getElementById('connectWallet');
        if (connectWalletBtn) {
            connectWalletBtn.addEventListener('click', () => {
                this.connectWallet();
            });
        }
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.dashboard-section').forEach(section => {
            section.style.display = 'none';
        });

        // Show selected section
        const selectedSection = document.getElementById(sectionName);
        if (selectedSection) {
            selectedSection.style.display = 'block';
        }

        // Update navigation
        document.querySelectorAll('.sidebar .nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`.sidebar .nav-link[href="#${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        this.currentSection = sectionName;

        // Load section-specific data
        this.loadSectionData(sectionName);
    }

    loadSectionData(sectionName) {
        switch (sectionName) {
            case 'investments':
                this.loadInvestmentsTable();
                break;
            case 'properties':
                this.loadMyProperties();
                break;
            case 'transactions':
                this.loadTransactionsTable();
                break;
            case 'dividends':
                this.loadDividendsTable();
                break;
        }
    }

    loadInvestmentsTable() {
        const investmentsTable = document.getElementById('investmentsTable');
        if (!investmentsTable || !this.investments) return;

        investmentsTable.innerHTML = this.investments.map(investment => `
            <tr>
                <td>
                    <div>
                        <strong>${investment.propertyTitle}</strong>
                        <br><small class="text-muted">${investment.propertyLocation}</small>
                    </div>
                </td>
                <td>${this.formatCurrency(investment.investment)}</td>
                <td>${investment.tokens}</td>
                <td>${this.formatCurrency(investment.currentValue)}</td>
                <td>
                    <span class="text-success fw-bold">+${investment.returns}%</span>
                </td>
                <td>
                    <span class="badge bg-success">${investment.status}</span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="dashboard.viewInvestment(${investment.id})">
                        View
                    </button>
                </td>
            </tr>
        `).join('');
    }

    loadMyProperties() {
        const myProperties = document.getElementById('myProperties');
        if (!myProperties) return;

        // Mock user properties
        const userProperties = [
            {
                id: 1,
                title: 'Downtown Studio Apartment',
                location: 'New York, NY',
                value: 250000,
                tokens: 500,
                sold: 300,
                image: 'https://images.unsplash.com/photo-1570129477492-45b00aff5c41?w=400&h=300&fit=crop&crop=entropy&cs=tinysrgb'
            }
        ];

        myProperties.innerHTML = userProperties.map(property => `
            <div class="col-lg-4 col-md-6">
                <div class="property-card">
                    <div class="property-image">
                        <img src="${property.image}" alt="${property.title}">
                    </div>
                    <div class="property-content">
                        <h5 class="property-title">${property.title}</h5>
                        <p class="property-location">
                            <i class="fas fa-map-marker-alt me-2"></i>${property.location}
                        </p>
                        <div class="property-stats">
                            <div class="stat">
                                <div class="stat-value">${property.sold}</div>
                                <div class="stat-label">Tokens Sold</div>
                            </div>
                            <div class="stat">
                                <div class="stat-value">${property.tokens}</div>
                                <div class="stat-label">Total Tokens</div>
                            </div>
                        </div>
                        <div class="property-footer">
                            <button class="btn btn-primary btn-sm" onclick="dashboard.manageProperty(${property.id})">
                                Manage Property
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    loadTransactionsTable() {
        const transactionsTable = document.getElementById('transactionsTable');
        if (!transactionsTable || !this.transactions) return;

        transactionsTable.innerHTML = this.transactions.map(transaction => `
            <tr>
                <td>${this.formatDate(transaction.date)}</td>
                <td>
                    <span class="badge bg-info">${transaction.type}</span>
                </td>
                <td>${this.formatCurrency(transaction.amount)}</td>
                <td>${transaction.method.toUpperCase()}</td>
                <td>
                    <span class="badge ${this.getStatusBadgeClass(transaction.status)}">${transaction.status}</span>
                </td>
                <td><code>${transaction.reference}</code></td>
            </tr>
        `).join('');
    }

    loadDividendsTable() {
        const dividendsTable = document.getElementById('dividendsTable');
        const totalDividends = document.getElementById('totalDividends');
        
        if (!dividendsTable || !this.dividends) return;

        const total = this.dividends.reduce((sum, dividend) => sum + dividend.amount, 0);
        
        if (totalDividends) {
            totalDividends.textContent = this.formatCurrency(total);
        }

        dividendsTable.innerHTML = this.dividends.map(dividend => `
            <tr>
                <td>${this.formatDate(dividend.date)}</td>
                <td>${dividend.propertyTitle}</td>
                <td class="text-success fw-bold">${this.formatCurrency(dividend.amount)}</td>
                <td>${dividend.tokenAmount}</td>
                <td>
                    <span class="badge bg-success">${dividend.status}</span>
                </td>
            </tr>
        `).join('');
    }

    updateProfileForm() {
        if (!this.userData) return;

        const firstName = document.getElementById('firstName');
        const lastName = document.getElementById('lastName');
        const email = document.getElementById('email');
        const phone = document.getElementById('phone');

        if (firstName) firstName.value = this.userData.firstName;
        if (lastName) lastName.value = this.userData.lastName;
        if (email) email.value = this.userData.email;
        if (phone) phone.value = this.userData.phone;
    }

    async saveProfile() {
        try {
            this.showNotification('Saving profile...', 'info');
            
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            this.showNotification('Profile saved successfully', 'success');
        } catch (error) {
            console.error('Failed to save profile:', error);
            this.showNotification('Failed to save profile', 'error');
        }
    }

    async connectWallet() {
        try {
            if (this.ethereumIntegration) {
                await this.ethereumIntegration.connectWallet();
                await this.ethereumIntegration.updateWalletInfo();
            }
        } catch (error) {
            console.error('Failed to connect wallet:', error);
            this.showNotification('Failed to connect wallet', 'error');
        }
    }

    async refreshDashboard() {
        try {
            this.showNotification('Refreshing dashboard...', 'info');
            await this.loadDashboardData();
            this.showNotification('Dashboard refreshed', 'success');
        } catch (error) {
            console.error('Failed to refresh dashboard:', error);
            this.showNotification('Failed to refresh dashboard', 'error');
        }
    }

    updatePerformanceChart() {
        // In a real application, this would update chart based on selected period
        console.log('Updating performance chart for period:', document.getElementById('performancePeriod').value);
    }

    viewInvestment(investmentId) {
        // Navigate to investment details
        console.log('Viewing investment:', investmentId);
    }

    manageProperty(propertyId) {
        // Navigate to property management
        console.log('Managing property:', propertyId);
    }

    exportTransactions() {
        // Export transactions to CSV
        console.log('Exporting transactions...');
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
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
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    window.dashboard = new Dashboard();
    await window.dashboard.initialize();
});
