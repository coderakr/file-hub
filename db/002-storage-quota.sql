-- Lower existing account quotas without deleting files or increasing smaller limits.
UPDATE filehub.users SET quota = 104857600 WHERE quota > 104857600;
