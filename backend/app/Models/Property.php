<?php

namespace RealEstate\Models;

use RealEstate\Config\Database;
use PDO;
use Exception;

class Property {
    private $db;
    private $table = 'properties';

    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }

    public function create(array $data) {
        try {
            $sql = "INSERT INTO {$this->table} (
                blockchain_property_id, title, description, location, latitude, longitude,
                property_type, total_value, total_tokens, min_investment, max_investment,
                rental_yield, expected_appreciation, property_document_hash, images, documents,
                status, featured, created_by
            ) VALUES (
                :blockchain_property_id, :title, :description, :location, :latitude, :longitude,
                :property_type, :total_value, :total_tokens, :min_investment, :max_investment,
                :rental_yield, :expected_appreciation, :property_document_hash, :images, :documents,
                :status, :featured, :created_by
            )";

            $stmt = $this->db->prepare($sql);
            
            $stmt->bindParam(':blockchain_property_id', $data['blockchain_property_id']);
            $stmt->bindParam(':title', $data['title']);
            $stmt->bindParam(':description', $data['description']);
            $stmt->bindParam(':location', $data['location']);
            $stmt->bindParam(':latitude', $data['latitude']);
            $stmt->bindParam(':longitude', $data['longitude']);
            $stmt->bindParam(':property_type', $data['property_type']);
            $stmt->bindParam(':total_value', $data['total_value']);
            $stmt->bindParam(':total_tokens', $data['total_tokens']);
            $stmt->bindParam(':min_investment', $data['min_investment']);
            $stmt->bindParam(':max_investment', $data['max_investment']);
            $stmt->bindParam(':rental_yield', $data['rental_yield']);
            $stmt->bindParam(':expected_appreciation', $data['expected_appreciation']);
            $stmt->bindParam(':property_document_hash', $data['property_document_hash']);
            
            $imagesJson = json_encode($data['images'] ?? []);
            $stmt->bindParam(':images', $imagesJson);
            
            $documentsJson = json_encode($data['documents'] ?? []);
            $stmt->bindParam(':documents', $documentsJson);
            
            $stmt->bindParam(':status', $data['status']);
            $stmt->bindParam(':featured', $data['featured'], PDO::PARAM_BOOL);
            $stmt->bindParam(':created_by', $data['created_by']);

            $stmt->execute();
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            throw new Exception("Failed to create property: " . $e->getMessage());
        }
    }

    public function findById($id) {
        try {
            $sql = "SELECT p.*, u.first_name, u.last_name, u.email as creator_email
                    FROM {$this->table} p
                    LEFT JOIN users u ON p.created_by = u.id
                    WHERE p.id = :id LIMIT 1";
            
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            $stmt->execute();
            
            $property = $stmt->fetch();
            if ($property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }
            
            return $property;
        } catch (Exception $e) {
            throw new Exception("Failed to find property by ID: " . $e->getMessage());
        }
    }

    public function findByBlockchainId($blockchainId) {
        try {
            $sql = "SELECT * FROM {$this->table} WHERE blockchain_property_id = :blockchain_property_id LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':blockchain_property_id', $blockchainId);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to find property by blockchain ID: " . $e->getMessage());
        }
    }

    public function getAll($limit = 50, $offset = 0, $status = 'active') {
        try {
            $sql = "SELECT p.*, u.first_name, u.last_name
                    FROM {$this->table} p
                    LEFT JOIN users u ON p.created_by = u.id
                    WHERE p.status = :status
                    ORDER BY p.featured DESC, p.created_at DESC
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':status', $status);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();

            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }

            return $properties;
        } catch (Exception $e) {
            throw new Exception("Failed to get properties: " . $e->getMessage());
        }
    }

    public function getFeatured($limit = 10) {
        try {
            $sql = "SELECT * FROM {$this->table} 
                    WHERE featured = 1 AND status = 'active'
                    ORDER BY created_at DESC 
                    LIMIT :limit";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->execute();

            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }

            return $properties;
        } catch (Exception $e) {
            throw new Exception("Failed to get featured properties: " . $e->getMessage());
        }
    }

    public function getByType($propertyType, $limit = 20, $offset = 0) {
        try {
            $sql = "SELECT * FROM {$this->table} 
                    WHERE property_type = :property_type AND status = 'active'
                    ORDER BY created_at DESC 
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':property_type', $propertyType);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();

            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }

            return $properties;
        } catch (Exception $e) {
            throw new Exception("Failed to get properties by type: " . $e->getMessage());
        }
    }

    public function search($query, $filters = [], $limit = 50, $offset = 0) {
        try {
            $sql = "SELECT p.*, u.first_name, u.last_name
                    FROM {$this->table} p
                    LEFT JOIN users u ON p.created_by = u.id
                    WHERE p.status = 'active' AND (
                        p.title LIKE :query OR 
                        p.description LIKE :query OR 
                        p.location LIKE :query
                    )";

            $params = [':query' => "%{$query}%"];

            if (!empty($filters['property_type'])) {
                $sql .= " AND p.property_type = :property_type";
                $params[':property_type'] = $filters['property_type'];
            }

            if (!empty($filters['min_value'])) {
                $sql .= " AND p.total_value >= :min_value";
                $params[':min_value'] = $filters['min_value'];
            }

            if (!empty($filters['max_value'])) {
                $sql .= " AND p.total_value <= :max_value";
                $params[':max_value'] = $filters['max_value'];
            }

            if (!empty($filters['min_rental_yield'])) {
                $sql .= " AND p.rental_yield >= :min_rental_yield";
                $params[':min_rental_yield'] = $filters['min_rental_yield'];
            }

            if (isset($filters['featured'])) {
                $sql .= " AND p.featured = :featured";
                $params[':featured'] = $filters['featured'];
            }

            $sql .= " ORDER BY p.featured DESC, p.created_at DESC LIMIT :limit OFFSET :offset";
            $params[':limit'] = $limit;
            $params[':offset'] = $offset;

            $stmt = $this->db->prepare($sql);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value);
            }
            $stmt->execute();

            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }

            return $properties;
        } catch (Exception $e) {
            throw new Exception("Failed to search properties: " . $e->getMessage());
        }
    }

    public function update($id, array $data) {
        try {
            $fields = [];
            $values = [':id' => $id];

            foreach ($data as $key => $value) {
                if (in_array($key, ['images', 'documents'])) {
                    $fields[] = "{$key} = :{$key}";
                    $values[":{$key}"] = json_encode($value);
                } else {
                    $fields[] = "{$key} = :{$key}";
                    $values[":{$key}"] = $value;
                }
            }

            $sql = "UPDATE {$this->table} SET " . implode(', ', $fields) . " WHERE id = :id";
            $stmt = $this->db->prepare($sql);

            foreach ($values as $key => $value) {
                $stmt->bindValue($key, $value);
            }

            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update property: " . $e->getMessage());
        }
    }

    public function updateTokensSold($id, $tokensSold) {
        try {
            $sql = "UPDATE {$this->table} SET tokens_sold = :tokens_sold WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':tokens_sold', $tokensSold);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update tokens sold: " . $e->getMessage());
        }
    }

    public function updateStatus($id, $status) {
        try {
            $sql = "UPDATE {$this->table} SET status = :status WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':status', $status);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update property status: " . $e->getMessage());
        }
    }

    public function toggleFeatured($id) {
        try {
            $sql = "UPDATE {$this->table} SET featured = NOT featured WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to toggle featured status: " . $e->getMessage());
        }
    }

    public function getInvestmentStats($propertyId) {
        try {
            $sql = "SELECT 
                    COUNT(i.id) as total_investors,
                    COALESCE(SUM(i.token_amount), 0) as total_tokens_sold,
                    COALESCE(SUM(i.fiat_amount), 0) as total_fiat_raised,
                    COALESCE(AVG(i.fiat_amount), 0) as average_investment,
                    (SELECT COUNT(*) FROM investments WHERE property_id = :property_id AND status = 'completed') as successful_investments
                FROM investments i 
                WHERE i.property_id = :property_id";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':property_id', $propertyId, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to get investment stats: " . $e->getMessage());
        }
    }

    public function getInvestors($propertyId, $limit = 50, $offset = 0) {
        try {
            $sql = "SELECT u.id, u.wallet_address, u.email, u.first_name, u.last_name,
                    i.token_amount, i.fiat_amount, i.created_at as investment_date
                    FROM investments i
                    INNER JOIN users u ON i.user_id = u.id
                    WHERE i.property_id = :property_id AND i.status = 'completed'
                    ORDER BY i.created_at DESC
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':property_id', $propertyId, PDO::PARAM_INT);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetchAll();
        } catch (Exception $e) {
            throw new Exception("Failed to get property investors: " . $e->getMessage());
        }
    }

    public function getPropertiesByCreator($creatorId, $limit = 20, $offset = 0) {
        try {
            $sql = "SELECT * FROM {$this->table} 
                    WHERE created_by = :created_by
                    ORDER BY created_at DESC 
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':created_by', $creatorId, PDO::PARAM_INT);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();

            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['images'] = json_decode($property['images'] ?? '[]', true);
                $property['documents'] = json_decode($property['documents'] ?? '[]', true);
            }

            return $properties;
        } catch (Exception $e) {
            throw new Exception("Failed to get properties by creator: " . $e->getMessage());
        }
    }
}
