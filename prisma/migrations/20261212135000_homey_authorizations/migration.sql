CREATE TABLE `homey_authorizations` (
    `user_id` VARCHAR(191) NOT NULL,
    `browser_hash` VARCHAR(191) NOT NULL,
    `encrypted_code` TEXT NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    PRIMARY KEY (`user_id`),
    INDEX `homey_authorizations_expires_at_idx` (`expires_at`),
    CONSTRAINT `homey_authorizations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
