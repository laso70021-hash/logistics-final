ALTER TABLE firms ADD COLUMN kind TEXT NOT NULL DEFAULT 'Company';
--> statement-breakpoint
ALTER TABLE firms ADD COLUMN state TEXT NOT NULL DEFAULT 'Active';
--> statement-breakpoint
ALTER TABLE parcels ADD COLUMN detail TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE stock ADD COLUMN detail TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
CREATE TABLE operations (id TEXT PRIMARY KEY,firm TEXT NOT NULL,kind TEXT NOT NULL,actor TEXT NOT NULL,created INTEGER NOT NULL,detail TEXT NOT NULL,status TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX by_firm ON operations(firm,kind);
