<?php

namespace RealEstate\Models;

use RealEstate\Config\Database;
use PDO;
use Exception;

class User {
    private $db;
    private $table = 'users';

    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }

    public function create(array $data) {
        try {
            $sql = "INSERT INTO {$this->table} (
                wallet_address, email, password_hash, first_name, last_name, 
                phone, country, kyc_status, is_active, email_verified
            ) VALUES (
                :wallet_address, :email, :password_hash, :first_name, :last_name,
                :phone, :country, :kyc_status, :is_active, :email_verified
            )";

            $stmt = $this->db->prepare($sql);
            
            $stmt->bindParam(':wallet_address', $data['wallet_address']);
            $stmt->bindParam(':email', $data['email']);
            $stmt->bindParam(':password_hash', $data['password_hash']);
            $stmt->bindParam(':first_name', $data['first_name']);
            $stmt->bindParam(':last_name', $data['last_name']);
            $stmt->bindParam(':phone', $data['phone']);
            $stmt->bindParam(':country', $data['country']);
            $stmt->bindParam(':kyc_status', $data['kyc_status']);
            $stmt->bindParam(':is_active', $data['is_active'], PDO::PARAM_BOOL);
            $stmt->bindParam(':email_verified', $data['email_verified'], PDO::PARAM_BOOL);

            $stmt->execute();
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            throw new Exception("Failed to create user: " . $e->getMessage());
        }
    }

    public function findByEmail($email) {
        try {
            $sql = "SELECT * FROM {$this->table} WHERE email = :email LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':email', $email);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to find user by email: " . $e->getMessage());
        }
    }

    public function findByWalletAddress($walletAddress) {
        try {
            $sql = "SELECT * FROM {$this->table} WHERE wallet_address = :wallet_address LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':wallet_address', $walletAddress);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to find user by wallet address: " . $e->getMessage());
        }
    }

    public function findById($id) {
        try {
            $sql = "SELECT * FROM {$this->table} WHERE id = :id LIMIT 1";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to find user by ID: " . $e->getMessage());
        }
    }

    public function update($id, array $data) {
        try {
            $fields = [];
            $values = [];

            foreach ($data as $key => $value) {
                $fields[] = "{$key} = :{$key}";
                $values[$key] = $value;
            }

            $sql = "UPDATE {$this->table} SET " . implode(', ', $fields) . " WHERE id = :id";
            $stmt = $this->db->prepare($sql);

            foreach ($values as $key => $value) {
                $stmt->bindValue(":{$key}", $value);
            }
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);

            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update user: " . $e->getMessage());
        }
    }

    public function updateKYCStatus($id, $status, $documents = null) {
        try {
            $sql = "UPDATE {$this->table} SET kyc_status = :kyc_status";
            if ($documents !== null) {
                $sql .= ", kyc_documents = :kyc_documents";
            }
            $sql .= " WHERE id = :id";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':kyc_status', $status);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);

            if ($documents !== null) {
                $documentsJson = json_encode($documents);
                $stmt->bindParam(':kyc_documents', $documentsJson);
            }

            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update KYC status: " . $e->getMessage());
        }
    }

    public function verifyEmail($id) {
        try {
            $sql = "UPDATE {$this->table} SET email_verified = 1 WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to verify email: " . $e->getMessage());
        }
    }

    public function enableTwoFactor($id, $secret) {
        try {
            $sql = "UPDATE {$this->table} SET two_factor_enabled = 1, two_factor_secret = :secret WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':secret', $secret);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to enable two-factor authentication: " . $e->getMessage());
        }
    }

    public function updateLastLogin($id) {
        try {
            $sql = "UPDATE {$this->table} SET last_login = CURRENT_TIMESTAMP WHERE id = :id";
            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (Exception $e) {
            throw new Exception("Failed to update last login: " . $e->getMessage());
        }
    }

    public function getInvestmentSummary($userId) {
        try {
            $sql = "SELECT 
                    COUNT(i.id) as total_investments,
                    COALESCE(SUM(i.token_amount), 0) as total_tokens,
                    COALESCE(SUM(i.fiat_amount), 0) as total_fiat_invested,
                    COUNT(DISTINCT i.property_id) as properties_invested,
                    COALESCE(SUM(CASE WHEN i.status = 'completed' THEN i.fiat_amount ELSE 0 END), 0) as successful_investments
                FROM investments i 
                WHERE i.user_id = :user_id";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetch();
        } catch (Exception $e) {
            throw new Exception("Failed to get investment summary: " . $e->getMessage());
        }
    }

    public function searchUsers($query, $limit = 50, $offset = 0) {
        try {
            $sql = "SELECT id, wallet_address, email, first_name, last_name, kyc_status, is_active, created_at 
                    FROM {$this->table} 
                    WHERE email LIKE :query OR wallet_address LIKE :query OR first_name LIKE :query OR last_name LIKE :query
                    ORDER BY created_at DESC 
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $searchTerm = "%{$query}%";
            $stmt->bindParam(':query', $searchTerm);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetchAll();
        } catch (Exception $e) {
            throw new Exception("Failed to search users: " . $e->getMessage());
        }
    }

    public function getKYCPendingUsers($limit = 50, $offset = 0) {
        try {
            $sql = "SELECT * FROM {$this->table} 
                    WHERE kyc_status = 'pending' AND is_active = 1
                    ORDER BY created_at ASC 
                    LIMIT :limit OFFSET :offset";

            $stmt = $this->db->prepare($sql);
            $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetchAll();
        } catch (Exception $e) {
            throw new Exception("Failed to get KYC pending users: " . $e->getMessage());
        }
    }
}
