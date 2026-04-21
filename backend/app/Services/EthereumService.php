<?php

namespace RealEstate\Services;

use Exception;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;

class EthereumService {
    private $client;
    private $infuraProjectId;
    private $contractAddress;
    private $abi;

    public function __construct() {
        $this->infuraProjectId = $_ENV['INFURA_PROJECT_ID'] ?? '';
        $this->contractAddress = $_ENV['PROPERTY_TOKEN_CONTRACT'] ?? '';
        $this->client = new Client([
            'base_uri' => 'https://sepolia.infura.io/v3/' . $this->infuraProjectId,
            'timeout' => 30,
            'headers' => [
                'Content-Type' => 'application/json'
            ]
        ]);

        // Property Token ABI (simplified version)
        $this->abi = [
            [
                "constant" => true,
                "inputs" => [],
                "name" => "name",
                "outputs" => [["name" => "", "type" => "string"]],
                "payable" => false,
                "stateMutability" => "view",
                "type" => "function"
            ],
            [
                "constant" => true,
                "inputs" => [],
                "name" => "totalSupply",
                "outputs" => [["name" => "", "type" => "uint256"]],
                "payable" => false,
                "stateMutability" => "view",
                "type" => "function"
            ],
            [
                "constant" => true,
                "inputs" => [["name" => "_owner", "type" => "address"]],
                "name" => "balanceOf",
                "outputs" => [["name" => "balance", "type" => "uint256"]],
                "payable" => false,
                "stateMutability" => "view",
                "type" => "function"
            ],
            [
                "constant" => false,
                "inputs" => [
                    ["name" => "_propertyId", "type" => "uint256"],
                    ["name" => "_tokenAmount", "type" => "uint256"]
                ],
                "name" => "invest",
                "outputs" => [],
                "payable" => true,
                "stateMutability" => "payable",
                "type" => "function"
            ],
            [
                "constant" => true,
                "inputs" => [["name" => "_propertyId", "type" => "uint256"]],
                "name" => "getProperty",
                "outputs" => [
                    ["name" => "name", "type" => "string"],
                    ["name" => "location", "type" => "string"],
                    ["name" => "totalValue", "type" => "uint256"],
                    ["name" => "totalTokens", "type" => "uint256"],
                    ["name" => "tokensSold", "type" => "uint256"],
                    ["name" => "minInvestment", "type" => "uint256"],
                    ["name" => "maxInvestment", "type" => "uint256"],
                    ["name" => "rentalYield", "type" => "uint256"],
                    ["name" => "isActive", "type" => "bool"],
                    ["name" => "creator", "type" => "address"],
                    ["name" => "createdAt", "type" => "uint256"],
                    ["name" => "propertyDocumentHash", "type" => "string"]
                ],
                "payable" => false,
                "stateMutability" => "view",
                "type" => "function"
            ]
        ];
    }

    /**
     * Get current ETH price in USD
     */
    public function getEthPrice() {
        try {
            $client = new Client();
            $response = $client->get('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd');
            $data = json_decode($response->getBody(), true);
            return $data['ethereum']['usd'] ?? 0;
        } catch (Exception $e) {
            throw new Exception("Failed to get ETH price: " . $e->getMessage());
        }
    }

    /**
     * Convert USD to ETH
     */
    public function usdToEth($usdAmount) {
        $ethPrice = $this->getEthPrice();
        if ($ethPrice <= 0) {
            throw new Exception("Invalid ETH price");
        }
        return $usdAmount / $ethPrice;
    }

    /**
     * Convert ETH to USD
     */
    public function ethToUsd($ethAmount) {
        $ethPrice = $this->getEthPrice();
        return $ethAmount * $ethPrice;
    }

    /**
     * Get transaction details
     */
    public function getTransaction($txHash) {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_getTransactionByHash',
                    'params' => [$txHash],
                    'id' => 1
                ]
            ]);

            $data = json_decode($response->getBody(), true);
            return $data['result'] ?? null;
        } catch (Exception $e) {
            throw new Exception("Failed to get transaction: " . $e->getMessage());
        }
    }

    /**
     * Get transaction receipt
     */
    public function getTransactionReceipt($txHash) {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_getTransactionReceipt',
                    'params' => [$txHash],
                    'id' => 1
                ]
            ]);

            $data = json_decode($response->getBody(), true);
            return $data['result'] ?? null;
        } catch (Exception $e) {
            throw new Exception("Failed to get transaction receipt: " . $e->getMessage());
        }
    }

    /**
     * Verify transaction
     */
    public function verifyTransaction($txHash, $expectedData = []) {
        try {
            $transaction = $this->getTransaction($txHash);
            $receipt = $this->getTransactionReceipt($txHash);

            if (!$transaction || !$receipt) {
                return ['valid' => false, 'message' => 'Transaction not found'];
            }

            if ($receipt['status'] !== '0x1') {
                return ['valid' => false, 'message' => 'Transaction failed'];
            }

            // Verify contract address if provided
            if (!empty($expectedData['contract_address'])) {
                if (strtolower($transaction['to']) !== strtolower($expectedData['contract_address'])) {
                    return ['valid' => false, 'message' => 'Invalid contract address'];
                }
            }

            // Verify value if provided
            if (!empty($expectedData['value'])) {
                $value = hexdec($transaction['value']);
                if ($value < $expectedData['value']) {
                    return ['valid' => false, 'message' => 'Insufficient amount'];
                }
            }

            // Verify sender if provided
            if (!empty($expectedData['from'])) {
                if (strtolower($transaction['from']) !== strtolower($expectedData['from'])) {
                    return ['valid' => false, 'message' => 'Invalid sender'];
                }
            }

            return [
                'valid' => true,
                'transaction' => $transaction,
                'receipt' => $receipt,
                'message' => 'Transaction verified successfully'
            ];
        } catch (Exception $e) {
            return ['valid' => false, 'message' => $e->getMessage()];
        }
    }

    /**
     * Get wallet balance
     */
    public function getBalance($address) {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_getBalance',
                    'params' => [$address, 'latest'],
                    'id' => 1
                ]
            ]);

            $data = json_decode($response->getBody(), true);
            $balance = $data['result'] ?? '0x0';
            
            // Convert from wei to ETH
            return hexdec($balance) / 1e18;
        } catch (Exception $e) {
            throw new Exception("Failed to get balance: " . $e->getMessage());
        }
    }

    /**
     * Get token balance
     */
    public function getTokenBalance($address, $tokenAddress = null) {
        try {
            $tokenAddress = $tokenAddress ?? $this->contractAddress;
            
            $data = $this->encodeFunctionCall('balanceOf', [$address]);
            
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_call',
                    'params' => [
                        [
                            'to' => $tokenAddress,
                            'data' => $data
                        ],
                        'latest'
                    ],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            $balance = $result['result'] ?? '0x0';
            
            // Convert from wei
            return hexdec($balance) / 1e18;
        } catch (Exception $e) {
            throw new Exception("Failed to get token balance: " . $e->getMessage());
        }
    }

    /**
     * Call contract function
     */
    public function callContractFunction($functionName, $parameters = [], $tokenAddress = null) {
        try {
            $tokenAddress = $tokenAddress ?? $this->contractAddress;
            $data = $this->encodeFunctionCall($functionName, $parameters);
            
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_call',
                    'params' => [
                        [
                            'to' => $tokenAddress,
                            'data' => $data
                        ],
                        'latest'
                    ],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            return $this->decodeFunctionOutput($functionName, $result['result'] ?? '0x');
        } catch (Exception $e) {
            throw new Exception("Failed to call contract function: " . $e->getMessage());
        }
    }

    /**
     * Get property details from blockchain
     */
    public function getProperty($propertyId) {
        try {
            $result = $this->callContractFunction('getProperty', [$propertyId]);
            return $result;
        } catch (Exception $e) {
            throw new Exception("Failed to get property: " . $e->getMessage());
        }
    }

    /**
     * Get investor properties
     */
    public function getInvestorProperties($address) {
        try {
            $result = $this->callContractFunction('getInvestorProperties', [$address]);
            return $result;
        } catch (Exception $e) {
            throw new Exception("Failed to get investor properties: " . $e->getMessage());
        }
    }

    /**
     * Estimate gas for transaction
     */
    public function estimateGas($from, $to, $data = '0x') {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_estimateGas',
                    'params' => [
                        [
                            'from' => $from,
                            'to' => $to,
                            'data' => $data
                        ]
                    ],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            return hexdec($result['result'] ?? '0x5208');
        } catch (Exception $e) {
            throw new Exception("Failed to estimate gas: " . $e->getMessage());
        }
    }

    /**
     * Get current gas price
     */
    public function getGasPrice() {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_gasPrice',
                    'params' => [],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            $gasPrice = hexdec($result['result'] ?? '0x0');
            
            return $gasPrice / 1e9; // Convert to Gwei
        } catch (Exception $e) {
            throw new Exception("Failed to get gas price: " . $e->getMessage());
        }
    }

    /**
     * Get block number
     */
    public function getBlockNumber() {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_blockNumber',
                    'params' => [],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            return hexdec($result['result'] ?? '0x0');
        } catch (Exception $e) {
            throw new Exception("Failed to get block number: " . $e->getMessage());
        }
    }

    /**
     * Encode function call
     */
    private function encodeFunctionCall($functionName, $parameters) {
        // Find function in ABI
        $function = null;
        foreach ($this->abi as $item) {
            if ($item['name'] === $functionName && $item['type'] === 'function') {
                $function = $item;
                break;
            }
        }

        if (!$function) {
            throw new Exception("Function {$functionName} not found in ABI");
        }

        // Create function signature
        $inputTypes = array_map(function($input) {
            return $input['type'];
        }, $function['inputs']);

        $functionSignature = $functionName . '(' . implode(',', $inputTypes) . ')';
        $functionHash = '0x' . substr(keccak256($functionSignature), 0, 8);

        // Encode parameters
        $encodedParams = $this->encodeParameters($parameters, $inputTypes);

        return $functionHash . $encodedParams;
    }

    /**
     * Encode parameters
     */
    private function encodeParameters($parameters, $types) {
        // This is a simplified implementation
        // In production, use a proper ABI encoding library
        $encoded = '';
        
        foreach ($parameters as $index => $param) {
            $type = $types[$index];
            
            if ($type === 'uint256') {
                $value = is_numeric($param) ? $param : hexdec($param);
                $encoded .= str_pad(dechex($value), 64, '0', STR_PAD_LEFT);
            } elseif ($type === 'address') {
                $encoded .= str_pad(substr($param, 2), 64, '0', STR_PAD_LEFT);
            } elseif ($type === 'string') {
                $hash = keccak256($param);
                $encoded .= substr($hash, 2);
            }
        }
        
        return $encoded;
    }

    /**
     * Decode function output
     */
    private function decodeFunctionOutput($functionName, $output) {
        // This is a simplified implementation
        // In production, use a proper ABI decoding library
        
        if ($functionName === 'balanceOf') {
            return hexdec($output) / 1e18;
        } elseif ($functionName === 'totalSupply') {
            return hexdec($output) / 1e18;
        }
        
        return $output;
    }

    /**
     * Get network information
     */
    public function getNetworkInfo() {
        try {
            $response = $this->client->post('', [
                'json' => [
                    'jsonrpc' => '2.0',
                    'method' => 'eth_chainId',
                    'params' => [],
                    'id' => 1
                ]
            ]);

            $result = json_decode($response->getBody(), true);
            $chainId = hexdec($result['result'] ?? '0x0');

            $networks = [
                1 => 'Mainnet',
                3 => 'Ropsten',
                4 => 'Rinkeby',
                5 => 'Goerli',
                11155111 => 'Sepolia'
            ];

            return [
                'chain_id' => $chainId,
                'network_name' => $networks[$chainId] ?? 'Unknown',
                'is_testnet' => $chainId !== 1
            ];
        } catch (Exception $e) {
            throw new Exception("Failed to get network info: " . $e->getMessage());
        }
    }
}

// Helper function for keccak256 (simplified)
if (!function_exists('keccak256')) {
    function keccak256($data) {
        // This is a placeholder - in production, use a proper keccak256 implementation
        return hash('sha256', $data);
    }
}
