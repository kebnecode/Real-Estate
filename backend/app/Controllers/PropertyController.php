<?php

namespace RealEstate\Controllers;

use RealEstate\Models\Property;
use RealEstate\Models\Investment;
use RealEstate\Controllers\BaseController;

class PropertyController extends BaseController {
    private $propertyModel;
    private $investmentModel;

    public function __construct() {
        parent::__construct();
        $this->propertyModel = new Property();
        $this->investmentModel = new Investment();
    }

    public function index() {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 12;
            $offset = ($page - 1) * $limit;
            $propertyType = $_GET['type'] ?? null;
            $search = $_GET['search'] ?? null;

            if ($propertyType) {
                $properties = $this->propertyModel->getByType($propertyType, $limit, $offset);
            } elseif ($search) {
                $filters = [];
                if (!empty($_GET['property_type'])) $filters['property_type'] = $_GET['property_type'];
                if (!empty($_GET['min_value'])) $filters['min_value'] = $_GET['min_value'];
                if (!empty($_GET['max_value'])) $filters['max_value'] = $_GET['max_value'];
                if (!empty($_GET['min_rental_yield'])) $filters['min_rental_yield'] = $_GET['min_rental_yield'];
                if (isset($_GET['featured'])) $filters['featured'] = $_GET['featured'];
                
                $properties = $this->propertyModel->search($search, $filters, $limit, $offset);
            } else {
                $properties = $this->propertyModel->getAll($limit, $offset);
            }

            $featuredProperties = $this->propertyModel->getFeatured(6);

            $this->jsonResponse([
                'success' => true,
                'data' => [
                    'properties' => $properties,
                    'featured' => $featuredProperties,
                    'pagination' => [
                        'page' => $page,
                        'limit' => $limit,
                        'total' => count($properties)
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

    public function show($id) {
        try {
            $property = $this->propertyModel->findById($id);
            
            if (!$property) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Property not found'
                ], 404);
                return;
            }

            $investmentStats = $this->propertyModel->getInvestmentStats($id);
            $investors = $this->propertyModel->getInvestors($id, 10);

            $this->jsonResponse([
                'success' => true,
                'data' => [
                    'property' => $property,
                    'investment_stats' => $investmentStats,
                    'recent_investors' => $investors
                ]
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function store() {
        try {
            $this->validate([
                'title' => 'required|string|max:255',
                'description' => 'required|string',
                'location' => 'required|string|max:255',
                'property_type' => 'required|in:residential,commercial,industrial,mixed',
                'total_value' => 'required|numeric|min:0',
                'total_tokens' => 'required|numeric|min:1',
                'min_investment' => 'required|numeric|min:0',
                'max_investment' => 'required|numeric|min:0',
                'rental_yield' => 'required|numeric|min:0|max:100',
                'expected_appreciation' => 'required|numeric|min:0|max:100'
            ]);

            $data = [
                'blockchain_property_id' => $_POST['blockchain_property_id'] ?? null,
                'title' => $_POST['title'],
                'description' => $_POST['description'],
                'location' => $_POST['location'],
                'latitude' => $_POST['latitude'] ?? null,
                'longitude' => $_POST['longitude'] ?? null,
                'property_type' => $_POST['property_type'],
                'total_value' => $_POST['total_value'],
                'total_tokens' => $_POST['total_tokens'],
                'min_investment' => $_POST['min_investment'],
                'max_investment' => $_POST['max_investment'],
                'rental_yield' => $_POST['rental_yield'],
                'expected_appreciation' => $_POST['expected_appreciation'],
                'property_document_hash' => $_POST['property_document_hash'] ?? null,
                'images' => $this->handleFileUploads('images', 'properties'),
                'documents' => $this->handleFileUploads('documents', 'documents'),
                'status' => 'pending',
                'featured' => 0,
                'created_by' => $this->getCurrentUserId()
            ];

            $propertyId = $this->propertyModel->create($data);

            $this->jsonResponse([
                'success' => true,
                'message' => 'Property created successfully',
                'data' => ['property_id' => $propertyId]
            ], 201);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function update($id) {
        try {
            $property = $this->propertyModel->findById($id);
            
            if (!$property) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Property not found'
                ], 404);
                return;
            }

            if (!$this->isOwner($property['created_by']) && !$this->isAdmin()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $data = [];
            $allowedFields = ['title', 'description', 'location', 'latitude', 'longitude', 
                             'property_type', 'total_value', 'total_tokens', 'min_investment', 
                             'max_investment', 'rental_yield', 'expected_appreciation', 
                             'property_document_hash'];

            foreach ($allowedFields as $field) {
                if (isset($_POST[$field])) {
                    $data[$field] = $_POST[$field];
                }
            }

            if (isset($_FILES['images'])) {
                $data['images'] = $this->handleFileUploads('images', 'properties');
            }

            if (isset($_FILES['documents'])) {
                $data['documents'] = $this->handleFileUploads('documents', 'documents');
            }

            $this->propertyModel->update($id, $data);

            $this->jsonResponse([
                'success' => true,
                'message' => 'Property updated successfully'
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function destroy($id) {
        try {
            $property = $this->propertyModel->findById($id);
            
            if (!$property) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Property not found'
                ], 404);
                return;
            }

            if (!$this->isOwner($property['created_by']) && !$this->isAdmin()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $this->propertyModel->updateStatus($id, 'cancelled');

            $this->jsonResponse([
                'success' => true,
                'message' => 'Property deleted successfully'
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function featured() {
        try {
            $properties = $this->propertyModel->getFeatured(10);

            $this->jsonResponse([
                'success' => true,
                'data' => $properties
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function invest($id) {
        try {
            $property = $this->propertyModel->findById($id);
            
            if (!$property) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Property not found'
                ], 404);
                return;
            }

            if ($property['status'] !== 'active') {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Property is not available for investment'
                ], 400);
                return;
            }

            $this->validate([
                'token_amount' => 'required|numeric|min:' . $property['min_investment'],
                'payment_method' => 'required|in:ethereum,erc20,allnetwork,paystack,bank_transfer'
            ]);

            $userId = $this->getCurrentUserId();
            $tokenAmount = $_POST['token_amount'];
            $paymentMethod = $_POST['payment_method'];

            $fiatAmount = ($tokenAmount * $property['total_value']) / $property['total_tokens'];

            $investmentData = [
                'user_id' => $userId,
                'property_id' => $id,
                'blockchain_investment_id' => $_POST['blockchain_investment_id'] ?? null,
                'token_amount' => $tokenAmount,
                'fiat_amount' => $fiatAmount,
                'crypto_amount' => $_POST['crypto_amount'] ?? null,
                'crypto_currency' => $_POST['crypto_currency'] ?? null,
                'payment_method' => $paymentMethod,
                'transaction_hash' => $_POST['transaction_hash'] ?? null,
                'transaction_ref' => $_POST['transaction_ref'] ?? null,
                'status' => 'pending'
            ];

            $investmentId = $this->investmentModel->create($investmentData);

            $this->jsonResponse([
                'success' => true,
                'message' => 'Investment initiated successfully',
                'data' => [
                    'investment_id' => $investmentId,
                    'fiat_amount' => $fiatAmount,
                    'token_amount' => $tokenAmount
                ]
            ], 201);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function investments($id) {
        try {
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 20;
            $offset = ($page - 1) * $limit;

            $investors = $this->propertyModel->getInvestors($id, $limit, $offset);
            $stats = $this->propertyModel->getInvestmentStats($id);

            $this->jsonResponse([
                'success' => true,
                'data' => [
                    'investors' => $investors,
                    'stats' => $stats,
                    'pagination' => [
                        'page' => $page,
                        'limit' => $limit,
                        'total' => count($investors)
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

    public function myProperties() {
        try {
            $userId = $this->getCurrentUserId();
            $page = $_GET['page'] ?? 1;
            $limit = $_GET['limit'] ?? 10;
            $offset = ($page - 1) * $limit;

            $properties = $this->propertyModel->getPropertiesByCreator($userId, $limit, $offset);

            $this->jsonResponse([
                'success' => true,
                'data' => [
                    'properties' => $properties,
                    'pagination' => [
                        'page' => $page,
                        'limit' => $limit,
                        'total' => count($properties)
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

    public function toggleFeatured($id) {
        try {
            if (!$this->isAdmin()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $this->propertyModel->toggleFeatured($id);

            $this->jsonResponse([
                'success' => true,
                'message' => 'Featured status updated successfully'
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function updateStatus($id) {
        try {
            if (!$this->isAdmin()) {
                $this->jsonResponse([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
                return;
            }

            $this->validate([
                'status' => 'required|in:pending,active,completed,cancelled'
            ]);

            $status = $_POST['status'];
            $this->propertyModel->updateStatus($id, $status);

            $this->jsonResponse([
                'success' => true,
                'message' => 'Property status updated successfully'
            ]);
        } catch (Exception $e) {
            $this->jsonResponse([
                'success' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
