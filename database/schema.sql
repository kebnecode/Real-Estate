-- Real Estate SaaS Platform Database Schema
-- Created for Advanced Decentralized Real-Estate Investment Platform

-- Users Table
CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `wallet_address` varchar(42) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `first_name` varchar(100) DEFAULT NULL,
  `last_name` varchar(100) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `kyc_status` enum('pending','verified','rejected') DEFAULT 'pending',
  `kyc_documents` json DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `email_verified` tinyint(1) DEFAULT 0,
  `two_factor_enabled` tinyint(1) DEFAULT 0,
  `two_factor_secret` varchar(255) DEFAULT NULL,
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_wallet_address_unique` (`wallet_address`),
  UNIQUE KEY `users_email_unique` (`email`),
  KEY `users_kyc_status_index` (`kyc_status`),
  KEY `users_is_active_index` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Properties Table
CREATE TABLE `properties` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `blockchain_property_id` int(11) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text,
  `location` varchar(255) NOT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `property_type` enum('residential','commercial','industrial','mixed') DEFAULT 'residential',
  `total_value` decimal(20,8) NOT NULL,
  `total_tokens` decimal(20,8) NOT NULL,
  `tokens_sold` decimal(20,8) DEFAULT 0,
  `min_investment` decimal(20,8) NOT NULL,
  `max_investment` decimal(20,8) NOT NULL,
  `rental_yield` decimal(5,4) DEFAULT 0,
  `expected_appreciation` decimal(5,4) DEFAULT 0,
  `property_document_hash` varchar(255) DEFAULT NULL,
  `images` json DEFAULT NULL,
  `documents` json DEFAULT NULL,
  `status` enum('pending','active','completed','cancelled') DEFAULT 'pending',
  `featured` tinyint(1) DEFAULT 0,
  `created_by` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `properties_blockchain_property_id_index` (`blockchain_property_id`),
  KEY `properties_status_index` (`status`),
  KEY `properties_featured_index` (`featured`),
  KEY `properties_created_by_index` (`created_by`),
  CONSTRAINT `properties_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Investments Table
CREATE TABLE `investments` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `property_id` bigint(20) UNSIGNED NOT NULL,
  `blockchain_investment_id` int(11) DEFAULT NULL,
  `token_amount` decimal(20,8) NOT NULL,
  `fiat_amount` decimal(20,8) DEFAULT NULL,
  `crypto_amount` decimal(20,8) DEFAULT NULL,
  `crypto_currency` varchar(10) DEFAULT NULL,
  `payment_method` enum('ethereum','erc20','allnetwork','paystack','bank_transfer') DEFAULT 'ethereum',
  `transaction_hash` varchar(255) DEFAULT NULL,
  `transaction_ref` varchar(255) DEFAULT NULL,
  `status` enum('pending','completed','failed','refunded') DEFAULT 'pending',
  `is_withdrawn` tinyint(1) DEFAULT 0,
  `withdrawn_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `investments_user_id_index` (`user_id`),
  KEY `investments_property_id_index` (`property_id`),
  KEY `investments_status_index` (`status`),
  KEY `investments_payment_method_index` (`payment_method`),
  CONSTRAINT `investments_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `investments_property_id_foreign` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Transactions Table
CREATE TABLE `transactions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `type` enum('investment','dividend','withdrawal','refund','fee') NOT NULL,
  `amount` decimal(20,8) NOT NULL,
  `currency` varchar(10) NOT NULL,
  `payment_method` varchar(50) DEFAULT NULL,
  `transaction_hash` varchar(255) DEFAULT NULL,
  `transaction_ref` varchar(255) DEFAULT NULL,
  `blockchain_tx_hash` varchar(255) DEFAULT NULL,
  `status` enum('pending','completed','failed') DEFAULT 'pending',
  `description` text,
  `metadata` json DEFAULT NULL,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `transactions_user_id_index` (`user_id`),
  KEY `transactions_type_index` (`type`),
  KEY `transactions_status_index` (`status`),
  KEY `transactions_created_at_index` (`created_at`),
  CONSTRAINT `transactions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dividends Table
CREATE TABLE `dividends` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `property_id` bigint(20) UNSIGNED NOT NULL,
  `total_amount` decimal(20,8) NOT NULL,
  `currency` varchar(10) NOT NULL,
  `distribution_date` date NOT NULL,
  `blockchain_tx_hash` varchar(255) DEFAULT NULL,
  `status` enum('pending','distributed','failed') DEFAULT 'pending',
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dividends_property_id_index` (`property_id`),
  KEY `dividends_status_index` (`status`),
  CONSTRAINT `dividends_property_id_foreign` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dividend Distributions Table
CREATE TABLE `dividend_distributions` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `dividend_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `property_id` bigint(20) UNSIGNED NOT NULL,
  `token_amount` decimal(20,8) NOT NULL,
  `dividend_amount` decimal(20,8) NOT NULL,
  `currency` varchar(10) NOT NULL,
  `transaction_hash` varchar(255) DEFAULT NULL,
  `status` enum('pending','distributed','failed') DEFAULT 'pending',
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dividend_distributions_dividend_id_index` (`dividend_id`),
  KEY `dividend_distributions_user_id_index` (`user_id`),
  KEY `dividend_distributions_property_id_index` (`property_id`),
  CONSTRAINT `dividend_distributions_dividend_id_foreign` FOREIGN KEY (`dividend_id`) REFERENCES `dividends` (`id`) ON DELETE CASCADE,
  CONSTRAINT `dividend_distributions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `dividend_distributions_property_id_foreign` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payment Methods Table
CREATE TABLE `payment_methods` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `method_type` enum('ethereum','erc20','allnetwork','paystack','bank_transfer') NOT NULL,
  `method_name` varchar(100) NOT NULL,
  `method_details` json DEFAULT NULL,
  `is_default` tinyint(1) DEFAULT 0,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `payment_methods_user_id_index` (`user_id`),
  KEY `payment_methods_method_type_index` (`method_type`),
  CONSTRAINT `payment_methods_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Settings Table
CREATE TABLE `settings` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `key` varchar(255) NOT NULL,
  `value` text,
  `description` text,
  `is_public` tinyint(1) DEFAULT 0,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `settings_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit Logs Table
CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `table_name` varchar(255) DEFAULT NULL,
  `record_id` bigint(20) UNSIGNED DEFAULT NULL,
  `old_values` json DEFAULT NULL,
  `new_values` json DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text,
  `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `audit_logs_user_id_index` (`user_id`),
  KEY `audit_logs_action_index` (`action`),
  KEY `audit_logs_created_at_index` (`created_at`),
  CONSTRAINT `audit_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default settings
INSERT INTO `settings` (`key`, `value`, `description`, `is_public`) VALUES
('platform_fee', '2.5', 'Platform fee percentage', 0),
('min_investment', '100', 'Minimum investment amount in USD', 1),
('max_investment', '100000', 'Maximum investment amount in USD', 1),
('kyc_required', '1', 'KYC verification required', 1),
('maintenance_mode', '0', 'Site maintenance mode', 0),
('ethereum_network', 'sepolia', 'Ethereum network', 0),
('paystack_public_key', '', 'PayStack public key', 0),
('paystack_secret_key', '', 'PayStack secret key', 0),
('allnetwork_api_key', '', 'AllNetwork API key', 0),
('infura_project_id', '', 'Infura project ID', 0);

-- Create indexes for better performance
CREATE INDEX `properties_location_index` ON `properties` (`location`);
CREATE INDEX `properties_property_type_index` ON `properties` (`property_type`);
CREATE INDEX `properties_created_at_index` ON `properties` (`created_at`);
CREATE INDEX `investments_created_at_index` ON `investments` (`created_at`);
CREATE INDEX `dividends_distribution_date_index` ON `dividends` (`distribution_date`);
