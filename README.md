# Swahivo Warehouse

Download and extract Swahivo-Warehouse-v7.zip for the complete project tree. The readable source files here also use double underscores as directory separators. Run node setup.mjs once in a fresh clone to restore the runtime source tree from those files. Use the archive for the full optional UI component library.

# Swahivo Warehouse

The warehouse opens with 96 interactive locations per floor. Use Assign package to store an item immediately. Create Shipment starts the pickup flow. Open a shipment row for its next action, label, driver allocation, invoice and delivery proof. A device sharing GPS must keep the app open. This is a foreground browser tracker. Delivery proof records recipient text and a reference.

## Configuration

Use a trusted authenticated Sites gateway with a Cloudflare D1 binding named DB. Apply the ordered SQL migrations under drizzle once. Set WAREHOUSE_OWNER to the lowercase bootstrap account email and MAPBOX_PUBLIC_TOKEN to a domain-restricted public Mapbox token. No credentials or production database are included. Identity comes from trusted oai-authenticated-user-id and oai-authenticated-user-email headers. Never expose this server directly with client-controlled identity headers. Hosting manifest identity must match your own deployment.

The site access list is independent of business membership. Invite staff to the site and add their email under Users & Permissions. They accept through Businesses. Customers sign in with their authorized package email. Customer access is free. Owner and manager permissions cover the business. Branch Manager is an operational role with visibility across the business. Drivers see assigned shipments only. Platform support inspections are logged.

Billing is manual in TZS. Confirm only independently verified funds in Billing Admin. Renewal is evaluated when a workspace is accessed. Changing plans starts a new term and replaces the previous open bill. Shipment limits reset monthly in East Africa time. Platform administrators have all modules for testing.

## Checks

Use Node 24 and npm ci, then run node tests/warehouse.mjs and node tests/render.cjs. The first uses an isolated in-memory SQLite database and simulated identities. The second renders the workspace views. Build with npm run build. A standalone local server has no signed-in identity by default.

## Version 4
Open Warehouse Map, choose the floor and press Edit Map. Drag a rack or focus it and use arrow keys. Save layout writes the positions for that floor and business. Undo and Reset affect the local draft. If a second editor saved changes, cancel and reopen to use the latest revision.

Scan QR accepts camera frames, an uploaded QR image or a typed ID. Images are decoded on the device. Run node tests/labels.cjs to verify rotated labels. Live Tracking displays Mapbox driving paths on an OpenStreetMap basemap. Active device tracking requests a screen wake lock where supported and requires the tracking page to stay active.

## Account administration

Owners can edit their workspace profile and manage plans on the dashboard. Super Admin → Companies & individual agents → Manage opens the selected workspace. Use the owner email and workspace ID to disambiguate duplicate names. Changes to billing contact apply to future invoices. Editing does not transfer ownership.

Plan switches start a new monthly term immediately. Existing open invoices are replaced and prior payments are not credited. Manual TZS confirmation remains in Billing Admin. Enterprise requires an issued quote. Suspended workspaces retain subscription terms and require explicit reactivation. Deletion requires the exact name and acknowledgment. It removes the workspace and operating data while keeping invoices and audit history. The main platform workspace cannot be suspended or deleted.

Apply migrations through 0005_account_profile.sql in order. Run node tests/warehouse.mjs, node tests/render.cjs and node tests/labels.cjs against the isolated fixtures before release.
