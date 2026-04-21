<?php

namespace RealEstate\Controllers;

use RealEstate\Services\PayStackService;
use RealEstate\Services\AllNetworkService;
use RealEstate\Services\EthereumService;
use RealEstate\Models\Investment;
use RealEstate\Models\Transaction;
use RealEstate\Controllers\BaseController;

class PaymentController extends BaseController {
    private $paystackService;
    private $allnetworkService;
    private $ethereumService;
    private $investmentModel;
    private $transactionModel;

    public function __construct() {
        parent::__construct();
        $this->paystackService = new PayStackService();
        $this->allnetworkService = new AllNetworkService();
        $this->ethereumService = new EthereumService();
        $this->investmentModel = new Investment();
        $this->transactionModel = new Transaction();
    }

    public function initiate() {
        try {
            $this->validate([
                'investment_id' => 'required|integer',
                'payment_method' => 'required|in:ethereum,erc20,allnetwork,paystack,bank_transfer',
                'amount' => 'required|numeric|min:0'
            ]);

            $investmentId = $_POST['investment_id'];
            $paymentMethod = $_POST['payment_method'];
            $amount = $_POST['amount'];

            $investment = $this->investmentModel->findById($investmentId);
            if (!$investment) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Investment not found'
                ], 404);
                return;
            }

            if ($investment['user_id'] !== $this->getCurrentUserId()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            if ($investment['status'] !== 'pending') {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Investment is not in pending status'
                ], 400);
                return;
            }

            $result = null;

            switch ($paymentMethod) {
                case 'paystack':
                    $result = $this->initiatePayStackPayment($investment, $amount);
                    break;
                case 'allnetwork':
                    $result = $this->initiateAllNetworkPayment($investment, $amount);
                    break;
                case 'ethereum':
                    $result = $this->initiateEthereumPayment($investment, $amount);
                    break;
                case 'erc20':
                    $result = $this->initiateERC20Payment($investment, $amount);
                    break;
                case 'bank_transfer':
                    $result = $this->initiateBankTransfer($investment, $amount);
                    break;
                default:
                    throw new Exception('Invalid payment method');
            }

            $this->jsonResponse([
                'success' => true,
                'message' => 'Payment initiated successfully',
                'data' => $result
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    private function initiatePayStackPayment($investment, $amount) {
        $userData = [
            'email' => $_SESSION['user']['email'] ?? '',
            'amount' => $amount * 100, // Convert to kobo
            'currency' => 'NGN',
            'reference' => 'RET-' . time() . '-' . $investment['id'],
            'callback_url' => $this->getBaseUrl() . '/api/payments/paystack/callback',
            'metadata' => [
                'investment_id' => $investment['id'],
                'user_id' => $investment['user_id'],
                'property_id' => $investment['property_id']
            ]
        ];

        $response = $this->paystackService->initializeTransaction($userData);

        // Create transaction record
        $transactionData = [
            'user_id' => $investment['user_id'],
            'type' => 'investment',
            'amount' => $amount,
            'currency' => 'NGN',
            'payment_method' => 'paystack',
            'transaction_ref' => $response['data']['reference'],
            'status' => 'pending',
            'description' => 'Investment in property #' . $investment['property_id'],
            'metadata' => json_encode([
                'investment_id' => $investment['id'],
                'paystack_reference' => $response['data']['reference']
            ])
        ];

        $this->transactionModel->create($transactionData);

        return [
            'payment_url' => $response['data']['authorization_url'],
            'reference' => $response['data']['reference'],
            'access_code' => $response['data']['access_code']
        ];
    }

    private function initiateAllNetworkPayment($investment, $amount) {
        $paymentData = [
            'amount' => $amount,
            'currency' => 'USD',
            'reference' => 'RET-AN-' . time() . '-' . $investment['id'],
            'callback_url' => $this->getBaseUrl() . '/api/payments/allnetwork/callback',
            'customer_email' => $_SESSION['user']['email'] ?? '',
            'metadata' => [
                'investment_id' => $investment['id'],
                'user_id' => $investment['user_id'],
                'property_id' => $investment['property_id']
            ]
        ];

        $response = $this->allnetworkService->createPayment($paymentData);

        // Create transaction record
        $transactionData = [
            'user_id' => $investment['user_id'],
            'type' => 'investment',
            'amount' => $amount,
            'currency' => 'USD',
            'payment_method' => 'allnetwork',
            'transaction_ref' => $response['reference'],
            'status' => 'pending',
            'description' => 'Investment in property #' . $investment['property_id'],
            'metadata' => json_encode([
                'investment_id' => $investment['id'],
                'allnetwork_reference' => $response['reference']
            ])
        ];

        $this->transactionModel->create($transactionData);

        return [
            'payment_url' => $response['payment_url'],
            'reference' => $response['reference']
        ];
    }

    private function initiateEthereumPayment($investment, $amount) {
        $ethAmount = $this->ethereumService->usdToEth($amount);
        $walletAddress = $_SESSION['user']['wallet_address'] ?? '';

        if (empty($walletAddress)) {
            throw new Exception('Wallet address is required for Ethereum payments');
        }

        $transactionData = [
            'user_id' => $investment['user_id'],
            'type' => 'investment',
            'amount' => $ethAmount,
            'currency' => 'ETH',
            'payment_method' => 'ethereum',
            'transaction_ref' => 'RET-ETH-' . time() . '-' . $investment['id'],
            'status' => 'pending',
            'description' => 'Investment in property #' . $investment['property_id'],
            'metadata' => json_encode([
                'investment_id' => $investment['id'],
                'usd_amount' => $amount,
                'wallet_address' => $walletAddress
            ])
        ];

        $transactionId = $this->transactionModel->create($transactionData);

        return [
            'amount' => $ethAmount,
            'to_address' => $this->getEthereumReceiverAddress(),
            'transaction_ref' => 'RET-ETH-' . time() . '-' . $investment['id'],
            'transaction_id' => $transactionId
        ];
    }

    private function initiateERC20Payment($investment, $amount) {
        $tokenAddress = $_POST['token_address'] ?? '';
        $tokenAmount = $this->calculateERC20Amount($tokenAddress, $amount);
        $walletAddress = $_SESSION['user']['wallet_address'] ?? '';

        if (empty($walletAddress)) {
            throw new Exception('Wallet address is required for ERC20 payments');
        }

        $transactionData = [
            'user_id' => $investment['user_id'],
            'type' => 'investment',
            'amount' => $tokenAmount,
            'currency' => 'ERC20',
            'payment_method' => 'erc20',
            'transaction_ref' => 'RET-ERC20-' . time() . '-' . $investment['id'],
            'status' => 'pending',
            'description' => 'Investment in property #' . $investment['property_id'],
            'metadata' => json_encode([
                'investment_id' => $investment['id'],
                'usd_amount' => $amount,
                'token_address' => $tokenAddress,
                'wallet_address' => $walletAddress
            ])
        ];

        $transactionId = $this->transactionModel->create($transactionData);

        return [
            'amount' => $tokenAmount,
            'token_address' => $tokenAddress,
            'to_address' => $this->getEthereumReceiverAddress(),
            'transaction_ref' => 'RET-ERC20-' . time() . '-' . $investment['id'],
            'transaction_id' => $transactionId
        ];
    }

    private function initiateBankTransfer($investment, $amount) {
        $transactionData = [
            'user_id' => $investment['user_id'],
            'type' => 'investment',
            'amount' => $amount,
            'currency' => $_POST['currency'] ?? 'USD',
            'payment_method' => 'bank_transfer',
            'transaction_ref' => 'RET-BT-' . time() . '-' . $investment['id'],
            'status' => 'pending',
            'description' => 'Investment in property #' . $investment['property_id'],
            'metadata' => json_encode([
                'investment_id' => $investment['id'],
                'bank_details' => $_POST['bank_details'] ?? []
            ])
        ];

        $transactionId = $this->transactionModel->create($transactionData);

        return [
            'transaction_ref' => 'RET-BT-' . time() . '-' . $investment['id'],
            'transaction_id' => $transactionId,
            'bank_details' => $this->getBankDetails(),
            'instructions' => 'Please transfer the specified amount to the provided bank account and include the reference number in your transfer description.'
        ];
    }

    public function paystackCallback() {
        try {
            $input = file_get_contents('php://input');
            $event = json_decode($input, true);

            if ($event['event'] === 'charge.success') {
                $reference = $event['data']['reference'];
                $transaction = $this->transactionModel->findByReference($reference);

                if ($transaction && $transaction['status'] === 'pending') {
                    $this->processSuccessfulPayment($transaction, $event['data']);
                }
            }

            http_response_code(200);
            echo 'Webhook received';
        } catch (Exception $e) {
            http_response_code(500);
            echo 'Error processing webhook';
        }
    }

    public function allnetworkCallback() {
        try {
            $input = file_get_contents('php://input');
            $event = json_decode($input, true);

            if ($event['status'] === 'success') {
                $reference = $event['reference'];
                $transaction = $this->transactionModel->findByReference($reference);

                if ($transaction && $transaction['status'] === 'pending') {
                    $this->processSuccessfulPayment($transaction, $event);
                }
            }

            http_response_code(200);
            echo 'Webhook received';
        } catch (Exception $e) {
            http_response_code(500);
            echo 'Error processing webhook';
        }
    }

    public function verifyEthereumPayment() {
        try {
            $this->validate([
                'transaction_id' => 'required|integer',
                'transaction_hash' => 'required|string'
            ]);

            $transactionId = $_POST['transaction_id'];
            $txHash = $_POST['transaction_hash'];

            $transaction = $this->transactionModel->findById($transactionId);
            if (!$transaction) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Transaction not found'
                ], 404);
                return;
            }

            if ($transaction['user_id'] !== $this->getCurrentUserId()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $verification = $this->ethereumService->verifyTransaction($txHash, $transaction);

            if ($verification['valid']) {
                $this->processSuccessfulPayment($transaction, $verification);
                
                $this->jsonResponse([
                    'success' => true,
                    'message' => 'Payment verified successfully'
                ]);
            } else {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Invalid transaction'
                ], 400);
            }
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    private function processSuccessfulPayment($transaction, $paymentData) {
        // Update transaction status
        $this->transactionModel->updateStatus($transaction['id'], 'completed');
        $this->transactionModel->updateBlockchainHash($transaction['id'], $paymentData['transaction_hash'] ?? null);

        // Update investment status
        $metadata = json_decode($transaction['metadata'], true);
        $investmentId = $metadata['investment_id'] ?? null;

        if ($investmentId) {
            $investmentUpdateData = [
                'status' => 'completed',
                'transaction_hash' => $paymentData['transaction_hash'] ?? $paymentData['reference'] ?? null,
                'transaction_ref' => $transaction['transaction_ref']
            ];

            $this->investmentModel->update($investmentId, $investmentUpdateData);
        }

        // Send confirmation email
        $this->sendPaymentConfirmationEmail($transaction);
    }

    private function calculateERC20Amount($tokenAddress, $usdAmount) {
        // This would integrate with a price oracle to get current token price
        // For now, return a placeholder calculation
        return $usdAmount / 1; // Assuming 1 token = 1 USD
    }

    private function getEthereumReceiverAddress() {
        return $_ENV['ETHEREUM_RECEIVER_ADDRESS'] ?? '';
    }

    private function getBankDetails() {
        return [
            'bank_name' => $_ENV['BANK_NAME'] ?? 'Example Bank',
            'account_name' => $_ENV['BANK_ACCOUNT_NAME'] ?? 'Real Estate Platform',
            'account_number' => $_ENV['BANK_ACCOUNT_NUMBER'] ?? '1234567890',
            'routing_number' => $_ENV['BANK_ROUTING_NUMBER'] ?? '123456789'
        ];
    }

    private function getBaseUrl() {
        $protocol = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http';
        $host = $_SERVER['HTTP_HOST'];
        return "$protocol://$host";
    }

    private function sendPaymentConfirmationEmail($transaction) {
        // Implementation for sending payment confirmation email
        // This would integrate with an email service
    }

    public function history() {
        try {
            $userId = $this->getCurrentUserId();
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 20;
            $offset = ($page - 1) * $limit;

            $transactions = $this->transactionModel->getByUser($userId, $limit, $offset);

            $this->jsonResponse([
                'success' => true,
                'data' => [
                    'transactions' => $transactions,
                    'pagination' => [
                        'page' => $page,
                        'limit' => $limit,
                        'total' => count($transactions)
                    ]
                ]
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function status($transactionId) {
        try {
            $transaction = $this->transactionModel->findById($transactionId);

            if (!$transaction) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Transaction not found'
                ], 404);
                return;
            }

            if ($transaction['user_id'] !== $this->getCurrentUserId()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $this->jsonResponse([
                'success' => true,
                'data' => $transaction
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
