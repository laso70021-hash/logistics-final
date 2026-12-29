ALTER TABLE firms ADD COLUMN logo TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE documents (
 firm TEXT NOT NULL, number TEXT NOT NULL, kind TEXT NOT NULL, style TEXT NOT NULL,
 detail TEXT NOT NULL, created INTEGER NOT NULL, actor TEXT NOT NULL,
 PRIMARY KEY(firm,number)
);
--> statement-breakpoint
CREATE INDEX documents_created ON documents(firm,created);
--> statement-breakpoint
CREATE TABLE scan_notes (
 firm TEXT NOT NULL, package TEXT NOT NULL, stamp INTEGER NOT NULL,
 actor TEXT NOT NULL, note TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX scan_lookup ON scan_notes(firm,package,stamp);
