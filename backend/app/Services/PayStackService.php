<?php

namespace RealEstate\Services;

use Exception;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;

class PayStackService {
    private $client;
    private $secretKey;
    private $publicKey;
    private $baseUrl;

    public function __construct() {
        $this->secretKey = $_ENV['PAYSTACK_SECRET_KEY'] ?? '';
        $this->publicKey = $_ENV['PAYSTACK_PUBLIC_KEY'] ?? '';
        $this->baseUrl = 'https://api.paystack.co';
        
        $this->client = new Client([
            'base_uri' => $this->baseUrl,
            'timeout' => 30,
            'headers' => [
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $this->secretKey
            ]
        ]);
    }

    /**
     * Initialize a transaction
     */
    public function initializeTransaction(array $transactionData) {
        try {
            $payload = [
                'email' => $transactionData['email'],
                'amount' => $transactionData['amount'], // Amount in kobo
                'currency' => $transactionData['currency'] ?? 'NGN',
                'reference' => $transactionData['reference'] ?? $this->generateReference(),
                'callback_url' => $transactionData['callback_url'] ?? '',
                'metadata' => $transactionData['metadata'] ?? []
            ];

            // Add optional fields
            if (!empty($transactionData['first_name'])) {
                $payload['first_name'] = $transactionData['first_name'];
            }
            
            if (!empty($transactionData['last_name'])) {
                $payload['last_name'] = $transactionData['last_name'];
            }

            if (!empty($transactionData['phone'])) {
                $payload['phone'] = $transactionData['phone'];
            }

            if (!empty($transactionData['callback_url'])) {
                $payload['callback_url'] = $transactionData['callback_url'];
            }

            if (!empty($transactionData['redirect_url'])) {
                $payload['redirect_url'] = $transactionData['redirect_url'];
            }

            if (!empty($transactionData['metadata'])) {
                $payload['metadata'] = $transactionData['metadata'];
            }

            $response = $this->client->post('/transaction/initialize', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to initialize transaction');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to initialize PayStack transaction: " . $e->getMessage());
        }
    }

    /**
     * Verify a transaction
     */
    public function verifyTransaction($reference) {
        try {
            $response = $this->client->get("/transaction/verify/{$reference}");
            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to verify transaction');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to verify PayStack transaction: " . $e->getMessage());
        }
    }

    /**
     * Get transaction details
     */
    public function getTransaction($transactionId) {
        try {
            $response = $this->client->get("/transaction/{$transactionId}");
            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to get transaction');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get PayStack transaction: " . $e->getMessage());
        }
    }

    /**
     * List transactions
     */
    public function listTransactions(array $filters = []) {
        try {
            $queryParams = [];
            
            if (!empty($filters['perPage'])) {
                $queryParams['perPage'] = $filters['perPage'];
            }
            
            if (!empty($filters['page'])) {
                $queryParams['page'] = $filters['page'];
            }
            
            if (!empty($filters['customer'])) {
                $queryParams['customer'] = $filters['customer'];
            }
            
            if (!empty($filters['status'])) {
                $queryParams['status'] = $filters['status'];
            }
            
            if (!empty($filters['from'])) {
                $queryParams['from'] = $filters['from'];
            }
            
            if (!empty($filters['to'])) {
                $queryParams['to'] = $filters['to'];
            }

            $response = $this->client->get('/transaction', [
                'query' => $queryParams
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to list transactions');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to list PayStack transactions: " . $e->getMessage());
        }
    }

    /**
     * Create a customer
     */
    public function createCustomer(array $customerData) {
        try {
            $payload = [
                'email' => $customerData['email'],
                'first_name' => $customerData['first_name'] ?? '',
                'last_name' => $customerData['last_name'] ?? '',
                'phone' => $customerData['phone'] ?? '',
                'metadata' => $customerData['metadata'] ?? []
            ];

            $response = $this->client->post('/customer', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to create customer');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create PayStack customer: " . $e->getMessage());
        }
    }

    /**
     * Get customer details
     */
    public function getCustomer($customerIdOrEmail) {
        try {
            $response = $this->client->get("/customer/{$customerIdOrEmail}");
            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to get customer');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get PayStack customer: " . $e->getMessage());
        }
    }

    /**
     * Create a payment plan
     */
    public function createPaymentPlan(array $planData) {
        try {
            $payload = [
                'name' => $planData['name'],
                'amount' => $planData['amount'], // Amount in kobo
                'interval' => $planData['interval'] ?? 'monthly',
                'description' => $planData['description'] ?? '',
                'currency' => $planData['currency'] ?? 'NGN'
            ];

            if (!empty($planData['invoice_limit'])) {
                $payload['invoice_limit'] = $planData['invoice_limit'];
            }

            $response = $this->client->post('/plan', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to create payment plan');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create PayStack payment plan: " . $e->getMessage());
        }
    }

    /**
     * Create a subscription
     */
    public function createSubscription(array $subscriptionData) {
        try {
            $payload = [
                'customer' => $subscriptionData['customer'],
                'plan' => $subscriptionData['plan'],
                'start_date' => $subscriptionData['start_date'] ?? null
            ];

            $response = $this->client->post('/subscription', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to create subscription');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create PayStack subscription: " . $e->getMessage());
        }
    }

    /**
     * Charge a customer directly
     */
    public function chargeAuthorization(array $chargeData) {
        try {
            $payload = [
                'authorization_code' => $chargeData['authorization_code'],
                'email' => $chargeData['email'],
                'amount' => $chargeData['amount'], // Amount in kobo
                'currency' => $chargeData['currency'] ?? 'NGN'
            ];

            if (!empty($chargeData['reference'])) {
                $payload['reference'] = $chargeData['reference'];
            }

            $response = $this->client->post('/transaction/charge_authorization', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to charge authorization');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to charge PayStack authorization: " . $e->getMessage());
        }
    }

    /**
     * Refund a transaction
     */
    public function refundTransaction(array $refundData) {
        try {
            $payload = [
                'transaction' => $refundData['transaction'],
                'amount' => $refundData['amount'] ?? null // Amount in kobo, null for full refund
            ];

            $response = $this->client->post('/refund', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to refund transaction');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to refund PayStack transaction: " . $e->getMessage());
        }
    }

    /**
     * Get bank list
     */
    public function getBanks($country = 'nigeria') {
        try {
            $response = $this->client->get('/bank', [
                'query' => [
                    'country' => $country,
                    'perPage' => 100
                ]
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to get banks');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get PayStack banks: " . $e->getMessage());
        }
    }

    /**
     * Resolve account number
     */
    public function resolveAccountNumber($accountNumber, $bankCode) {
        try {
            $payload = [
                'account_number' => $accountNumber,
                'bank_code' => $bankCode
            ];

            $response = $this->client->post('/bank/resolve', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to resolve account number');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to resolve PayStack account number: " . $e->getMessage());
        }
    }

    /**
     * Create transfer recipient
     */
    public function createTransferRecipient(array $recipientData) {
        try {
            $payload = [
                'type' => $recipientData['type'] ?? 'nuban',
                'name' => $recipientData['name'],
                'account_number' => $recipientData['account_number'],
                'bank_code' => $recipientData['bank_code'],
                'currency' => $recipientData['currency'] ?? 'NGN'
            ];

            $response = $this->client->post('/transferrecipient', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to create transfer recipient');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create PayStack transfer recipient: " . $e->getMessage());
        }
    }

    /**
     * Initiate transfer
     */
    public function initiateTransfer(array $transferData) {
        try {
            $payload = [
                'source' => $transferData['source'] ?? 'balance',
                'amount' => $transferData['amount'], // Amount in kobo
                'recipient' => $transferData['recipient'],
                'reason' => $transferData['reason'] ?? ''
            ];

            if (!empty($transferData['reference'])) {
                $payload['reference'] = $transferData['reference'];
            }

            $response = $this->client->post('/transfer', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to initiate transfer');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to initiate PayStack transfer: " . $e->getMessage());
        }
    }

    /**
     * Get transfer status
     */
    public function getTransferStatus($transferCodeOrReference) {
        try {
            $response = $this->client->get("/transfer/{$transferCodeOrReference}");
            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to get transfer status');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get PayStack transfer status: " . $e->getMessage());
        }
    }

    /**
     * Get account balance
     */
    public function getBalance() {
        try {
            $response = $this->client->get('/balance');
            $data = json_decode($response->getBody(), true);
            
            if (!$data['status']) {
                throw new Exception($data['message'] ?? 'Failed to get balance');
            }

            return $data['data'];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("PayStack API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get PayStack balance: " . $e->getMessage());
        }
    }

    /**
     * Verify webhook signature
     */
    public function verifyWebhookSignature($payload, $signature) {
        // PayStack sends x-paystack-signature header
        $expectedSignature = hash_hmac('sha512', $payload, $this->secretKey);
        return hash_equals($expectedSignature, $signature);
    }

    /**
     * Process webhook event
     */
    public function processWebhook($payload, $signature) {
        try {
            // Verify webhook signature
            if (!$this->verifyWebhookSignature($payload, $signature)) {
                throw new Exception('Invalid webhook signature');
            }

            $event = json_decode($payload, true);
            
            if (!$event) {
                throw new Exception('Invalid webhook payload');
            }

            return [
                'success' => true,
                'event' => $event['event'],
                'data' => $event['data']
            ];
        } catch (Exception $e) {
            throw new Exception("Failed to process webhook: " . $e->getMessage());
        }
    }

    /**
     * Generate transaction reference
     */
    private function generateReference() {
        return 'RET_' . time() . '_' . uniqid();
    }

    /**
     * Get public key
     */
    public function getPublicKey() {
        return $this->publicKey;
    }

    /**
     * Convert amount to kobo (PayStack uses kobo)
     */
    public function convertToKobo($amount) {
        return (int) ($amount * 100);
    }

    /**
     * Convert amount from kobo to Naira
     */
    public function convertFromKobo($amount) {
        return $amount / 100;
    }
}
