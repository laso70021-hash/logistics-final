CREATE TABLE bin_cards (
 firm TEXT NOT NULL, bin TEXT NOT NULL, label TEXT NOT NULL,
 storage TEXT NOT NULL, notes TEXT NOT NULL, revision INTEGER NOT NULL,
 PRIMARY KEY (firm, bin)
);
