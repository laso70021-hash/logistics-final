CREATE TABLE firms (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, contact TEXT NOT NULL, created INTEGER NOT NULL, plan TEXT NOT NULL, until_ms INTEGER NOT NULL, renew INTEGER NOT NULL DEFAULT 1, revision INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE staff (firm TEXT NOT NULL, email TEXT NOT NULL, uid TEXT, role TEXT NOT NULL, PRIMARY KEY(firm,email), UNIQUE(firm,uid));
--> statement-breakpoint
CREATE TABLE stock (firm TEXT NOT NULL,id TEXT NOT NULL,customer TEXT NOT NULL,product TEXT NOT NULL,weight REAL NOT NULL,spot TEXT,status TEXT NOT NULL,created INTEGER NOT NULL,history TEXT NOT NULL,PRIMARY KEY(firm,id),UNIQUE(firm,spot));
--> statement-breakpoint
CREATE TABLE bills (id TEXT PRIMARY KEY, firm TEXT NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL, plan TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL, reference TEXT UNIQUE, paid INTEGER, start INTEGER, finish INTEGER);
--> statement-breakpoint
CREATE UNIQUE INDEX outstanding ON bills(firm) WHERE status='Open';
--> statement-breakpoint
CREATE TABLE audit (firm TEXT NOT NULL,actor TEXT NOT NULL, detail TEXT NOT NULL, stamp INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE quotes(firm TEXT PRIMARY KEY, name TEXT,contact TEXT,seats INTEGER,cap INTEGER,price INTEGER);
