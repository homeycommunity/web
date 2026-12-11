CREATE TABLE `dashboards` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `homey_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `device_ids` JSON NOT NULL,
    PRIMARY KEY (`id`),
    INDEX `dashboards_user_id_idx` (`user_id`),
    CONSTRAINT `dashboards_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
