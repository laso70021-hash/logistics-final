import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import assert from "node:assert/strict";

const sql = new DatabaseSync(":memory:");
for (const file of ["0000_storage", "0001_business", "0002_operations", "0003_rack_positions", "0004_bin_cards", "0005_account_profile", "0006_documents", "0007_login", "0008_neon_auth", "0009_platform_admins", "0010_provider_activation", "0011_receiving_workflow"]) {
  sql.exec(readFileSync(`drizzle/${file}.sql`, "utf8"));
}
function statement(query, values = []) {
  const bound = values.map(value => typeof value === "boolean" ? Number(value) : value === undefined ? null : value);
  return {
    bind: (...next) => statement(query, next),
    run: () => ({ meta: sql.prepare(query).run(...bound) }),
    first: () => sql.prepare(query).get(...bound),
    all: () => ({ results: sql.prepare(query).all(...bound) }),
  };
}
globalThis.env = { WAREHOUSE_OWNER: "admin@test.example", DB: { prepare: statement, batch: batch => batch.map(item => item.run()), transaction: operation => operation() } };
const source = readFileSync("app/api/store/auth.ts", "utf8") + "\n" +
  readFileSync("app/plans.ts", "utf8") + "\n" +
  readFileSync("app/api/store/route.ts", "utf8")
    .replace(/import\s*\{\s*authenticate\s*\}\s*from\s*["']\.\/auth["'];?\r?\n/, "")
    .split("\n").slice(3).join("\n");
const runtime = resolve(".receiving-test-runtime.mjs");
writeFileSync(runtime, stripTypeScriptTypes(source));
const api = await import(pathToFileURL(runtime).href + "?t=" + Date.now());
let checks = 0;
async function call(user, firm, body = null, expected = 200) {
  const email = user === "admin" ? "admin@test.example" : `${user}@test.example`;
  const response = await api.POST(new Request("https://site.test/api/store" + (firm ? `?firm=${firm}` : ""), {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", "oai-authenticated-user-id": user, "oai-authenticated-user-email": email },
    body: body ? JSON.stringify({ ...body, firm }) : undefined,
  }));
  const result = await response.json();
  const allowed = Array.isArray(expected) ? expected : [expected];
  assert(allowed.includes(response.status), JSON.stringify({ user, action: body?.action, status: response.status, error: result.error }));
  checks++;
  return { ...result, _status: response.status };
}
try {
  await call("admin", null);
  sql.prepare("UPDATE firms SET plan='Business' WHERE id='main'").run();
  await call("admin", "main", { action: "Invite", role: "Warehouse Manager", email: "manager@test.example" });
  await call("manager", "main", { action: "Join" });
  await call("admin", "main", { action: "Invite", role: "Warehouse Operator", email: "operator@test.example" });
  await call("operator", "main", { action: "Join" });
  await call("admin", "main", { action: "Invite", role: "Customer Service", email: "agent@test.example" });
  await call("agent", "main", { action: "Join" });

  const request = await call("admin", "main", {
    action: "SubmitReceivingRequest",
    warehouse: "WH001-F01",
    customerInfo: { name: "Kibo Freight", customerId: "CUS-41", phone: "+255700000041", email: "warehouse@kibo.test", city: "Dar es Salaam" },
    sender: { name: "Musa Said", pickupLocation: "Kariakoo" },
    receiver: { name: "Asha Salim", city: "Dar es Salaam", address: "Main warehouse" },
    serviceType: "Warehouse storage only",
    expectedArrival: "2026-12-30T09:15",
    priority: "Normal",
    items: Array.from({ length: 10 }, (_, i) => ({ id: `PKG-RCV-${String(i + 1).padStart(2, "0")}`, contents: `Test package ${i + 1}`, quantity: 1, weight: 2 + i / 10, volume: 0.1, category: "General", condition: "Good" })),
  });
  assert.equal(request.status, "Pending Warehouse Verification");
  assert.equal(request.packages.length, 10);
  const submitted = await call("admin", "main");
  assert.equal(submitted.receivingRequests[0].items.length, 10);
  assert(submitted.receivingRequests.every(row => row.status !== "In storage"));

  await call("agent", "main", { action: "ConfirmReceivingArrival", requestId: request.requestId, revision: 0 }, 403);
  let manager = await call("manager", "main");
  let receiving = manager.receivingRequests.find(row => row.id === request.requestId);
  await call("manager", "main", { action: "ConfirmReceivingArrival", requestId: receiving.id, revision: receiving.revision });
  manager = await call("manager", "main"); receiving = manager.receivingRequests.find(row => row.id === request.requestId);
  await call("manager", "main", { action: "StartReceivingInspection", requestId: receiving.id, revision: receiving.revision });
  manager = await call("manager", "main"); receiving = manager.receivingRequests.find(row => row.id === request.requestId);
  const actual = receiving.items.map((item, index) => ({
    packageId: item.package_id,
    actualQuantity: index === 9 ? 0 : 1,
    acceptedQuantity: index === 9 ? 0 : 1,
    actualWeight: index === 9 ? 0 : item.expected_weight,
    condition: index === 9 ? "Missing" : "Good",
    discrepancy: index === 9 ? "Package not present at handover" : "",
    notes: "",
  }));
  await call("agent", "main", { action: "VerifyReceivingRequest", requestId: receiving.id, revision: receiving.revision, items: actual, confirmed: true, signature: "data:image/png;base64,iVBORw0KGgo=", comments: "Nine packages physically received." }, 403);
  const verification = await call("manager", "main", { action: "VerifyReceivingRequest", requestId: receiving.id, revision: receiving.revision, items: actual, confirmed: true, signature: "data:image/png;base64,iVBORw0KGgo=", comments: "Nine packages physically received." });
  assert.equal(verification.status, "Partially accepted");
  assert.equal(verification.acceptedPackages, 9);
  assert.equal(verification.rejectedPackages, 1);
  assert.match(verification.grn, /^GRN-2026-/);
  assert.match(verification.integrityHash, /^[a-f0-9]{64}$/);

  let afterInspection = await call("operator", "main");
  receiving = afterInspection.receivingRequests.find(row => row.id === request.requestId);
  assert.equal(receiving.items.filter(item => item.status === "Accepted").length, 9);
  assert.equal(receiving.items.filter(item => item.status === "Rejected").length, 1);
  assert.equal(afterInspection.parcels.filter(item => item.status === "Awaiting putaway").length, 9);
  assert.equal(sql.prepare("SELECT count(*) n FROM documents WHERE firm='main' AND kind='Goods received note'").get().n, 1);
  assert.equal(sql.prepare("SELECT count(*) n FROM receiving_signatures WHERE firm='main' AND request_id=?").get(request.requestId).n, 1);

  const first = receiving.items.find(item => item.status === "Accepted");
  const assigned = await call("operator", "main", { action: "AssignPutaway", requestId: receiving.id, id: first.package_id, spot: "WH001-F01-A-R05-L02-B03" });
  assert.equal(assigned.spot, "WH001-F01/R05-B06");
  let placed = await call("operator", "main");
  assert.equal(placed.parcels.find(item => item.id === first.package_id).status, "In storage");
  assert.equal(placed.parcels.find(item => item.id === first.package_id).spot, "WH001-F01/R05-B06");
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R05-B06'").get().packages, 1);

  await call("operator", "main", { action: "BinCard", bin: "WH001-F01/R08-B12", label: "Single package", storage: "Standard", notes: "One unit max", packageCapacity: 1, weightCapacity: 100, volumeCapacity: 1, status: "Available", revision: 0 });
  const remaining = receiving.items.filter(item => item.status === "Accepted" && item.package_id !== first.package_id).slice(0, 2);
  const target = "WH001-F01-A-R08-L04-B03";
  const simultaneous = await Promise.all(remaining.map(item => call("operator", "main", { action: "AssignPutaway", requestId: receiving.id, id: item.package_id, spot: target }, [200, 409])));
  assert.equal(simultaneous.filter(result => result._status === 200).length, 1);
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R08-B12'").get().packages, 1);

  const moveTarget = "WH001-F01-A-R07-L03-B03";
  const moved = await call("operator", "main", { action: "AssignPutaway", requestId: receiving.id, id: first.package_id, spot: moveTarget });
  assert.equal(moved.spot, "WH001-F01/R07-B09");
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R05-B06'").get().packages, 0);
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R08-B12'").get().packages, 1);
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R07-B09'").get().packages, 1);
  placed = await call("operator", "main");
  assert.equal(placed.parcels.find(item => item.id === first.package_id).spot, "WH001-F01/R07-B09");
  assert(placed.parcels.find(item => item.id === first.package_id).history.includes("Moved from"));
  assert.equal((await call("manager", "main")).notifications.filter(item => item.kind === "Putaway").length > 0, true);
  let trip = placed.parcels.find(item => item.id === first.package_id);
  await call("operator", "main", { action: "Pick", id: trip.id, spot: null, history: trip.history });
  placed = await call("operator", "main"); trip = placed.parcels.find(item => item.id === first.package_id);
  assert.equal(trip.status, "Ready for dispatch");
  assert.equal(sql.prepare("SELECT packages FROM bin_capacities WHERE firm='main' AND bin='WH001-F01/R07-B09'").get().packages, 0);
  placed = await call("admin", "main"); trip = placed.parcels.find(item => item.id === first.package_id);
  await call("admin", "main", { action: "Dispatch", id: trip.id, spot: null, history: trip.history });
  placed = await call("admin", "main"); trip = placed.parcels.find(item => item.id === first.package_id);
  assert.equal(trip.status, "Dispatched");
  await call("admin", "main", { action: "Deliver", id: trip.id, proof: "POD-RECEIVING-01" });
  placed = await call("admin", "main"); trip = placed.parcels.find(item => item.id === first.package_id);
  assert.equal(trip.status, "Delivered");
  assert.equal(trip.d.proof, "POD-RECEIVING-01");
  assert(trip.history.includes("Delivered"));
  await call("agent", "main", { action: "GetReceivingSignature", requestId: receiving.id }, 403);
  assert((await call("manager", "main", { action: "GetReceivingSignature", requestId: receiving.id })).signature_data.startsWith("data:image/png"));
  await call("outsider", "main", null, 403);
  const isolated = await call("admin", "main", { action: "Create", name: "Separate Company" });
  await call("manager", isolated.firm, null, 403);

  console.log(`${checks} receiving, putaway, movement, delivery, and authorization checks passed (SQLite backed; camera/GPS not simulated).`);
} finally {
  sql.close();
  rmSync(runtime, { force: true });
}
