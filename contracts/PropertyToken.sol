// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract PropertyToken is ERC20, ERC20Burnable, ERC20Pausable, Ownable, ReentrancyGuard {
    using SafeMath for uint256;

    struct Property {
        uint256 id;
        string name;
        string location;
        uint256 totalValue;
        uint256 totalTokens;
        uint256 tokensSold;
        uint256 minInvestment;
        uint256 maxInvestment;
        uint256 rentalYield;
        bool isActive;
        address creator;
        uint256 createdAt;
        string propertyDocumentHash;
    }

    struct Investment {
        uint256 propertyId;
        address investor;
        uint256 tokenAmount;
        uint256 ethAmount;
        uint256 timestamp;
        bool isWithdrawn;
    }

    mapping(uint256 => Property) public properties;
    mapping(address => Investment[]) public investments;
    mapping(uint256 => mapping(address => uint256)) public propertyBalances;
    mapping(uint256 => address[]) public propertyInvestors;
    
    uint256 public propertyCounter;
    uint256 public platformFee = 250; // 2.5% in basis points
    address public feeWallet;
    
    event PropertyCreated(
        uint256 indexed propertyId,
        string name,
        uint256 totalValue,
        uint256 totalTokens,
        address indexed creator
    );
    
    event InvestmentMade(
        uint256 indexed propertyId,
        address indexed investor,
        uint256 tokenAmount,
        uint256 ethAmount
    );
    
    event TokensBurned(
        uint256 indexed propertyId,
        address indexed investor,
        uint256 tokenAmount
    );
    
    event RentalDistributed(
        uint256 indexed propertyId,
        uint256 totalAmount,
        uint256 timestamp
    );

    modifier onlyValidProperty(uint256 _propertyId) {
        require(_propertyId < propertyCounter, "Invalid property ID");
        require(properties[_propertyId].isActive, "Property is not active");
        _;
    }

    modifier onlyPropertyCreator(uint256 _propertyId) {
        require(msg.sender == properties[_propertyId].creator, "Not property creator");
        _;
    }

    modifier validInvestment(uint256 _propertyId, uint256 _tokenAmount) {
        require(_tokenAmount > 0, "Invalid investment amount");
        require(_tokenAmount <= properties[_propertyId].totalTokens - properties[_propertyId].tokensSold, 
                "Insufficient tokens available");
        require(_tokenAmount >= properties[_propertyId].minInvestment, 
                "Below minimum investment");
        require(_tokenAmount <= properties[_propertyId].maxInvestment, 
                "Above maximum investment");
        _;
    }

    constructor(string memory _name, string memory _symbol, address _feeWallet) 
        ERC20(_name, _symbol) {
        feeWallet = _feeWallet;
        propertyCounter = 0;
    }

    function createProperty(
        string memory _name,
        string memory _location,
        uint256 _totalValue,
        uint256 _totalTokens,
        uint256 _minInvestment,
        uint256 _maxInvestment,
        uint256 _rentalYield,
        string memory _propertyDocumentHash
    ) external onlyOwner returns (uint256) {
        require(_totalValue > 0, "Invalid total value");
        require(_totalTokens > 0, "Invalid total tokens");
        require(_minInvestment > 0, "Invalid minimum investment");
        require(_maxInvestment >= _minInvestment, "Invalid maximum investment");
        require(_rentalYield <= 10000, "Invalid rental yield"); // Max 100%

        uint256 propertyId = propertyCounter;
        
        properties[propertyId] = Property({
            id: propertyId,
            name: _name,
            location: _location,
            totalValue: _totalValue,
            totalTokens: _totalTokens,
            tokensSold: 0,
            minInvestment: _minInvestment,
            maxInvestment: _maxInvestment,
            rentalYield: _rentalYield,
            isActive: true,
            creator: msg.sender,
            createdAt: block.timestamp,
            propertyDocumentHash: _propertyDocumentHash
        });

        propertyCounter++;
        
        emit PropertyCreated(propertyId, _name, _totalValue, _totalTokens, msg.sender);
        return propertyId;
    }

    function invest(uint256 _propertyId, uint256 _tokenAmount) 
        external 
        payable 
        nonReentrant 
        onlyValidProperty(_propertyId)
        validInvestment(_propertyId, _tokenAmount)
    {
        Property storage property = properties[_propertyId];
        uint256 ethRequired = (_tokenAmount * property.totalValue) / property.totalTokens;
        
        require(msg.value >= ethRequired, "Insufficient ETH sent");
        
        uint256 fee = (ethRequired * platformFee) / 10000;
        uint256 investmentAmount = ethRequired - fee;
        
        // Transfer fee to fee wallet
        if (fee > 0) {
            payable(feeWallet).transfer(fee);
        }
        
        // Mint property tokens to investor
        _mint(msg.sender, _tokenAmount);
        
        // Update property state
        property.tokensSold += _tokenAmount;
        propertyBalances[_propertyId][msg.sender] += _tokenAmount;
        
        // Add to investors list if new investor
        if (propertyBalances[_propertyId][msg.sender] == _tokenAmount) {
            propertyInvestors[_propertyId].push(msg.sender);
        }
        
        // Record investment
        investments[msg.sender].push(Investment({
            propertyId: _propertyId,
            investor: msg.sender,
            tokenAmount: _tokenAmount,
            ethAmount: investmentAmount,
            timestamp: block.timestamp,
            isWithdrawn: false
        }));
        
        // Refund excess ETH
        if (msg.value > ethRequired) {
            payable(msg.sender).transfer(msg.value - ethRequired);
        }
        
        emit InvestmentMade(_propertyId, msg.sender, _tokenAmount, investmentAmount);
    }

    function distributeRental(uint256 _propertyId) 
        external 
        payable 
        nonReentrant
        onlyPropertyCreator(_propertyId)
        onlyValidProperty(_propertyId)
    {
        require(msg.value > 0, "No rental amount provided");
        
        Property storage property = properties[_propertyId];
        address[] storage investors = propertyInvestors[_propertyId];
        
        uint256 totalTokens = property.tokensSold;
        require(totalTokens > 0, "No investors to distribute to");
        
        for (uint256 i = 0; i < investors.length; i++) {
            address investor = investors[i];
            uint256 investorTokens = propertyBalances[_propertyId][investor];
            
            if (investorTokens > 0) {
                uint256 share = (msg.value * investorTokens) / totalTokens;
                if (share > 0) {
                    payable(investor).transfer(share);
                }
            }
        }
        
        emit RentalDistributed(_propertyId, msg.value, block.timestamp);
    }

    function withdrawInvestment(uint256 _propertyId, uint256 _tokenAmount) 
        external 
        nonReentrant
        onlyValidProperty(_propertyId)
    {
        require(propertyBalances[_propertyId][msg.sender] >= _tokenAmount, "Insufficient token balance");
        
        Property storage property = properties[_propertyId];
        uint256 ethAmount = (_tokenAmount * property.totalValue) / property.totalTokens;
        
        // Burn tokens
        _burn(msg.sender, _tokenAmount);
        
        // Update balances
        propertyBalances[_propertyId][msg.sender] -= _tokenAmount;
        property.tokensSold -= _tokenAmount;
        
        // Transfer ETH back to investor
        payable(msg.sender).transfer(ethAmount);
        
        emit TokensBurned(_propertyId, msg.sender, _tokenAmount);
    }

    function getProperty(uint256 _propertyId) 
        external 
        view 
        returns (
            string memory name,
            string memory location,
            uint256 totalValue,
            uint256 totalTokens,
            uint256 tokensSold,
            uint256 minInvestment,
            uint256 maxInvestment,
            uint256 rentalYield,
            bool isActive,
            address creator,
            uint256 createdAt,
            string memory propertyDocumentHash
        ) 
    {
        Property storage property = properties[_propertyId];
        return (
            property.name,
            property.location,
            property.totalValue,
            property.totalTokens,
            property.tokensSold,
            property.minInvestment,
            property.maxInvestment,
            property.rentalYield,
            property.isActive,
            property.creator,
            property.createdAt,
            property.propertyDocumentHash
        );
    }

    function getInvestorProperties(address _investor) 
        external 
        view 
        returns (uint256[] memory propertyIds, uint256[] memory tokenAmounts) 
    {
        uint256 count = 0;
        for (uint256 i = 0; i < propertyCounter; i++) {
            if (propertyBalances[i][_investor] > 0) {
                count++;
            }
        }
        
        propertyIds = new uint256[](count);
        tokenAmounts = new uint256[](count);
        
        uint256 index = 0;
        for (uint256 i = 0; i < propertyCounter; i++) {
            uint256 balance = propertyBalances[i][_investor];
            if (balance > 0) {
                propertyIds[index] = i;
                tokenAmounts[index] = balance;
                index++;
            }
        }
    }

    function getPropertyInvestors(uint256 _propertyId) 
        external 
        view 
        returns (address[] memory investors) 
    {
        return propertyInvestors[_propertyId];
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function setPlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high"); // Max 10%
        platformFee = _newFee;
    }

    function setFeeWallet(address _newFeeWallet) external onlyOwner {
        feeWallet = _newFeeWallet;
    }

    function deactivateProperty(uint256 _propertyId) 
        external 
        onlyOwner 
        onlyValidProperty(_propertyId) 
    {
        properties[_propertyId].isActive = false;
    }

    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Pausable) {
        super._beforeTokenTransfer(from, to, amount);
    }
}
