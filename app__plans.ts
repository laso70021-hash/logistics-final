export const plans = {
  Free: {
    price: 0,
    seats: 1,
    cap: 3,
    features: [
      "One workspace user",
      "Shipment registration and tracking",
      "3 shipments each month",
      "Customer portal access",
    ],
  },
  Agent: {
    price: 49000,
    seats: 3,
    cap: 30,
    features: [
      "Shipment registration and tracking",
      "QR scanning",
      "Proof of delivery",
      "Basic dashboard",
      "Receipts, delivery notes, packing lists and workspace logo",
    ],
  },
  Starter: {
    price: 149000,
    seats: 10,
    cap: 150,
    features: [
      "Customer management",
      "Basic fleet and driver management",
      "Basic reports",
      "Proformas, quotations and goods received notes",
    ],
  },
  Business: {
    price: 399000,
    seats: 25,
    cap: 500,
    features: [
      "Multiple branches",
      "Full fleet management",
      "Pricing and invoicing",
      "Staff management",
      "Business analytics",
      "Invoices, waybills and storage statements",
    ],
  },
  Professional: {
    price: 999000,
    seats: 100,
    cap: 2000,
    features: [
      "Advanced dispatch",
      "Live GPS tracking",
      "Fleet maintenance",
      "Advanced reports",
      "Priority support",
      "Marketing and logistics proposals, dispatch manifests",
    ],
  },
  Enterprise: {
    price: 0,
    seats: 0,
    cap: 0,
    features: [
      "Custom integrations",
      "White-label branding",
      "Dedicated support",
      "Custom workflows",
      "Service agreements, custom proposals and all six designs",
    ],
  },
};
export const permissions = {
  Owner: ["Receive", "Verify", "Store", "Pick", "Release", "Dispatch", "Team", "Billing"],
  Manager: ["Receive", "Verify", "Store", "Pick", "Release", "Dispatch", "Team"],
  Operator: ["Receive", "Store", "Pick", "Release"],
  Dispatcher: ["Pick", "Dispatch"],
  Viewer: [],
};
Object.assign(permissions, {
  "Company Admin": permissions.Manager,
  "Branch Manager": ["Receive", "Verify", "Store", "Pick", "Release", "Dispatch"],
  "Warehouse Manager": ["Receive", "Verify", "Store", "Pick", "Release"],
  "Warehouse Operator": permissions.Operator,
  Driver: [],
  Accountant: ["Finance"],
  "Customer Service": ["Receive"],
});
export function defaultLayout() {
  return Array.from({ length: 8 }, (_, i) => [
    22 + (i % 4) * 15.8,
    i < 4 ? 14 : 55,
  ]);
}
export function validLayout(list) {
  return (
    Array.isArray(list) &&
    list.length === 8 &&
    list.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every(Number.isFinite) &&
        p[0] >= 20 &&
        p[0] <= 70.5 &&
        p[1] >= 12 &&
        p[1] <= 65,
    ) &&
    list.every(
      ([x, y], i) =>
        !list
          .slice(i + 1)
          .some(([a, b]) => Math.abs(x - a) < 11.9 && Math.abs(y - b) < 36.5),
    )
  );
}

export const papers = [
  {name:"Delivery note", tier:1, code:"DN", cargo:true, hint:"Delivery address, recipient and handover instructions"},
  {name:"Packing list", tier:1, code:"PL", cargo:true, hint:"Carton numbers, contents and packing instructions"},
  {name:"Receipt", tier:1, code:"RC", hint:"Payment method and transaction reference"},
  {name:"Proforma invoice", tier:2, code:"PI", hint:"Offer validity, delivery terms and payment instructions"},
  {name:"Freight quotation", tier:2, code:"FQ", hint:"Route, transport mode and quotation validity"},
  {name:"Goods received note", tier:2, code:"GRN",cargo:true,hint:"Supplier, condition on arrival and discrepancies"},
  {name:"Invoice", tier:3, code:"INV",hint:"Payment instructions and terms"},
  {name:"Waybill", tier:3, code:"WB",cargo:true,hint:"Consignor, consignee, route and vehicle"},
  {name:"Storage statement", tier:3, code:"ST",hint:"Storage period, bin and rate basis"},
  {name:"Marketing proposal",tier:4,code:"MP",hint:"Objectives, audience, strategy, deliverables and timeline"},
  {name:"Logistics proposal",tier:4,code:"LP",hint:"Scope of work, milestones and service commitments"},
  {name:"Dispatch manifest",tier:4,code:"DM",cargo:true,hint:"Vehicle, driver, stops and departure time"},
  {name:"Service agreement",tier:5,code:"SA",hint:"Parties, responsibilities, dates and service terms"},
  {name:"Custom proposal",tier:5,code:"CP",hint:"Executive summary, scope, milestones and next steps"}
];
export const designs = [
  {name:"Minimal",tier:1}, {name:"Signature",tier:2}, {name:"Fine line",tier:2},
  {name:"Blue wave",tier:3}, {name:"Teal",tier:4}, {name:"Midnight",tier:5}
];
export function totals(d) {
  const subtotal=d.lines.reduce((sum,x)=>sum+Math.round(x.qty*x.rate),0);
  const tax=Math.round(subtotal*d.tax/100);
  return {subtotal,tax,total:subtotal+tax+d.shipping};
}

// Each list is ordered by the work this role does first.
export const workspaces = {
  "Super Admin": ["Manage businesses, subscription payments and platform access.",[12,11,9,1,2,27,28,0,8,10,23]],
  Owner: ["Manage your business, staff and subscription.",[2,13,29,14,1,20,3,4,21,6,15,5,16,17,27,26,28,25,18,7,19,9,8,10,24,23]],
  "Company Admin": ["Manage staff, branches and customer accounts.",[9,19,5,2,28,18,25,7,1,20,29,3,4,21,6,15,13,14,16,17,27,26,24]],
  Manager: ["Coordinate shipments, staffing and daily performance.",[2,13,14,27,9,1,20,29,3,4,21,6,15,5,16,17,26,28,25,18,7,19,24]],
  "Branch Manager": ["Coordinate branch inventory, vehicles and dispatch.",[19,1,2,13,14,16,17,27,26,29,3,4,15,20,21,6,5,28,7,24]],
  "Warehouse Manager": ["Oversee storage, rack layouts and stock counts.",[29,1,3,21,20,4,6,15,2,28,7]],
  Operator: ["Receive shipments, confirm pickups and prepare orders.",[29,3,13,4,2,1,6,21,28]],
  "Warehouse Operator": ["Put away packages, pick stock and count bins.",[1,29,4,3,21,6,2,28]],
  Dispatcher: ["Allocate vehicles and follow shipments through delivery.",[14,27,4,16,17,2,1,13,28,24]],
  Driver: ["Review your assigned trips, share location and record delivery proof.",[14,27,2]],
  Accountant: ["Review charges, record payments and prepare documents.",[18,25,28,5,2]],
  "Customer Service": ["Register shipments and resolve customer requests.",[24,29,5,13,14,15,2,27,28]],
  Viewer: ["Look up packages and review inventory without changing records.",[2,1,6,7]],
};
export function hasPage(role, page) {
  return [0,8,22,23].includes(page) || !!workspaces[role]?.[1].includes(page);
}

export function landing(session, preferred="") {
  const account=session.accounts.find(a=>a.id===preferred) || session.accounts[0];
  if(account)return {firm:account.id,role:session.admin && account.id==="main"?"Super Admin":account.role};
  return {firm:"",role:session.loginKind==="Customer" || session.mine.length || session.requests.length ? "Customer":"Accounts"};
}
