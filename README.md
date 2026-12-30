# Swahivo Warehouse

The homepage is at /. Use /product for the interactive bin demo, /pricing for TZS plans, /help for support, /signup for registration, /login for sign-in, /forgot-password for recovery and /dashboard for the existing authenticated workspace.

Super Admin → Settings → Edit website controls the headlines, announcement, contact address and four brand images. These settings are shared across the website and stored in the BUCKET binding separately from tenant logos. Treat those fields as public. This release keeps D1 and R2. The swahivo.com label does not configure DNS or change hosting permissions.

Version 18 includes responsive product, pricing, help and account pages. Use a fresh checkout and run `node setup.mjs` before installation. Existing generated directories are preserved by setup. The v18 archive contains the complete source tree.

# Swahivo Warehouse

The warehouse opens with 96 interactive locations per floor. Use Assign package to store an item immediately. Create Shipment starts the pickup flow. Open a shipment row for its next action, label, driver allocation, invoice and delivery proof. A device sharing GPS must keep the app open. This is a foreground browser tracker. Delivery proof records recipient text and a reference.

## Configuration

The warehouse API uses Neon Postgres when DATABASE_URL is configured and retains a Cloudflare D1 fallback for local fixtures. Set NEON_AUTH_BASE_URL for the branch used by the build; the API verifies tokens with that branch's Neon Auth JWKS. Apply the ordered migrations through 0009. Set WAREHOUSE_OWNER to the lowercase bootstrap account email and MAPBOX_PUBLIC_TOKEN to a server secret restricted to Mapbox directions, geocoding and static tiles. Existing gateway identity comes from trusted oai-authenticated-user-id and oai-authenticated-user-email headers. Never expose this server directly with client-controlled identity headers. Hosting manifest identity must match your own deployment.

The site access list is independent of business membership. Add staff under Users & Permissions. New staff register with that email and existing users accept through Businesses. Customers sign in with their authorized package email. Customer access is free. Owner and manager permissions cover the business. Branch Manager is an operational role with visibility across the business. Drivers see assigned shipments only. Platform support inspections are logged.

Billing is manual in TZS. Confirm only independently verified funds in Billing Admin. Renewal is evaluated when a workspace is accessed. Changing plans starts a new term and replaces the previous open bill. Shipment limits reset monthly in East Africa time. Platform administrators have all modules for testing.

## Checks

Use Node 24 and npm ci, then run node tests/warehouse.mjs and node tests/render.cjs. The first uses an isolated in-memory SQLite database and simulated identities. The second renders the workspace views. Build with npm run build. A standalone local server has no signed-in identity by default.

## Version 4
Open Warehouse Map, choose the floor and press Edit Map. Drag a rack or focus it and use arrow keys. Save layout writes the positions for that floor and business. Undo and Reset affect the local draft. If a second editor saved changes, cancel and reopen to use the latest revision.

Scan QR accepts camera frames, an uploaded QR image or a typed ID. Images are decoded on the device. Run node tests/labels.cjs to verify rotated labels. Live Tracking displays Mapbox road routes and ETAs when authorized. Use Settings → Test Mapbox as Super Admin to check six cities. Active device tracking requests a screen wake lock where supported and requires the tracking page to stay active.

## Account administration

Owners can edit their workspace profile and manage plans on the dashboard. Super Admin → Companies & individual agents → Manage opens the selected workspace. Use the owner email and workspace ID to disambiguate duplicate names. Changes to billing contact apply to future invoices. Editing does not transfer ownership.

Plan switches start a new monthly term immediately. Existing open invoices are replaced and prior payments are not credited. Manual TZS confirmation remains in Billing Admin. Enterprise requires an issued quote. Suspended workspaces retain subscription terms and require explicit reactivation. Deletion requires the exact name and acknowledgment. It removes the workspace and operating data while keeping invoices and audit history. The main platform workspace cannot be suspended or deleted.

Apply migrations 0000 through 0009 in order. For the linked Neon branch, run npm run neon:migrate. Run node tests/warehouse.mjs, node tests/render.cjs and node tests/labels.cjs against isolated fixtures before release.

## Customer documents and scans

Apply migration 0006_documents.sql. Bind private logo storage to BUCKET. Owners upload a workspace logo on Dashboard or Settings. This applies to the workspace sidebar and customer documents. Subscription invoices retain their issuer. Saved documents freeze company text and values and use the current logo when printed.

Select Document Center to start with a template, load a shipment or enter a recipient, then save and print. Prices are whole TZS. Unit rates are multiplied by quantities and rounded per line. Tax applies to the subtotal before shipping. Receipts record an already confirmed payment and do not settle any invoice. Saved copies remain readable after a downgrade if the staff role still permits them.

Owners, managers, company admins and accountants can issue financial documents. Warehouse and dispatch roles can issue permitted cargo forms. Warehouse staff can scan a package and record checks independently of stock movements. Drivers are limited to assigned packages. Scanning an unknown valid package ID opens receiving for authorized staff. The user must submit before anything is created. Private check notes stay out of customer tracking.

Road routing uses the server environment variable MAPBOX_PUBLIC_TOKEN. Routing requests are limited to shipments accessible to the signed-in user. Keep required map attribution visible.

## Document output and branding

Choose a logo on the dashboard. Test upload temporarily writes the image, verifies its contents, then removes the test copy. Save logo applies it to the workspace. Document preview, A4 printing and Download PDF share a paginated layout. PDF downloads use raster pages. Run node tests/print.cjs /tmp/samples to generate all 84 combinations and six multi-page stress samples.

## Role switching

The profile menu and Switch role open the role picker. An owner can use a restricted workspace role in the current tab. These actions affect real records. Staff can switch between their assigned memberships and their customer portal. The server checks the owner identity before accepting a role override. Each role opens on its dashboard. Warehouse Map is available in inventory roles. Drivers see assigned shipments, and customers see shipments linked to their signed-in email. Operational roles including Branch Manager cover the current business across its branches.

Run node tests/render.cjs and node tests/warehouse.mjs to check dashboard visibility, API permissions and core workflows.

## Sign-in and isolation

A new page starts with the platform dashboard for its administrator, otherwise the earliest active owned workspace followed by the earliest joined workspace. Customers with linked shipments or prior requests open the customer dashboard when they have no workspace. Pending invites require acceptance. Service providers are limited to active businesses linked by membership, shipment or request history. A reload clears temporary role selections.

The isolated test suite uses a disposable in-memory database and synthetic gateway identities. It tests signed-in routing, role changes, suspension, read and write restrictions and document, tracking and logo isolation. It does not perform third-party authentication or provision live users.

## Email accounts

Open /login for the local sign-in form. Email and password sessions use Neon Auth. The API verifies Neon Auth tokens and maps approved identities to warehouse records. The platform owner can continue to use the trusted gateway sign-in. Never forward untrusted identity headers.

New registrations require a one-time code from Super Admin → Sign-in requests. Independently verify control of the requested mailbox before issuing a code, then deliver it privately to that address. Replacement invalidates the old code and codes expire after 15 minutes. Staff must use their invitation email. A new Company or Agent starts the existing invoiced plan on activation. Existing accounts preserve memberships when first migrated with their previous warehouse password.

Neon Auth handles password reset links and email sessions. The shared email provider is for development and testing; configure a custom SMTP provider on the production Neon Auth branch before relying on password recovery. The two platform administrator Neon Auth IDs are stored in migration 0009.

Run node tests/access.mjs to test the Worker and database locally. Run node tests/warehouse.mjs for the account, email transport simulation, dashboard and isolation checks.


