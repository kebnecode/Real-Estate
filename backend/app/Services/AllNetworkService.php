<?php

namespace RealEstate\Services;

use Exception;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;

class AllNetworkService {
    private $client;
    private $apiKey;
    private $secret;
    private $baseUrl;
    private $webhookSecret;

    public function __construct() {
        $this->apiKey = $_ENV['ALLNETWORK_API_KEY'] ?? '';
        $this->secret = $_ENV['ALLNETWORK_SECRET'] ?? '';
        $this->baseUrl = $_ENV['ALLNETWORK_BASE_URL'] ?? 'https://api.allnetwork.io/v1';
        $this->webhookSecret = $_ENV['ALLNETWORK_WEBHOOK_SECRET'] ?? '';
        
        $this->client = new Client([
            'base_uri' => $this->baseUrl,
            'timeout' => 30,
            'headers' => [
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $this->apiKey
            ]
        ]);
    }

    /**
     * Create a new payment
     */
    public function createPayment(array $paymentData) {
        try {
            $payload = [
                'amount' => $paymentData['amount'],
                'currency' => $paymentData['currency'] ?? 'USD',
                'reference' => $paymentData['reference'],
                'callback_url' => $paymentData['callback_url'],
                'customer_email' => $paymentData['customer_email'] ?? '',
                'customer_name' => $paymentData['customer_name'] ?? '',
                'description' => $paymentData['description'] ?? 'Real Estate Investment',
                'metadata' => $paymentData['metadata'] ?? [],
                'redirect_url' => $paymentData['redirect_url'] ?? null,
                'expires_at' => $paymentData['expires_at'] ?? null
            ];

            // Add blockchain-specific fields if provided
            if (!empty($paymentData['blockchain'])) {
                $payload['blockchain'] = $paymentData['blockchain'];
            }

            $response = $this->client->post('/payments', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            if ($response->getStatusCode() !== 201) {
                throw new Exception('Failed to create payment');
            }

            return [
                'success' => true,
                'payment_id' => $data['id'],
                'reference' => $data['reference'],
                'payment_url' => $data['payment_url'],
                'qr_code' => $data['qr_code'] ?? null,
                'amount' => $data['amount'],
                'currency' => $data['currency'],
                'status' => $data['status'],
                'expires_at' => $data['expires_at'] ?? null
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create AllNetwork payment: " . $e->getMessage());
        }
    }

    /**
     * Get payment details
     */
    public function getPayment($paymentId) {
        try {
            $response = $this->client->get("/payments/{$paymentId}");
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'payment' => $data
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get payment: " . $e->getMessage());
        }
    }

    /**
     * Verify payment status
     */
    public function verifyPayment($reference) {
        try {
            $response = $this->client->get("/payments/verify/{$reference}");
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'status' => $data['status'],
                'amount' => $data['amount'],
                'currency' => $data['currency'],
                'paid_at' => $data['paid_at'] ?? null,
                'transaction_hash' => $data['transaction_hash'] ?? null,
                'blockchain_confirmations' => $data['blockchain_confirmations'] ?? 0
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to verify payment: " . $e->getMessage());
        }
    }

    /**
     * Create cross-chain payment
     */
    public function createCrossChainPayment(array $paymentData) {
        try {
            $payload = [
                'amount' => $paymentData['amount'],
                'source_chain' => $paymentData['source_chain'],
                'target_chain' => $paymentData['target_chain'],
                'source_token' => $paymentData['source_token'],
                'target_token' => $paymentData['target_token'],
                'target_address' => $paymentData['target_address'],
                'reference' => $paymentData['reference'],
                'callback_url' => $paymentData['callback_url'],
                'metadata' => $paymentData['metadata'] ?? []
            ];

            $response = $this->client->post('/cross-chain/payments', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'payment_id' => $data['id'],
                'reference' => $data['reference'],
                'source_address' => $data['source_address'],
                'target_address' => $data['target_address'],
                'amount' => $data['amount'],
                'estimated_target_amount' => $data['estimated_target_amount'],
                'bridge_fee' => $data['bridge_fee'],
                'status' => $data['status'],
                'expires_at' => $data['expires_at'] ?? null
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork cross-chain API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create cross-chain payment: " . $e->getMessage());
        }
    }

    /**
     * Get supported chains
     */
    public function getSupportedChains() {
        try {
            $response = $this->client->get('/chains');
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'chains' => $data
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get supported chains: " . $e->getMessage());
        }
    }

    /**
     * Get supported tokens for a chain
     */
    public function getSupportedTokens($chainId) {
        try {
            $response = $this->client->get("/chains/{$chainId}/tokens");
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'tokens' => $data
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get supported tokens: " . $e->getMessage());
        }
    }

    /**
     * Get exchange rates
     */
    public function getExchangeRates($fromToken, $toToken) {
        try {
            $response = $this->client->get("/exchange-rates/{$fromToken}/{$toToken}");
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'rate' => $data['rate'],
                'from_token' => $data['from_token'],
                'to_token' => $data['to_token'],
                'updated_at' => $data['updated_at']
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get exchange rates: " . $e->getMessage());
        }
    }

    /**
     * Refund payment
     */
    public function refundPayment($paymentId, $reason = '') {
        try {
            $payload = [
                'reason' => $reason
            ];

            $response = $this->client->post("/payments/{$paymentId}/refund", [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'refund_id' => $data['id'],
                'amount' => $data['amount'],
                'currency' => $data['currency'],
                'status' => $data['status'],
                'processed_at' => $data['processed_at'] ?? null
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to refund payment: " . $e->getMessage());
        }
    }

    /**
     * Cancel payment
     */
    public function cancelPayment($paymentId) {
        try {
            $response = $this->client->post("/payments/{$paymentId}/cancel");
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'payment_id' => $data['id'],
                'status' => $data['status'],
                'cancelled_at' => $data['cancelled_at']
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to cancel payment: " . $e->getMessage());
        }
    }

    /**
     * Get payment history
     */
    public function getPaymentHistory(array $filters = []) {
        try {
            $queryParams = [];
            
            if (!empty($filters['status'])) {
                $queryParams['status'] = $filters['status'];
            }
            
            if (!empty($filters['from_date'])) {
                $queryParams['from_date'] = $filters['from_date'];
            }
            
            if (!empty($filters['to_date'])) {
                $queryParams['to_date'] = $filters['to_date'];
            }
            
            if (!empty($filters['limit'])) {
                $queryParams['limit'] = $filters['limit'];
            }
            
            if (!empty($filters['offset'])) {
                $queryParams['offset'] = $filters['offset'];
            }

            $response = $this->client->get('/payments', [
                'query' => $queryParams
            ]);

            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'payments' => $data['data'] ?? [],
                'total' => $data['total'] ?? 0,
                'page' => $data['page'] ?? 1,
                'limit' => $data['limit'] ?? 20
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get payment history: " . $e->getMessage());
        }
    }

    /**
     * Verify webhook signature
     */
    public function verifyWebhookSignature($payload, $signature) {
        if (empty($this->webhookSecret)) {
            return false;
        }

        $expectedSignature = hash_hmac('sha256', $payload, $this->webhookSecret);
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
                'event_type' => $event['type'],
                'event_data' => $event['data'],
                'timestamp' => $event['timestamp']
            ];
        } catch (Exception $e) {
            throw new Exception("Failed to process webhook: " . $e->getMessage());
        }
    }

    /**
     * Get account balance
     */
    public function getAccountBalance() {
        try {
            $response = $this->client->get('/account/balance');
            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'balance' => $data['balance'],
                'currency' => $data['currency'],
                'available_balance' => $data['available_balance'],
                'pending_balance' => $data['pending_balance']
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get account balance: " . $e->getMessage());
        }
    }

    /**
     * Get transaction fees
     */
    public function getTransactionFees($amount, $currency = 'USD') {
        try {
            $response = $this->client->get('/fees', [
                'query' => [
                    'amount' => $amount,
                    'currency' => $currency
                ]
            ]);

            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'processing_fee' => $data['processing_fee'],
                'network_fee' => $data['network_fee'],
                'bridge_fee' => $data['bridge_fee'] ?? 0,
                'total_fee' => $data['total_fee'],
                'fee_percentage' => $data['fee_percentage']
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to get transaction fees: " . $e->getMessage());
        }
    }

    /**
     * Create payment link for recurring payments
     */
    public function createPaymentLink(array $linkData) {
        try {
            $payload = [
                'title' => $linkData['title'],
                'description' => $linkData['description'] ?? '',
                'amount' => $linkData['amount'],
                'currency' => $linkData['currency'] ?? 'USD',
                'recurring' => $linkData['recurring'] ?? false,
                'interval' => $linkData['interval'] ?? 'monthly',
                'max_payments' => $linkData['max_payments'] ?? null,
                'callback_url' => $linkData['callback_url'],
                'success_url' => $linkData['success_url'] ?? null,
                'cancel_url' => $linkData['cancel_url'] ?? null,
                'metadata' => $linkData['metadata'] ?? []
            ];

            $response = $this->client->post('/payment-links', [
                'json' => $payload
            ]);

            $data = json_decode($response->getBody(), true);
            
            return [
                'success' => true,
                'link_id' => $data['id'],
                'link_url' => $data['url'],
                'title' => $data['title'],
                'amount' => $data['amount'],
                'currency' => $data['currency'],
                'status' => $data['status']
            ];
        } catch (RequestException $e) {
            $response = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response';
            throw new Exception("AllNetwork API error: " . $response);
        } catch (Exception $e) {
            throw new Exception("Failed to create payment link: " . $e->getMessage());
        }
    }
}
