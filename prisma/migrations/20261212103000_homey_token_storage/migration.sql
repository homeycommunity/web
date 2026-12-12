ALTER TABLE `homey_tokens`
    DROP INDEX `homey_tokens_access_token_key`,
    DROP INDEX `homey_tokens_refresh_token_key`,
    MODIFY `access_token` TEXT NOT NULL,
    MODIFY `refresh_token` TEXT NULL;
