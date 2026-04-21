// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract MultiPaymentGateway is Ownable, ReentrancyGuard {
    using SafeMath for uint256;
    using SafeERC20 for IERC20;

    enum PaymentMethod { ETHEREUM, ERC20, ALLNETWORK, PAYSTACK }
    enum PaymentStatus { PENDING, COMPLETED, FAILED, REFUNDED }

    struct Payment {
        uint256 id;
        address payer;
        uint256 amount;
        PaymentMethod method;
        PaymentStatus status;
        address tokenAddress; // For ERC20 payments
        uint256 timestamp;
        string transactionRef; // External reference
        bytes32 paymentHash; // Unique payment identifier
    }

    struct PaymentMethodConfig {
        bool isEnabled;
        uint256 fee; // in basis points
        address receiver;
        string metadata;
    }

    mapping(uint256 => Payment) public payments;
    mapping(PaymentMethod => PaymentMethodConfig) public paymentConfigs;
    mapping(string => bool) public usedReferences; // Prevent duplicate references
    mapping(address => uint256[]) public userPayments;
    
    uint256 public paymentCounter;
    uint256 public platformFee = 100; // 1% in basis points
    address public feeWallet;
    
    event PaymentInitiated(
        uint256 indexed paymentId,
        address indexed payer,
        uint256 amount,
        PaymentMethod method,
        bytes32 paymentHash
    );
    
    event PaymentCompleted(
        uint256 indexed paymentId,
        address indexed payer,
        uint256 amount,
        PaymentMethod method
    );
    
    event PaymentFailed(
        uint256 indexed paymentId,
        address indexed payer,
        string reason
    );
    
    event PaymentRefunded(
        uint256 indexed paymentId,
        address indexed payer,
        uint256 amount
    );

    modifier validPaymentAmount(uint256 _amount) {
        require(_amount > 0, "Invalid payment amount");
        _;
    }

    modifier uniqueReference(string memory _reference) {
        require(!usedReferences[_reference], "Reference already used");
        _;
    }

    constructor(address _feeWallet) {
        feeWallet = _feeWallet;
        paymentCounter = 0;
        
        // Initialize default payment methods
        paymentConfigs[PaymentMethod.ETHEREUM] = PaymentMethodConfig({
            isEnabled: true,
            fee: 50, // 0.5%
            feeWallet,
            metadata: "Ethereum Native Payments"
        });
        
        paymentConfigs[PaymentMethod.ERC20] = PaymentMethodConfig({
            isEnabled: true,
            fee: 75, // 0.75%
            feeWallet,
            metadata: "ERC20 Token Payments"
        });
        
        paymentConfigs[PaymentMethod.ALLNETWORK] = PaymentMethodConfig({
            isEnabled: false, // Requires external verification
            fee: 100, // 1%
            feeWallet,
            metadata: "AllNetwork Cross-chain Payments"
        });
        
        paymentConfigs[PaymentMethod.PAYSTACK] = PaymentMethodConfig({
            isEnabled: false, // Requires external verification
            fee: 150, // 1.5%
            feeWallet,
            metadata: "PayStack Fiat Payments"
        });
    }

    function initiateEthereumPayment(string memory _transactionRef) 
        external 
        payable 
        nonReentrant
        validPaymentAmount(msg.value)
        uniqueReference(_reference)
        returns (uint256) 
    {
        require(paymentConfigs[PaymentMethod.ETHEREUM].isEnabled, "Ethereum payments disabled");
        
        uint256 paymentId = paymentCounter;
        bytes32 paymentHash = keccak256(abi.encodePacked(
            msg.sender,
            msg.value,
            block.timestamp,
            _transactionRef
        ));
        
        Payment storage payment = payments[paymentId] = Payment({
            id: paymentId,
            payer: msg.sender,
            amount: msg.value,
            method: PaymentMethod.ETHEREUM,
            status: PaymentStatus.COMPLETED,
            tokenAddress: address(0),
            timestamp: block.timestamp,
            transactionRef: _transactionRef,
            paymentHash: paymentHash
        });
        
        userPayments[msg.sender].push(paymentId);
        usedReferences[_transactionRef] = true;
        paymentCounter++;
        
        // Process fees and transfer
        _processPayment(payment);
        
        emit PaymentCompleted(paymentId, msg.sender, msg.value, PaymentMethod.ETHEREUM);
        return paymentId;
    }

    function initiateERC20Payment(
        address _tokenAddress,
        uint256 _amount,
        string memory _transactionRef
    ) 
        external 
        nonReentrant
        validPaymentAmount(_amount)
        uniqueReference(_reference)
        returns (uint256) 
    {
        require(paymentConfigs[PaymentMethod.ERC20].isEnabled, "ERC20 payments disabled");
        require(_tokenAddress != address(0), "Invalid token address");
        
        uint256 paymentId = paymentCounter;
        bytes32 paymentHash = keccak256(abi.encodePacked(
            msg.sender,
            _tokenAddress,
            _amount,
            block.timestamp,
            _transactionRef
        ));
        
        Payment storage payment = payments[paymentId] = Payment({
            id: paymentId,
            payer: msg.sender,
            amount: _amount,
            method: PaymentMethod.ERC20,
            status: PaymentStatus.PENDING,
            tokenAddress: _tokenAddress,
            timestamp: block.timestamp,
            transactionRef: _transactionRef,
            paymentHash: paymentHash
        });
        
        userPayments[msg.sender].push(paymentId);
        usedReferences[_transactionRef] = true;
        paymentCounter++;
        
        // Transfer tokens to contract
        IERC20(_tokenAddress).safeTransferFrom(msg.sender, address(this), _amount);
        
        // Process payment
        _processPayment(payment);
        payment.status = PaymentStatus.COMPLETED;
        
        emit PaymentCompleted(paymentId, msg.sender, _amount, PaymentMethod.ERC20);
        return paymentId;
    }

    function initiateAllNetworkPayment(
        uint256 _amount,
        string memory _transactionRef,
        bytes memory _externalProof
    ) 
        external 
        onlyOwner 
        nonReentrant
        validPaymentAmount(_amount)
        uniqueReference(_reference)
        returns (uint256) 
    {
        require(paymentConfigs[PaymentMethod.ALLNETWORK].isEnabled, "AllNetwork payments disabled");
        require(_externalProof.length > 0, "External proof required");
        
        // Verify external proof (simplified - in production, use proper verification)
        bytes32 expectedHash = keccak256(abi.encodePacked(_amount, _transactionRef));
        require(keccak256(_externalProof) == expectedHash, "Invalid external proof");
        
        uint256 paymentId = paymentCounter;
        bytes32 paymentHash = keccak256(abi.encodePacked(
            _amount,
            block.timestamp,
            _transactionRef,
            _externalProof
        ));
        
        Payment storage payment = payments[paymentId] = Payment({
            id: paymentId,
            payer: tx.origin, // Original caller
            amount: _amount,
            method: PaymentMethod.ALLNETWORK,
            status: PaymentStatus.COMPLETED,
            tokenAddress: address(0),
            timestamp: block.timestamp,
            transactionRef: _transactionRef,
            paymentHash: paymentHash
        });
        
        userPayments[tx.origin].push(paymentId);
        usedReferences[_transactionRef] = true;
        paymentCounter++;
        
        _processPayment(payment);
        
        emit PaymentCompleted(paymentId, tx.origin, _amount, PaymentMethod.ALLNETWORK);
        return paymentId;
    }

    function initiatePayStackPayment(
        uint256 _amount,
        string memory _transactionRef,
        string memory _paystackReference
    ) 
        external 
        onlyOwner 
        nonReentrant
        validPaymentAmount(_amount)
        uniqueReference(_reference)
        returns (uint256) 
    {
        require(paymentConfigs[PaymentMethod.PAYSTACK].isEnabled, "PayStack payments disabled");
        require(bytes(_paystackReference).length > 0, "PayStack reference required");
        
        uint256 paymentId = paymentCounter;
        bytes32 paymentHash = keccak256(abi.encodePacked(
            _amount,
            block.timestamp,
            _transactionRef,
            _paystackReference
        ));
        
        Payment storage payment = payments[paymentId] = Payment({
            id: paymentId,
            payer: tx.origin,
            amount: _amount,
            method: PaymentMethod.PAYSTACK,
            status: PaymentStatus.COMPLETED,
            tokenAddress: address(0),
            timestamp: block.timestamp,
            transactionRef: _transactionRef,
            paymentHash: paymentHash
        });
        
        userPayments[tx.origin].push(paymentId);
        usedReferences[_transactionRef] = true;
        paymentCounter++;
        
        _processPayment(payment);
        
        emit PaymentCompleted(paymentId, tx.origin, _amount, PaymentMethod.PAYSTACK);
        return paymentId;
    }

    function refundPayment(uint256 _paymentId, string memory _reason) 
        external 
        onlyOwner 
        nonReentrant 
    {
        Payment storage payment = payments[_paymentId];
        require(payment.status == PaymentStatus.COMPLETED, "Payment not completed");
        
        uint256 refundAmount = payment.amount;
        address refundAddress = payment.payer;
        
        if (payment.method == PaymentMethod.ETHEREUM || payment.method == PaymentMethod.ALLNETWORK || payment.method == PaymentMethod.PAYSTACK) {
            payable(refundAddress).transfer(refundAmount);
        } else if (payment.method == PaymentMethod.ERC20) {
            IERC20(payment.tokenAddress).safeTransfer(refundAddress, refundAmount);
        }
        
        payment.status = PaymentStatus.REFUNDED;
        
        emit PaymentRefunded(_paymentId, refundAddress, refundAmount);
    }

    function _processPayment(Payment storage _payment) internal {
        PaymentMethodConfig storage config = paymentConfigs[_payment.method];
        uint256 methodFee = (_payment.amount * config.fee) / 10000;
        uint256 platformFeeAmount = (_payment.amount * platformFee) / 10000;
        uint256 totalFees = methodFee.add(platformFeeAmount);
        uint256 netAmount = _payment.amount.sub(totalFees);
        
        // Transfer method fee
        if (methodFee > 0) {
            if (_payment.method == PaymentMethod.ETHEREUM || _payment.method == PaymentMethod.ALLNETWORK || _payment.method == PaymentMethod.PAYSTACK) {
                payable(config.receiver).transfer(methodFee);
            } else if (_payment.method == PaymentMethod.ERC20) {
                IERC20(_payment.tokenAddress).safeTransfer(config.receiver, methodFee);
            }
        }
        
        // Transfer platform fee
        if (platformFeeAmount > 0) {
            if (_payment.method == PaymentMethod.ETHEREUM || _payment.method == PaymentMethod.ALLNETWORK || _payment.method == PaymentMethod.PAYSTACK) {
                payable(feeWallet).transfer(platformFeeAmount);
            } else if (_payment.method == PaymentMethod.ERC20) {
                IERC20(_payment.tokenAddress).safeTransfer(feeWallet, platformFeeAmount);
            }
        }
        
        // Transfer net amount to receiver
        if (netAmount > 0) {
            if (_payment.method == PaymentMethod.ETHEREUM || _payment.method == PaymentMethod.ALLNETWORK || _payment.method == PaymentMethod.PAYSTACK) {
                payable(config.receiver).transfer(netAmount);
            } else if (_payment.method == PaymentMethod.ERC20) {
                IERC20(_payment.tokenAddress).safeTransfer(config.receiver, netAmount);
            }
        }
    }

    function getPayment(uint256 _paymentId) 
        external 
        view 
        returns (
            address payer,
            uint256 amount,
            PaymentMethod method,
            PaymentStatus status,
            address tokenAddress,
            uint256 timestamp,
            string memory transactionRef,
            bytes32 paymentHash
        ) 
    {
        Payment storage payment = payments[_paymentId];
        return (
            payment.payer,
            payment.amount,
            payment.method,
            payment.status,
            payment.tokenAddress,
            payment.timestamp,
            payment.transactionRef,
            payment.paymentHash
        );
    }

    function getUserPayments(address _user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return userPayments[_user];
    }

    function configurePaymentMethod(
        PaymentMethod _method,
        bool _isEnabled,
        uint256 _fee,
        address _receiver,
        string memory _metadata
    ) external onlyOwner {
        require(_fee <= 500, "Fee too high"); // Max 5%
        paymentConfigs[_method] = PaymentMethodConfig({
            isEnabled: _isEnabled,
            fee: _fee,
            receiver: _receiver,
            metadata: _metadata
        });
    }

    function setPlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 200, "Platform fee too high"); // Max 2%
        platformFee = _newFee;
    }

    function setFeeWallet(address _newFeeWallet) external onlyOwner {
        feeWallet = _newFeeWallet;
    }

    function withdrawToken(address _token, uint256 _amount) 
        external 
        onlyOwner 
        nonReentrant 
    {
        if (_token == address(0)) {
            payable(owner()).transfer(_amount);
        } else {
            IERC20(_token).safeTransfer(owner(), _amount);
        }
    }

    receive() external payable {}
}
