export const plans = {
  Agent: {
    price: 49000,
    seats: 3,
    cap: 30,
    features: [
      "Shipment registration and tracking",
      "QR scanning",
      "Proof of delivery",
      "Basic dashboard",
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
    ],
  },
};
export const permissions = {
  Owner: ["Receive", "Store", "Pick", "Release", "Dispatch", "Team", "Billing"],
  Manager: ["Receive", "Store", "Pick", "Release", "Dispatch", "Team"],
  Operator: ["Receive", "Store", "Pick", "Release"],
  Dispatcher: ["Pick", "Dispatch"],
  Viewer: [],
};
Object.assign(permissions, {
  "Company Admin": permissions.Manager,
  "Branch Manager": ["Receive", "Store", "Pick", "Release", "Dispatch"],
  "Warehouse Manager": ["Receive", "Store", "Pick", "Release"],
  "Warehouse Operator": permissions.Operator,
  Driver: [],
  Accountant: ["Finance"],
  "Customer Service": ["Receive"],
});
