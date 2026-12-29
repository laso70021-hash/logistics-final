CREATE TABLE login_users (email TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, salt TEXT NOT NULL, digest TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE TABLE login_sessions (digest TEXT PRIMARY KEY, email TEXT NOT NULL, version INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX login_expiry ON login_sessions(expires);
--> statement-breakpoint
CREATE TABLE login_requests (email TEXT PRIMARY KEY, purpose TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, created INTEGER NOT NULL, code TEXT, expires INTEGER, nonce TEXT UNIQUE NOT NULL);
--> statement-breakpoint
CREATE TABLE login_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX login_limits_expiry ON login_limits(expires);
