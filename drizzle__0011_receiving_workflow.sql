CREATE TABLE receiving_requests (
 id TEXT PRIMARY KEY,
 firm TEXT NOT NULL,
 number TEXT NOT NULL,
 submitted_by TEXT NOT NULL,
 submitted_email TEXT NOT NULL,
 warehouse TEXT NOT NULL,
 status TEXT NOT NULL,
 created INTEGER NOT NULL,
 updated INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 inspection_id TEXT NOT NULL DEFAULT '',
 detail TEXT NOT NULL,
 UNIQUE(firm, number),
 UNIQUE(firm, id)
);
--> statement-breakpoint
CREATE INDEX receiving_requests_queue ON receiving_requests(firm, status, created);
--> statement-breakpoint
CREATE TABLE receiving_request_items (
 firm TEXT NOT NULL,
 request_id TEXT NOT NULL,
 package_id TEXT NOT NULL,
 expected_quantity INTEGER NOT NULL,
 expected_weight REAL NOT NULL,
 expected_detail TEXT NOT NULL,
 actual_quantity INTEGER,
 accepted_quantity INTEGER,
 actual_weight REAL,
 actual_detail TEXT NOT NULL DEFAULT '{}',
 status TEXT NOT NULL DEFAULT 'Pending Warehouse Verification',
 PRIMARY KEY(firm, request_id, package_id),
 UNIQUE(firm, package_id),
 FOREIGN KEY(firm, request_id) REFERENCES receiving_requests(firm, id)
);
--> statement-breakpoint
CREATE INDEX receiving_items_package ON receiving_request_items(firm, package_id);
--> statement-breakpoint
CREATE TABLE warehouse_inspections (
 id TEXT PRIMARY KEY,
 firm TEXT NOT NULL,
 request_id TEXT NOT NULL,
 version INTEGER NOT NULL,
 verifier_email TEXT NOT NULL,
 verified_at INTEGER NOT NULL,
 status TEXT NOT NULL,
 comments TEXT NOT NULL,
 signature_hash TEXT NOT NULL,
 grn TEXT NOT NULL,
 detail TEXT NOT NULL,
 UNIQUE(firm, request_id, version),
 UNIQUE(firm, id),
 FOREIGN KEY(firm, request_id) REFERENCES receiving_requests(firm, id)
);
--> statement-breakpoint
CREATE TABLE warehouse_inspection_items (
 firm TEXT NOT NULL,
 inspection_id TEXT NOT NULL,
 package_id TEXT NOT NULL,
 expected_quantity INTEGER NOT NULL,
 actual_quantity INTEGER NOT NULL,
 accepted_quantity INTEGER NOT NULL,
 expected_weight REAL NOT NULL,
 actual_weight REAL NOT NULL,
 actual_detail TEXT NOT NULL,
 discrepancy TEXT NOT NULL,
 PRIMARY KEY(firm, inspection_id, package_id),
 FOREIGN KEY(firm, inspection_id) REFERENCES warehouse_inspections(firm, id)
);
--> statement-breakpoint
CREATE TABLE receiving_signatures (
 id TEXT PRIMARY KEY,
 firm TEXT NOT NULL,
 request_id TEXT NOT NULL,
 inspection_id TEXT NOT NULL,
 signer_email TEXT NOT NULL,
 signer_name TEXT NOT NULL,
 signature_data TEXT NOT NULL,
 integrity_hash TEXT NOT NULL,
 signed_at INTEGER NOT NULL,
 UNIQUE(firm, inspection_id),
 FOREIGN KEY(firm, request_id) REFERENCES receiving_requests(firm, id),
 FOREIGN KEY(firm, inspection_id) REFERENCES warehouse_inspections(firm, id)
);
--> statement-breakpoint
CREATE TABLE package_assignments (
 id TEXT PRIMARY KEY,
 firm TEXT NOT NULL,
 package_id TEXT NOT NULL,
 request_id TEXT NOT NULL,
 bin TEXT NOT NULL,
 weight REAL NOT NULL,
 volume REAL NOT NULL,
 assigned_by TEXT NOT NULL,
 assigned_at INTEGER NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 UNIQUE(firm, package_id),
 FOREIGN KEY(firm, request_id, package_id) REFERENCES receiving_request_items(firm, request_id, package_id)
);
--> statement-breakpoint
CREATE INDEX assignments_bin ON package_assignments(firm, bin);
--> statement-breakpoint
CREATE TABLE bin_capacities (
 firm TEXT NOT NULL,
 bin TEXT NOT NULL,
 package_capacity INTEGER NOT NULL DEFAULT 5,
 weight_capacity REAL NOT NULL DEFAULT 100,
 volume_capacity REAL NOT NULL DEFAULT 1,
 packages INTEGER NOT NULL DEFAULT 0,
 weight REAL NOT NULL DEFAULT 0,
 volume REAL NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL DEFAULT 'Available',
 PRIMARY KEY(firm, bin)
);
--> statement-breakpoint
ALTER TABLE bin_cards ADD COLUMN weight_capacity REAL NOT NULL DEFAULT 100;
--> statement-breakpoint
ALTER TABLE bin_cards ADD COLUMN package_capacity INTEGER NOT NULL DEFAULT 5;
--> statement-breakpoint
ALTER TABLE bin_cards ADD COLUMN volume_capacity REAL NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE bin_cards ADD COLUMN status TEXT NOT NULL DEFAULT 'Available';
--> statement-breakpoint
CREATE TABLE notifications (
 id TEXT PRIMARY KEY,
 firm TEXT NOT NULL,
 recipient TEXT NOT NULL,
 kind TEXT NOT NULL,
 record_id TEXT NOT NULL,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 created INTEGER NOT NULL,
 read_at INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX notifications_inbox ON notifications(firm, recipient, read_at, created);
