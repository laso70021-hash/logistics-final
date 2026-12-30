ALTER TABLE firms ADD COLUMN activation_until_ms INTEGER;
--> statement-breakpoint
ALTER TABLE login_requests ADD COLUMN plan TEXT NOT NULL DEFAULT 'Agent';
--> statement-breakpoint
ALTER TABLE login_requests ADD COLUMN provider_firm TEXT;
