# Real Estate SaaS Platform - Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- PHP 8.2+ with Composer
- MySQL 8.0+
- MetaMask browser extension
- Git

### 📋 Installation Steps

#### 1. Clone and Install Dependencies
```bash
# Clone the repository
git clone <repository-url>
cd Real-Estate

# Install Node.js dependencies
npm install

# Install PHP dependencies
composer install
```

#### 2. Database Setup
```bash
# Create MySQL database
mysql -u root -p
CREATE DATABASE real_estate;
EXIT;

# Import database schema
mysql -u root -p real_estate < database/schema.sql
```

#### 3. Environment Configuration
```bash
# Copy environment file
cp .env.example .env

# Edit configuration
nano .env
```

Required environment variables:
```env
DB_HOST=localhost
DB_DATABASE=real_estate
DB_USERNAME=root
DB_PASSWORD=your_password

PRIVATE_KEY=your_private_key
SEPOLIA_URL=https://sepolia.infura.io/v3/your_infura_key
ETHERSCAN_API_KEY=your_etherscan_api_key

PAYSTACK_SECRET_KEY=sk_test_your_paystack_key
PAYSTACK_PUBLIC_KEY=pk_test_your_paystack_key

ALLNETWORK_API_KEY=your_allnetwork_api_key
JWT_SECRET=your_jwt_secret_key
```

#### 4. Deploy Smart Contracts
```bash
# Start local blockchain (optional)
npx hardhat node

# Deploy contracts
npx hardhat run scripts/deploy.js --network localhost

# Or deploy to testnet
npx hardhat run scripts/deploy.js --network sepolia
```

#### 5. Build Frontend Assets
```bash
# Compile and minify assets
npm run prod
```

#### 6. Start the Application
```bash
# Start PHP development server
npm run start

# Or use PHP built-in server
php -S localhost:8000 -t public
```

## 🌐 Access Points

- **Main Website**: http://localhost:8000
- **Dashboard**: http://localhost:8000/dashboard.html
- **API Endpoints**: http://localhost:8000/api/

## 🔧 Configuration

### Smart Contract Configuration
- Update contract addresses in `frontend/js/contracts.json`
- Verify contracts on Etherscan for mainnet deployment

### Payment Gateway Setup

#### PayStack (Nigeria)
1. Create account at [PayStack](https://paystack.co)
2. Get API keys from dashboard
3. Update `.env` with your keys
4. Configure webhook URL: `https://yourdomain.com/api/payments/paystack/callback`

#### AllNetwork (Cross-chain)
1. Register at [AllNetwork](https://allnetwork.io)
2. Get API credentials
3. Update `.env` with your keys
4. Configure webhooks as needed

#### Ethereum/MetaMask
1. Install MetaMask browser extension
2. Add appropriate network (Sepolia for testing)
3. Import your private key for testing

## 📱 Platform Features

### 🏠 Real Estate Investment
- Property tokenization and fractional ownership
- Smart contract-based investment management
- Real-time property valuation
- Automated dividend distribution

### 💰 Multi-Payment System
- **Ethereum & MetaMask**: Direct ETH and ERC-20 token investments
- **AllNetwork**: Cross-chain payment integration
- **PayStack**: Local Nigerian payment processing
- **Bank Transfer**: Traditional payment methods

### 🔒 Blockchain Security
- Smart contract audits
- Transparent transaction history
- Decentralized governance
- KYC/AML compliance

### 📊 Advanced Analytics
- Real-time market data
- Investment portfolio tracking
- Predictive analytics
- ROI calculations

### 🎨 Modern UI/UX
- Responsive Bootstrap 5 design
- Advanced animations and transitions
- Interactive dashboards
- Mobile-optimized interface

## 🧪 Testing

### Run Test Suite
```bash
# Run PHP tests
composer test

# Run JavaScript tests
npm test
```

### Manual Testing
1. Connect MetaMask wallet
2. Browse properties
3. Make test investment
4. Verify transactions on blockchain
5. Check dashboard for updates

## 🚀 Deployment

### Frontend Deployment
```bash
# Build for production
npm run prod

# Deploy to hosting service
# Upload public/ directory contents
```

### Backend Deployment
```bash
# Deploy to server
# Configure web server (Apache/Nginx)
# Set up SSL certificate
# Configure environment variables
```

### Smart Contract Deployment
```bash
# Deploy to mainnet
npx hardhat run scripts/deploy.js --network mainnet

# Verify on Etherscan
npx hardhat verify --network mainnet <contract-address> <constructor-args>
```

## 🔍 API Documentation

### Authentication
```bash
POST /api/auth/login
POST /api/auth/register
POST /api/auth/verify-wallet
```

### Properties
```bash
GET /api/properties
GET /api/properties/{id}
POST /api/properties
PUT /api/properties/{id}
```

### Investments
```bash
GET /api/investments
POST /api/investments
GET /api/investments/{id}
```

### Payments
```bash
POST /api/payments/initiate
POST /api/payments/verify
GET /api/payments/history
```

## 🛠️ Development

### Adding New Features
1. Update smart contracts if needed
2. Deploy and update contract addresses
3. Modify backend models and controllers
4. Update frontend components
5. Test thoroughly

### Code Style
- Follow PSR-12 for PHP
- Use ES6+ for JavaScript
- Maintain responsive design principles
- Write comprehensive tests

## 🔒 Security Considerations

### Smart Contract Security
- Regular security audits
- Use OpenZeppelin libraries
- Implement access controls
- Test on testnets first

### Backend Security
- Validate all inputs
- Use prepared statements
- Implement rate limiting
- Secure API endpoints

### Frontend Security
- Sanitize user inputs
- Use HTTPS in production
- Implement CSP headers
- Regular dependency updates

## 📞 Support

### Common Issues
1. **MetaMask Connection**: Ensure MetaMask is installed and unlocked
2. **Transaction Failures**: Check gas prices and network connectivity
3. **Payment Errors**: Verify API keys and webhook configurations
4. **Database Issues**: Check MySQL connection and permissions

### Debug Mode
```bash
# Enable debug mode
APP_DEBUG=true

# View logs
tail -f logs/error.log
```

## 📈 Scaling

### Database Optimization
- Implement proper indexing
- Use connection pooling
- Consider read replicas
- Regular maintenance

### Smart Contract Gas Optimization
- Batch operations where possible
- Use efficient data structures
- Optimize function calls
- Consider Layer 2 solutions

### Frontend Performance
- Implement lazy loading
- Use CDNs for assets
- Optimize images
- Enable caching

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit your changes
4. Push to the branch
5. Create Pull Request

---

## 🎉 Congratulations!

You now have a fully functional, advanced decentralized Real-Estate SaaS platform with:

✅ Complete blockchain integration
✅ Multiple payment gateways
✅ Modern responsive UI
✅ Advanced animations
✅ Investor dashboard
✅ Property management
✅ Transaction tracking
✅ Security features
✅ Mobile optimization

Start building your real estate investment empire today! 🚀
