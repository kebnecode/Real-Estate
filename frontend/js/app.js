// Real Estate SaaS Platform - Main JavaScript Application

// Global Variables
let web3;
let currentAccount;
let contracts = {};
let properties = [];
let currentPage = 1;
let isLoading = false;

// Initialize Application
document.addEventListener('DOMContentLoaded', async function() {
    initializeAOS();
    initializeCounters();
    initializeCharts();
    initializeEventListeners();
    await initializeWeb3();
    loadProperties();
    initializeInvestmentCalculator();
});

// Initialize AOS (Animate On Scroll)
function initializeAOS() {
    AOS.init({
        duration: 1000,
        once: true,
        offset: 100
    });
}

// Initialize Counter Animation
function initializeCounters() {
    const counters = document.querySelectorAll('.counter');
    const speed = 200;

    const countUp = (counter) => {
        const target = +counter.getAttribute('data-target');
        const count = +counter.innerText;
        const increment = target / speed;

        if (count < target) {
            counter.innerText = Math.ceil(count + increment);
            setTimeout(() => countUp(counter), 10);
        } else {
            counter.innerText = target.toLocaleString();
        }
    };

    const observerOptions = {
        threshold: 0.5
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                countUp(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    counters.forEach(counter => {
        observer.observe(counter);
    });
}

// Initialize Web3
async function initializeWeb3() {
    if (typeof window.ethereum !== 'undefined') {
        web3 = new Web3(window.ethereum);
        
        try {
            // Request account access
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            const accounts = await web3.eth.getAccounts();
            currentAccount = accounts[0];
            
            // Load contract addresses
            await loadContracts();
            
            // Update UI
            updateWalletUI();
            
            // Listen for account changes
            window.ethereum.on('accountsChanged', handleAccountChange);
            window.ethereum.on('chainChanged', handleChainChange);
            
        } catch (error) {
            console.error('Error connecting to MetaMask:', error);
            showNotification('Failed to connect to MetaMask', 'error');
        }
    } else {
        console.log('MetaMask not detected');
        showNotification('Please install MetaMask to use blockchain features', 'warning');
    }
}

// Load Contract Addresses
async function loadContracts() {
    try {
        const response = await fetch('js/contracts.json');
        contracts = await response.json();
        console.log('Contracts loaded:', contracts);
    } catch (error) {
        console.error('Error loading contracts:', error);
    }
}

// Update Wallet UI
function updateWalletUI() {
    const connectButton = document.getElementById('connectWallet');
    
    if (currentAccount) {
        connectButton.innerHTML = `
            <i class="fas fa-wallet me-2"></i>
            ${currentAccount.substring(0, 6)}...${currentAccount.substring(38, 42)}
        `;
        connectButton.classList.remove('btn-outline-light');
        connectButton.classList.add('btn-light');
    } else {
        connectButton.innerHTML = `
            <i class="fas fa-wallet me-2"></i>Connect Wallet
        `;
        connectButton.classList.remove('btn-light');
        connectButton.classList.add('btn-outline-light');
    }
}

// Handle Account Change
function handleAccountChange(accounts) {
    currentAccount = accounts[0] || null;
    updateWalletUI();
    
    if (currentAccount) {
        showNotification('Wallet account changed', 'info');
        loadUserInvestments();
    } else {
        showNotification('Wallet disconnected', 'warning');
    }
}

// Handle Chain Change
function handleChainChange() {
    showNotification('Network changed. Please refresh the page.', 'info');
    window.location.reload();
}

// Initialize Event Listeners
function initializeEventListeners() {
    // Connect Wallet Button
    document.getElementById('connectWallet').addEventListener('click', connectWallet);
    
    // Investment Calculator
    const investmentAmount = document.getElementById('investmentAmount');
    if (investmentAmount) {
        investmentAmount.addEventListener('input', updateInvestmentCalculator);
    }
    
    // Newsletter Form
    const newsletterForm = document.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', handleNewsletterSubmit);
    }
    
    // Investment Modal Steps
    document.getElementById('nextStep').addEventListener('click', nextInvestmentStep);
    document.getElementById('prevStep').addEventListener('click', prevInvestmentStep);
    document.getElementById('confirmInvestment').addEventListener('click', confirmInvestment);
    
    // Payment Method Change
    const paymentMethod = document.getElementById('paymentMethod');
    if (paymentMethod) {
        paymentMethod.addEventListener('change', showPaymentDetails);
    }
}

// Connect Wallet
async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            const accounts = await web3.eth.getAccounts();
            currentAccount = accounts[0];
            updateWalletUI();
            showNotification('Wallet connected successfully', 'success');
        } catch (error) {
            console.error('Error connecting wallet:', error);
            showNotification('Failed to connect wallet', 'error');
        }
    } else {
        showNotification('Please install MetaMask', 'warning');
        window.open('https://metamask.io/', '_blank');
    }
}

// Load Properties
async function loadProperties(filters = {}) {
    try {
        isLoading = true;
        showLoadingSpinner();
        
        // In a real application, this would be an API call
        // For demo purposes, we'll use mock data
        const mockProperties = [
            {
                id: 1,
                title: "Luxury Apartment - Ikoyi",
                location: "Ikoyi, Lagos",
                type: "residential",
                total_value: 45000000,
                total_tokens: 900,
                tokens_sold: 585,
                min_investment: 50000,
                max_investment: 20000000,
                rental_yield: 7.5,
                expected_appreciation: 15,
                image: "https://images.unsplash.com/photo-1570129477492-45b00aff5c41?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 2,
                title: "Office Complex - Victoria Island",
                location: "Victoria Island, Lagos",
                type: "commercial",
                total_value: 85000000,
                total_tokens: 1700,
                tokens_sold: 1200,
                min_investment: 100000,
                max_investment: 5000000,
                rental_yield: 12.5,
                expected_appreciation: 10,
                image: "https://images.unsplash.com/photo-1497366754035-bf939e69b8b?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 3,
                title: "Beachfront Duplex - Lekki",
                location: "Lekki Phase 1, Lagos",
                type: "residential",
                total_value: 120000000,
                total_tokens: 2400,
                tokens_sold: 1600,
                min_investment: 100000,
                max_investment: 120000000,
                rental_yield: 8.2,
                expected_appreciation: 18,
                image: "https://images.unsplash.com/photo-1512917771079-f1d852d8404?w=400&h=300&fit=crop&crop=center",
                featured: false
            },
            {
                id: 4,
                title: "Terraced House - Maitama",
                location: "Maitama, Abuja",
                type: "residential",
                total_value: 65000000,
                total_tokens: 1300,
                tokens_sold: 850,
                min_investment: 50000,
                max_investment: 65000000,
                rental_yield: 8.5,
                expected_appreciation: 12,
                image: "https://images.unsplash.com/photo-1600585154340-e1e2a322253?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 5,
                title: "Modern Flat - Banana Island",
                location: "Banana Island, Lagos",
                type: "residential",
                total_value: 85000000,
                total_tokens: 1700,
                tokens_sold: 1200,
                min_investment: 50000,
                max_investment: 85000000,
                rental_yield: 6.8,
                expected_appreciation: 15,
                image: "https://images.unsplash.com/photo-1560448904-b15c933c4e3?w=400&h=300&fit=crop&crop=center",
                featured: false
            },
            {
                id: 6,
                title: "Shopping Mall - Ikeja City",
                location: "Ikeja, Lagos",
                type: "commercial",
                total_value: 180000000,
                total_tokens: 3600,
                tokens_sold: 2500,
                min_investment: 500000,
                max_investment: 180000000,
                rental_yield: 10.5,
                expected_appreciation: 8,
                image: "https://images.unsplash.com/photo-1486406216784-2470ad01a83a?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 7,
                title: "Family House - Gwarinpa",
                location: "Gwarinpa, Abuja",
                type: "residential",
                total_value: 75000000,
                total_tokens: 1500,
                tokens_sold: 1000,
                min_investment: 50000,
                max_investment: 75000000,
                rental_yield: 8.5,
                expected_appreciation: 10,
                image: "https://images.unsplash.com/photo-1600566703386-57c898f2240?w=400&h=300&fit=crop&crop=center",
                featured: false
            },
            {
                id: 8,
                title: "Factory - Apapa",
                location: "Apapa, Lagos",
                type: "industrial",
                total_value: 250000000,
                total_tokens: 5000,
                tokens_sold: 2800,
                min_investment: 1000000,
                max_investment: 250000000,
                rental_yield: 15.2,
                expected_appreciation: 8,
                image: "https://images.unsplash.com/photo-1586521922175-7b38f47387d?w=400&h=300&fit=crop&crop=center",
                featured: false
            },
            {
                id: 9,
                title: "Luxury Duplex - Lekki",
                location: "Lekki Phase 1, Lagos",
                type: "residential",
                total_value: 180000000,
                total_tokens: 3600,
                tokens_sold: 2500,
                min_investment: 50000,
                max_investment: 180000000,
                rental_yield: 7.2,
                expected_appreciation: 12,
                image: "https://images.unsplash.com/photo-1600607687919-ce8ab6cf18e6?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 10,
                title: "Office Complex - Port Harcourt",
                location: "Port Harcourt, Rivers",
                type: "commercial",
                total_value: 280000000,
                total_tokens: 5600,
                tokens_sold: 3500,
                min_investment: 100000,
                max_investment: 280000000,
                rental_yield: 11.2,
                expected_appreciation: 9,
                image: "https://images.unsplash.com/photo-1497366210345-8e5251b6c5d6?w=400&h=300&fit=crop&crop=center",
                featured: false
            },
            {
                id: 11,
                title: "Beach House - Elegushi",
                location: "Elegushi Beach, Lagos",
                type: "residential",
                total_value: 450000000,
                total_tokens: 9000,
                tokens_sold: 5500,
                min_investment: 50000,
                max_investment: 450000000,
                rental_yield: 5.8,
                expected_appreciation: 25,
                image: "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?w=400&h=300&fit=crop&crop=center",
                featured: true
            },
            {
                id: 12,
                title: "Farmland - Ibadan",
                location: "Ibadan, Oyo State",
                type: "land",
                total_value: 120000000,
                total_tokens: 2400,
                tokens_sold: 800,
                min_investment: 100000,
                max_investment: 120000000,
                rental_yield: 6.5,
                expected_appreciation: 18,
                image: "https://images.unsplash.com/photo-1625606456238-6b5d839f9ab?w=400&h=300&fit=crop&crop=center",
                featured: false
            }
        ];
        
        properties = mockProperties;
        displayProperties(properties);
        
    } catch (error) {
        console.error('Error loading properties:', error);
        showNotification('Failed to load properties', 'error');
    } finally {
        isLoading = false;
        hideLoadingSpinner();
    }
}

// Display Properties
function displayProperties(propertiesToDisplay) {
    const propertyGrid = document.getElementById('propertyGrid');
    
    if (!propertyGrid) return;
    
    propertyGrid.innerHTML = '';
    
    propertiesToDisplay.forEach((property, index) => {
        const progress = (property.tokens_sold / property.total_tokens) * 100;
        const propertyCard = `
            <div class="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay="${index * 100}">
                <div class="property-card">
                    <div class="property-image">
                        <img src="${property.image}" alt="${property.title}">
                        ${property.featured ? '<span class="property-badge">Featured</span>' : ''}
                    </div>
                    <div class="property-content">
                        <h5 class="property-title">${property.title}</h5>
                        <p class="property-location">
                            <i class="fas fa-map-marker-alt me-2"></i>${property.location}
                        </p>
                        
                        <div class="property-stats">
                            <div class="stat">
                                <div class="stat-value">${property.rental_yield}%</div>
                                <div class="stat-label">Rental Yield</div>
                            </div>
                            <div class="stat">
                                <div class="stat-value">${property.expected_appreciation}%</div>
                                <div class="stat-label">Appreciation</div>
                            </div>
                            <div class="stat">
                                <div class="stat-value">$${property.min_investment}</div>
                                <div class="stat-label">Min Investment</div>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <div class="d-flex justify-content-between mb-1">
                                <small>Funded</small>
                                <small>${progress.toFixed(1)}%</small>
                            </div>
                            <div class="progress">
                                <div class="progress-bar" style="width: ${progress}%"></div>
                            </div>
                        </div>
                        
                        <div class="property-footer">
                            <button class="btn btn-primary w-100" onclick="showInvestmentModal(${property.id})">
                                <i class="fas fa-chart-line me-2"></i>Invest Now
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        propertyGrid.innerHTML += propertyCard;
    });
}

// Filter Properties
function filterProperties() {
    const propertyType = document.getElementById('propertyType').value;
    const priceRange = document.getElementById('priceRange').value;
    const searchLocation = document.getElementById('searchLocation').value.toLowerCase();
    
    let filteredProperties = properties;
    
    if (propertyType) {
        filteredProperties = filteredProperties.filter(p => p.type === propertyType);
    }
    
    if (priceRange) {
        const [min, max] = priceRange.split('-').map(v => parseInt(v));
        filteredProperties = filteredProperties.filter(p => {
            if (max === undefined) {
                return p.total_value >= min;
            }
            return p.total_value >= min && p.total_value <= max;
        });
    }
    
    if (searchLocation) {
        filteredProperties = filteredProperties.filter(p => 
            p.location.toLowerCase().includes(searchLocation)
        );
    }
    
    displayProperties(filteredProperties);
}

// Load More Properties
function loadMoreProperties() {
    currentPage++;
    // In a real app, this would load the next page from the API
    showNotification('Loading more properties...', 'info');
}

// Initialize Investment Calculator
function initializeInvestmentCalculator() {
    updateInvestmentCalculator();
}

// Update Investment Calculator
function updateInvestmentCalculator() {
    const amount = document.getElementById('investmentAmount').value;
    const amountDisplay = document.getElementById('amountDisplay');
    const returnDisplay = document.getElementById('returnDisplay');
    
    if (amountDisplay) {
        amountDisplay.textContent = `$${parseInt(amount).toLocaleString()}`;
    }
    
    if (returnDisplay) {
        const minReturn = amount * 0.15; // 15% minimum
        const maxReturn = amount * 0.25; // 25% maximum
        returnDisplay.textContent = `$${parseInt(minReturn).toLocaleString()} - $${parseInt(maxReturn).toLocaleString()}`;
    }
}

// Show Investment Modal
function showInvestmentModal(propertyId = null) {
    const modal = new bootstrap.Modal(document.getElementById('investmentModal'));
    
    if (propertyId) {
        // Load specific property for investment
        const property = properties.find(p => p.id === propertyId);
        if (property) {
            loadPropertySelection(property);
        }
    } else {
        // Load all properties for selection
        loadPropertySelection();
    }
    
    // Reset to first step
    showInvestmentStep(1);
    modal.show();
}

// Load Property Selection
function loadPropertySelection(selectedProperty = null) {
    const propertySelection = document.getElementById('propertySelection');
    
    if (selectedProperty) {
        propertySelection.innerHTML = `
            <div class="selected-property">
                <h6>${selectedProperty.title}</h6>
                <p class="text-muted">${selectedProperty.location}</p>
                <div class="row">
                    <div class="col-4">
                        <small>Rental Yield</small>
                        <div class="fw-bold">${selectedProperty.rental_yield}%</div>
                    </div>
                    <div class="col-4">
                        <small>Min Investment</small>
                        <div class="fw-bold">$${selectedProperty.min_investment}</div>
                    </div>
                    <div class="col-4">
                        <small>Available</small>
                        <div class="fw-bold">${selectedProperty.total_tokens - selectedProperty.tokens_sold} tokens</div>
                    </div>
                </div>
            </div>
        `;
    } else {
        const propertyOptions = properties.map(property => `
            <div class="form-check">
                <input class="form-check-input" type="radio" name="selectedProperty" value="${property.id}" id="property${property.id}">
                <label class="form-check-label" for="property${property.id}">
                    <strong>${property.title}</strong> - ${property.location}
                    <br><small class="text-muted">Min: $${property.min_investment} | Yield: ${property.rental_yield}%</small>
                </label>
            </div>
        `).join('');
        
        propertySelection.innerHTML = propertyOptions;
    }
}

// Investment Modal Steps
function showInvestmentStep(stepNumber) {
    // Hide all steps
    document.querySelectorAll('.step').forEach(step => {
        step.classList.remove('active');
    });
    
    // Show current step
    document.getElementById(`step${stepNumber}`).classList.add('active');
    
    // Update buttons
    const prevBtn = document.getElementById('prevStep');
    const nextBtn = document.getElementById('nextStep');
    const confirmBtn = document.getElementById('confirmInvestment');
    
    prevBtn.style.display = stepNumber === 1 ? 'none' : 'block';
    nextBtn.style.display = stepNumber === 3 ? 'none' : 'block';
    confirmBtn.style.display = stepNumber === 3 ? 'block' : 'none';
}

function nextInvestmentStep() {
    const currentStep = document.querySelector('.step.active');
    const stepNumber = parseInt(currentStep.id.replace('step', ''));
    
    if (stepNumber < 3) {
        if (validateStep(stepNumber)) {
            if (stepNumber === 2) {
                generateInvestmentSummary();
            }
            showInvestmentStep(stepNumber + 1);
        }
    }
}

function prevInvestmentStep() {
    const currentStep = document.querySelector('.step.active');
    const stepNumber = parseInt(currentStep.id.replace('step', ''));
    
    if (stepNumber > 1) {
        showInvestmentStep(stepNumber - 1);
    }
}

function validateStep(stepNumber) {
    if (stepNumber === 1) {
        const selectedProperty = document.querySelector('input[name="selectedProperty"]:checked');
        if (!selectedProperty) {
            showNotification('Please select a property', 'warning');
            return false;
        }
    } else if (stepNumber === 2) {
        const amount = document.getElementById('investAmount').value;
        const paymentMethod = document.getElementById('paymentMethod').value;
        
        if (!amount || amount < 100) {
            showNotification('Please enter a valid investment amount (minimum $100)', 'warning');
            return false;
        }
        
        if (!paymentMethod) {
            showNotification('Please select a payment method', 'warning');
            return false;
        }
    }
    
    return true;
}

// Show Payment Details
function showPaymentDetails() {
    const paymentMethod = document.getElementById('paymentMethod').value;
    const paymentDetails = document.getElementById('paymentDetails');
    
    let detailsHTML = '';
    
    switch (paymentMethod) {
        case 'ethereum':
            detailsHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You will be prompted to send ETH from your connected wallet.
                </div>
            `;
            break;
        case 'erc20':
            detailsHTML = `
                <div class="mb-3">
                    <label class="form-label">Token Contract Address</label>
                    <input type="text" class="form-control" placeholder="0x..." id="tokenAddress">
                </div>
            `;
            break;
        case 'allnetwork':
            detailsHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You will be redirected to AllNetwork payment gateway.
                </div>
            `;
            break;
        case 'paystack':
            detailsHTML = `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You will be redirected to PayStack secure payment page.
                </div>
            `;
            break;
        case 'bank_transfer':
            detailsHTML = `
                <div class="alert alert-info">
                    <h6>Bank Transfer Details:</h6>
                    <p><strong>Bank:</strong> Example Bank</p>
                    <p><strong>Account Name:</strong> Real Estate Platform</p>
                    <p><strong>Account Number:</strong> 1234567890</p>
                    <p><strong>Reference:</strong> RET-${Date.now()}</p>
                </div>
            `;
            break;
    }
    
    paymentDetails.innerHTML = detailsHTML;
}

// Generate Investment Summary
function generateInvestmentSummary() {
    const selectedProperty = document.querySelector('input[name="selectedProperty"]:checked');
    const amount = document.getElementById('investAmount').value;
    const paymentMethod = document.getElementById('paymentMethod').value;
    
    const property = properties.find(p => p.id === parseInt(selectedProperty.value));
    const expectedTokens = (amount / property.total_value) * property.total_tokens;
    const expectedReturn = amount * (property.rental_yield / 100);
    
    const summaryHTML = `
        <div class="investment-summary">
            <h6>Property Details</h6>
            <p><strong>${property.title}</strong></p>
            <p class="text-muted">${property.location}</p>
            
            <hr>
            
            <h6>Investment Details</h6>
            <div class="row mb-3">
                <div class="col-6">
                    <small>Investment Amount:</small>
                    <div class="fw-bold">$${parseInt(amount).toLocaleString()}</div>
                </div>
                <div class="col-6">
                    <small>Expected Tokens:</small>
                    <div class="fw-bold">${expectedTokens.toFixed(2)}</div>
                </div>
            </div>
            
            <div class="row mb-3">
                <div class="col-6">
                    <small>Annual Return:</small>
                    <div class="fw-bold text-success">$${expectedReturn.toFixed(2)}</div>
                </div>
                <div class="col-6">
                    <small>Payment Method:</small>
                    <div class="fw-bold">${paymentMethod.toUpperCase()}</div>
                </div>
            </div>
            
            <div class="alert alert-warning">
                <i class="fas fa-exclamation-triangle me-2"></i>
                Please review all details carefully before confirming your investment.
            </div>
        </div>
    `;
    
    document.getElementById('investmentSummary').innerHTML = summaryHTML;
}

// Confirm Investment
async function confirmInvestment() {
    try {
        showLoadingSpinner();
        
        // In a real application, this would process the investment
        // For demo purposes, we'll simulate the process
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        hideLoadingSpinner();
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('investmentModal'));
        modal.hide();
        
        // Show success message
        showNotification('Investment initiated successfully! Check your email for confirmation.', 'success');
        
    } catch (error) {
        console.error('Error confirming investment:', error);
        hideLoadingSpinner();
        showNotification('Failed to process investment. Please try again.', 'error');
    }
}

// Initialize Charts
function initializeCharts() {
    const portfolioChart = document.getElementById('portfolioChart');
    if (portfolioChart) {
        const ctx = portfolioChart.getContext('2d');
        
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Portfolio Value',
                    data: [20000, 21000, 22500, 23000, 24500, 28500],
                    borderColor: 'rgb(13, 110, 253)',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    tension: 0.4,
                    fill: true
                }, {
                    label: 'Total Invested',
                    data: [20000, 20000, 22000, 22000, 25000, 25000],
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
}

// Utility Functions
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
    notification.style.zIndex = '9999';
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

function showLoadingSpinner() {
    const spinner = document.createElement('div');
    spinner.id = 'loadingSpinner';
    spinner.className = 'position-fixed top-50 start-50 translate-middle';
    spinner.style.zIndex = '9999';
    spinner.innerHTML = `
        <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
    `;
    
    document.body.appendChild(spinner);
}

function hideLoadingSpinner() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.remove();
    }
}

function handleNewsletterSubmit(e) {
    e.preventDefault();
    const email = e.target.querySelector('input[type="email"]').value;
    
    if (email) {
        showNotification('Successfully subscribed to newsletter!', 'success');
        e.target.reset();
    } else {
        showNotification('Please enter a valid email address', 'warning');
    }
}

// Export functions for external use
window.RealEstateApp = {
    connectWallet,
    showInvestmentModal,
    filterProperties,
    loadMoreProperties,
    scrollToSection
};
