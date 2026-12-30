ALTER TABLE login_users ADD COLUMN auth_subject TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX login_auth_subject ON login_users(auth_subject) WHERE auth_subject IS NOT NULL;
