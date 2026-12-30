CREATE TABLE IF NOT EXISTS platform_admins (
  auth_subject TEXT PRIMARY KEY
);
--> statement-breakpoint
INSERT INTO platform_admins(auth_subject)
VALUES
  ('b31cd264-77e0-4b4d-b01f-d177d3c94bcf'),
  ('cd38cea5-328d-473a-aea4-d0729ae4fc1b')
ON CONFLICT(auth_subject) DO NOTHING;
