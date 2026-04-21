// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";

contract RealEstateDEX is Ownable, ReentrancyGuard {
    using SafeMath for uint256;
    using SafeERC20 for IERC20;

    struct Order {
        uint256 id;
        address maker;
        IERC20 tokenIn;
        IERC20 tokenOut;
        uint256 amountIn;
        uint256 amountOut;
        uint256 timestamp;
        bool isActive;
        bool isBuyOrder; // true = buy, false = sell
    }

    struct Trade {
        uint256 orderId;
        address taker;
        uint256 amount;
        uint256 timestamp;
    }

    mapping(uint256 => Order) public orders;
    mapping(address => uint256[]) public userOrders;
    mapping(uint256 => Trade[]) public orderTrades;
    
    uint256 public orderCounter;
    uint256 public tradingFee = 30; // 0.3% in basis points
    address public feeWallet;
    
    event OrderCreated(
        uint256 indexed orderId,
        address indexed maker,
        address indexed tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        bool isBuyOrder
    );
    
    event OrderFilled(
        uint256 indexed orderId,
        address indexed taker,
        uint256 amount,
        uint256 fee
    );
    
    event OrderCancelled(uint256 indexed orderId, address indexed maker);

    modifier onlyActiveOrder(uint256 _orderId) {
        require(orders[_orderId].isActive, "Order is not active");
        _;
    }

    modifier onlyOrderMaker(uint256 _orderId) {
        require(msg.sender == orders[_orderId].maker, "Not order maker");
        _;
    }

    constructor(address _feeWallet) {
        feeWallet = _feeWallet;
        orderCounter = 0;
    }

    function createOrder(
        address _tokenIn,
        address _tokenOut,
        uint256 _amountIn,
        uint256 _amountOut,
        bool _isBuyOrder
    ) external nonReentrant returns (uint256) {
        require(_tokenIn != address(0), "Invalid token in");
        require(_tokenOut != address(0), "Invalid token out");
        require(_amountIn > 0, "Invalid amount in");
        require(_amountOut > 0, "Invalid amount out");
        require(_tokenIn != _tokenOut, "Same token addresses");

        IERC20 tokenIn = IERC20(_tokenIn);
        
        uint256 orderId = orderCounter;
        
        orders[orderId] = Order({
            id: orderId,
            maker: msg.sender,
            tokenIn: tokenIn,
            tokenOut: IERC20(_tokenOut),
            amountIn: _amountIn,
            amountOut: _amountOut,
            timestamp: block.timestamp,
            isActive: true,
            isBuyOrder: _isBuyOrder
        });

        userOrders[msg.sender].push(orderId);
        orderCounter++;

        // For sell orders, transfer tokens to contract
        if (!_isBuyOrder) {
            tokenIn.safeTransferFrom(msg.sender, address(this), _amountIn);
        }

        emit OrderCreated(
            orderId,
            msg.sender,
            _tokenIn,
            _tokenOut,
            _amountIn,
            _amountOut,
            _isBuyOrder
        );

        return orderId;
    }

    function fillOrder(uint256 _orderId, uint256 _amount) 
        external 
        nonReentrant 
        onlyActiveOrder(_orderId) 
    {
        Order storage order = orders[_orderId];
        require(_amount > 0, "Invalid amount");
        require(_amount <= order.amountIn, "Amount exceeds order size");

        uint256 amountOut = (_amount * order.amountOut) / order.amountIn;
        uint256 fee = (amountOut * tradingFee) / 10000;
        uint256 amountOutAfterFee = amountOut - fee;

        if (order.isBuyOrder) {
            // Buy order: maker wants to buy tokenOut with tokenIn
            // Taker sells tokenOut for tokenIn
            
            // Transfer tokenOut from taker to maker
            order.tokenOut.safeTransferFrom(msg.sender, order.maker, amountOut);
            
            // Transfer tokenIn from contract to taker
            order.tokenIn.safeTransferFrom(order.maker, msg.sender, amountOutAfterFee);
            
            // Transfer fee to fee wallet
            if (fee > 0) {
                order.tokenOut.safeTransferFrom(msg.sender, feeWallet, fee);
            }
        } else {
            // Sell order: maker wants to sell tokenIn for tokenOut
            // Taker buys tokenIn with tokenOut
            
            // Transfer tokenOut from taker to maker
            order.tokenOut.safeTransferFrom(msg.sender, order.maker, amountOutAfterFee);
            
            // Transfer tokenIn from contract to taker
            order.tokenIn.safeTransfer(msg.sender, amountOut);
            
            // Transfer fee to fee wallet
            if (fee > 0) {
                order.tokenOut.safeTransferFrom(msg.sender, feeWallet, fee);
            }
        }

        // Record trade
        orderTrades[_orderId].push(Trade({
            orderId: _orderId,
            taker: msg.sender,
            amount: _amount,
            timestamp: block.timestamp
        }));

        // Update order
        order.amountIn = order.amountIn.sub(_amount);
        order.amountOut = order.amountOut.sub(amountOut);

        if (order.amountIn == 0) {
            order.isActive = false;
        }

        emit OrderFilled(_orderId, msg.sender, _amount, fee);
    }

    function cancelOrder(uint256 _orderId) 
        external 
        nonReentrant 
        onlyActiveOrder(_orderId)
        onlyOrderMaker(_orderId)
    {
        Order storage order = orders[_orderId];

        if (!order.isBuyOrder) {
            // Return remaining tokens to maker for sell orders
            order.tokenIn.safeTransfer(order.maker, order.amountIn);
        }

        order.isActive = false;

        emit OrderCancelled(_orderId, msg.sender);
    }

    function getOrder(uint256 _orderId) 
        external 
        view 
        returns (
            address maker,
            address tokenIn,
            address tokenOut,
            uint256 amountIn,
            uint256 amountOut,
            uint256 timestamp,
            bool isActive,
            bool isBuyOrder
        ) 
    {
        Order storage order = orders[_orderId];
        return (
            order.maker,
            address(order.tokenIn),
            address(order.tokenOut),
            order.amountIn,
            order.amountOut,
            order.timestamp,
            order.isActive,
            order.isBuyOrder
        );
    }

    function getUserOrders(address _user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return userOrders[_user];
    }

    function getOrderTrades(uint256 _orderId) 
        external 
        view 
        returns (
            address[] memory takers,
            uint256[] memory amounts,
            uint256[] memory timestamps
        ) 
    {
        Trade[] storage trades = orderTrades[_orderId];
        uint256 length = trades.length;
        
        takers = new address[](length);
        amounts = new uint256[](length);
        timestamps = new uint256[](length);
        
        for (uint256 i = 0; i < length; i++) {
            takers[i] = trades[i].taker;
            amounts[i] = trades[i].amount;
            timestamps[i] = trades[i].timestamp;
        }
    }

    function getActiveOrders() 
        external 
        view 
        returns (uint256[] memory activeOrderIds) 
    {
        uint256 count = 0;
        for (uint256 i = 0; i < orderCounter; i++) {
            if (orders[i].isActive) {
                count++;
            }
        }
        
        activeOrderIds = new uint256[](count);
        uint256 index = 0;
        
        for (uint256 i = 0; i < orderCounter; i++) {
            if (orders[i].isActive) {
                activeOrderIds[index] = i;
                index++;
            }
        }
    }

    function setTradingFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 500, "Fee too high"); // Max 5%
        tradingFee = _newFee;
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
