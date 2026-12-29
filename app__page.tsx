"use client";
import { useState as state, useRef, useEffect } from "react";
import {
  Bell,
  ShoppingCart,
  CheckCircle,
  AlertTriangle,
  Building2,
  UserRoundCog,
  Trash2, Pencil, ArrowUp, ArrowDown,
  CreditCard,
  ReceiptText,
  Warehouse,
  Box,
  Boxes,
  LayoutDashboard,
  Map,
  Package,
  Users,
  History,
  Truck,
  PackageOpen,
  ArrowDownToLine,
  Search,
  Plus,
  Minus,
  Maximize,
  Minimize,
  ChevronDown,
  Menu,
  X,
  Layers,
  ArrowRight,
  Download,
  Printer,
  ChartColumn,
  Clock3,
  Grid2X2,
  MapPin,
  Check,
  ScanLine,
  ArrowUpRight,
  Settings2,
  LocateFixed,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";
let publicMap = "";
const base = Array.from(
  { length: 96 },
  (_, i) =>
    "R0" +
    (1 + Math.floor(i / 12)) +
    "-B" +
    String(1 + (i % 12)).padStart(2, "0"),
);
const nav = [
  ["Dashboard", LayoutDashboard],
  ["Warehouse map", Map],
  ["Inventory", Boxes],
  ["Receiving", ArrowDownToLine],
  ["Picking & dispatch", Truck],
  ["Customers", Users],
  ["Stock movements", History],
  ["Reports", ChartColumn],
  ["Businesses", Building2],
  ["Staff & roles", UserRoundCog],
  ["Subscription", CreditCard],
  ["Billing admin", ReceiptText],
];
const fmt = (t) =>
  new Date(t).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Dar_es_Salaam",
  });
function Carton({ full }) {
  return (
    <svg width="94" height="86" viewBox="0 0 100 92">
      <ellipse cx="50" cy="81" rx="40" ry="7" fill="#10274b0b" />
      <g style={{ filter: full ? "hue-rotate(-96deg) saturate(2)" : "none" }}>
        <path fill="#72d99b" d="M9 23L50 4 91 23 50 43Z" />
        <path fill="#34ba74" d="M9 23L50 43V88L9 67Z" />
        <path fill="#12955c" d="M91 23L50 43V88L91 67Z" />
        <path fill="#cbf8d7" d="M25 15L35 11 76 30V47L66 52V35Z" />
        <path fill="white" d="M16 47L35 56V70L16 61Z" />
        <path stroke="#395370" d="M20 51v8m3-7v8m2-7v8m4-6v8m2-7v8" />
      </g>
    </svg>
  );
}
import { validLayout, defaultLayout, plans, permissions } from "./plans";
const money = (n) => "TZS " + n.toLocaleString("en-US");
const date = (n) =>
  new Date(n).toLocaleDateString("en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Dar_es_Salaam",
  });
async function request(firm = "", body = null) {
  let r = await fetch(
    "/api/store" + (firm ? "?firm=" + encodeURIComponent(firm) : ""),
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, firm }),
        }
      : { cache: "no-store" },
  );
  const value = await r.json();
  if (!r.ok) throw new Error(value.error || "Please try again.");
  return value;
}
export default function App() {
  const [customer, view] = state(false);
  const [session, save] = state<any>(null),
    [firm, switchTo] = state(""),
    [message, warn] = state("");
  async function load(next = "") {
    try {
      const v = await request();
      publicMap = v.mapToken || "";
      save(v);
      warn("");
      let selected = next || localStorage.getItem("activeBusiness");
      const id =
        v.accounts.find((a) => a.id === selected)?.id ||
        v.accounts[0]?.id ||
        "";
      switchTo(id);
      localStorage.setItem("activeBusiness", id);
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  if (customer && session)
    return <Portal session={session} load={load} back={() => view(false)} />;
  if (firm)
    return (
      <Workspace
        key={firm}
        {...{ session, firm, load }}
        portal={() => {
          load();
          view(true);
        }}
      />
    );
  return (
    <section className="welcome pad">
      <h1>Swahivo Warehouse</h1>
      {session && (
        <button className="primary" onClick={() => view(true)}>
          Customer dashboard
        </button>
      )}
      {session ? (
        <Accounts {...{ session, firm, load }} />
      ) : (
        message || "Opening your warehouse…"
      )}
    </section>
  );
}
function Accounts({ session, firm, load }) {
  const [error, warn] = state(""),
    [busy, lock] = state(false);
  async function act(body) {
    lock(true);
    try {
      const v = await request(body.id, body);
      await load(v.firm || body.id);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <p>Signed in as {session.email}</p>
      {session.accounts.map((a) => (
        <button
          className="event"
          key={a.id}
          disabled={busy || a.id === firm}
          onClick={() => load(a.id)}
        >
          <Building2 />
          {a.name} · {a.role} {a.id === firm ? " · Current" : ""}
        </button>
      ))}
      {session.invites.map((a) => (
        <button
          key={a.id}
          className="event"
          disabled={busy}
          onClick={() => act({ action: "Join", id: a.id })}
        >
          Join {a.name} as {a.role}
        </button>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act({
            action: "Create",
            kind: new FormData(e.currentTarget).get("kind"),
            name: new FormData(e.currentTarget).get("name"),
          });
        }}
      >
        <h3>New business</h3>
        <p>
          Start a separate inventory on Agent for TZS 49,000 per month. An
          invoice will be issued. No payment is collected here.
        </p>
        <label>
          Account type
          <select name="kind">
            <option>Company</option>
            <option>Agent</option>
          </select>
        </label>
        <label>
          Business or agent name
          <input required name="name" maxLength={60} />
        </label>
        <button className="primary" disabled={busy}>
          Create business
        </button>
      </form>
      <p>{error}</p>
      <button onClick={() => load()}>Refresh invitations</button>
    </>
  );
}
function Workspace({ firm, session, load, portal }) {
  const [account, update] = state<any>(null),
    [problem, block] = state("");
  const can = (a) =>
    account &&
    permissions[account.me].includes(a) &&
    (!account.locked || ["Billing", "Team"].includes(a));
  async function manage(action, fields = {}) {
    if (busy) return;
    wait(true);
    error("");
    try {
      const target = action.startsWith("Admin") ? accountDraft.id : firm;
      await request(target, { action, ...fields });
      if (action.startsWith("Admin") || action === "State") {
        detail(null);
        await load(action === "AdminDeleteAccount" && target === firm ? "main" : firm);
      }
      if (action === "DeleteAccount") {
        localStorage.removeItem("activeBusiness");
        show("");
        update(null);
        await load();
        return;
      }
      if (action === "Subscribe") filterPlans("All");
      await refresh();
      show("");
      tell("Saved successfully");
      setTimeout(() => tell(""), 2500);
      if (action === "Rename" || action === "EditAccount") await load(firm);
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }

  const [snapshot, remember] = state("");
  const [data, set] = state<any[]>([]),
    [page, go] = state(1),
    [sel, select] = state(base[0]),
    [q, query] = state(""),
    [modal, show] = state(""),
    [focus, pick] = state(""),
    [zoom, z] = state(1),
    [big, expand] = state(false),
    [menu, toggle] = state(false),
    [live, connect] = state("Connecting"),
    [err, error] = state(""),
    [busy, wait] = state(false),
    [filter, change] = state(""),
    [destination, dest] = state(""),
    [existing, choose] = state(""),
    [msg, tell] = state(""),
    [labels, label] = state(true);
  const [accountDraft, setAccountDraft] = state<any>(null);
  const [planFilter, filterPlans] = state("All");
  const [directorySearch, findAccount] = state("");
  const [kindFilter, filterKind] = state("All");
  const [stateFilter, filterState] = state("All");
  const [cardDraft, setCardDraft] = state<any>(null);
  async function refresh() {
    try {
      let v = await request(firm);
      publicMap = v.mapToken || "";
      set(v.parcels);
      update(v);
      block("");
      connect("Live");
    } catch (e) {
      block(e.message);
      set([]);
      update(null);
      connect("Offline");
    }
  }
  useEffect(() => {
    refresh();
    let timer = setInterval(refresh, 6000);
    function key(e) {
      if (e.key === "Escape") {
        show("");
        expand(false);
        toggle(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("#search")?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const [area, chooseArea] = state("WH001-F01"),
    [expanded, fold] = state(true),
    [zones, zone] = state(true),
    [path, paths] = state(false),
    [racks, rack] = state(true),
    [period, days] = state(30),
    [inspect, detail] = state<any>(null),
    [watch, track] = state(""),
    [picked, mark] = state<string[]>([]);
  useEffect(() => {
    if (!watch) return;
    if (!navigator.geolocation) {
      tell("Location is not supported on this device.");
      track("");
      return;
    }
    let awake,
      closed = false;
    async function hold() {
      if (
        !closed &&
        document.visibilityState === "visible" &&
        navigator.wakeLock
      )
        try {
          awake = await navigator.wakeLock.request("screen");
          if (closed) awake.release();
        } catch {}
    }
    hold();
    document.addEventListener("visibilitychange", hold);
    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        try {
          await request(firm, {
            action: "GPS",
            id: watch,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          refresh();
        } catch (e) {
          tell(e.message);
          track("");
        }
      },
      (e) => {
        tell(e.message);
        track("");
      },
      { enableHighAccuracy: true, maximumAge: 15000 },
    );
    return () => {
      closed = true;
      awake?.release();
      document.removeEventListener("visibilitychange", hold);
      navigator.geolocation.clearWatch(id);
    };
  }, [watch]);
  const ops = account?.ops || [],
    records = (k) => ops.filter((x) => x.kind === k),
    floors = [
      { code: "WH001-F01", name: "Main Warehouse", info: "Ground Floor" },
      ...records("Branch").map((o) => o.detail),
    ];
  const prefix = area === "WH001-F01" ? "" : area + "/",
    keyFor = (c) => prefix + c,
    short = (c) => c?.split("/").pop(),
    stateOf = (c) =>
      records("Layout").find(
        (o) => o.detail.code === area && o.detail.name === short(c),
      )?.detail.info || "Available";
  const codes = base.map(keyFor),
    available = (c) => stateOf(c) === "Available";
  const manager =
      can("Team") ||
      ["Branch Manager", "Warehouse Manager"].includes(account?.me),
    finance = can("Team") || can("Finance"),
    vehicles = records("Vehicle").filter((o) => o.status === "Active");
  const [draft, edit] = state<any>(null),
    [trackId, selectTrack] = state(""),
    [editError, warnRack] = state("");
  const drag = useRef<any>(null);
  const saved = account?.layouts?.find((o) => o.floor === area);
  const editing = draft?.area === area && page === 1 && manager;
  const layout = editing
    ? draft.positions
    : saved?.positions || defaultLayout();
  function beginLayout() {
    route(1);
    rack(true);
    paths(false);
    warnRack("");
    edit({
      area,
      revision: saved?.revision || 0,
      positions: layout,
      undo: [],
      active: 0,
    });
  }
  function moveRack(i, x, y, saveUndo = true) {
    const positions = layout.map((pos, j) =>
      j === i
        ? [
            Math.max(20, Math.min(70.5, Math.round(x * 10) / 10)),
            Math.max(12, Math.min(65, Math.round(y * 10) / 10)),
          ]
        : pos,
    );
    if (!validLayout(positions)) {
      warnRack("Leave a gap between racks.");
      return;
    }
    warnRack("");
    edit({
      ...draft,
      positions,
      active: i,
      undo: saveUndo ? [...draft.undo.slice(-29), layout] : draft.undo,
    });
  }
  function pointerDown(e, i) {
    if (!editing || busy || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const floor = e.currentTarget.parentElement.getBoundingClientRect();
    drag.current = {
      i,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      floor,
      positions: layout,
    };
    edit({ ...draft, active: i, undo: [...draft.undo.slice(-29), layout] });
  }
  function pointerMove(e) {
    const d = drag.current;
    if (!editing || !d || d.id !== e.pointerId) return;
    const [x, y] = d.positions[d.i];
    moveRack(
      d.i,
      x + ((e.clientX - d.x) * 100) / d.floor.width,
      y + ((e.clientY - d.y) * 100) / d.floor.height,
      false,
    );
  }
  async function saveLayout() {
    wait(true);
    try {
      await request(firm, {
        action: "Position",
        floor: area,
        revision: draft.revision,
        positions: layout,
      });
      await refresh();
      edit(null);
      tell("Saved rack positions · " + area);
      setTimeout(() => tell(""), 2500);
    } catch (e) {
      warnRack(e.message);
    } finally {
      wait(false);
    }
  }
  const location = (c) => {
    if (!c) return "—";
    let [r, b] = short(c).split("-"),
      i = Number(b.slice(1)) - 1;
    return (
      (c.includes("/") ? c.split("/")[0] : "WH001-F01") +
      "-A-" +
      r +
      "-L0" +
      (3 - Math.floor(i / 4)) +
      "-B0" +
      ((i % 4) + 1)
    );
  };
  const idOnly = (c) => short(c) || "R01-B01";
  function areaChange(code) {
    edit(null);
    chooseArea(code);
    select((code === "WH001-F01" ? "" : code + "/") + "R01-B01");
    change("");
    z(1);
  }
  const at = (s) => data.find((p) => p.spot === s),
    p = at(sel),
    card = account?.binCards?.find((item) => item.bin === sel),
    unit = data.find((a) => a.id === focus),
    free = codes.filter((c) => !at(c) && available(c)),
    pending = data.filter((a) => a.status === "Awaiting putaway"),
    ready = data.filter((a) => a.status === "Ready for dispatch"),
    out = data.filter((a) => a.status === "Dispatched"),
    events = data
      .flatMap((a) =>
        JSON.parse(a.history).map((h) => ({
          ...h,
          id: a.id,
          customer: a.customer,
        })),
      )
      .sort((a, b) => b.t - a.t);
  function route(i, f = "") {
    filterPlans("All");
    error("");
    edit(null);
    go(i);
    change(f);
    query("");
    toggle(false);
    expand(false);
    show("");
    window.scrollTo(0, 0);
  }
  function locate(c) {
    route(1);
    rack(true);
    chooseArea(c.includes("/") ? c.split("/")[0] : "WH001-F01");
    select(c);
    z(1);
    requestAnimationFrame(() =>
      document
        .querySelector(".rack .selected")
        ?.scrollIntoView({ block: "nearest", inline: "center" }),
    );
  }
  function open(m, a = null) {
    remember(a?.history || "");
    error("");
    pick(a?.id || "");
    show(m);
    dest(
      m === "Assign package"
        ? sel
        : m === "Move package" || m === "Put away"
          ? free[0] || ""
          : "",
    );
    choose("");
    query("");
  }
  async function submit(e) {
    e.preventDefault();
    wait(true);
    error("");
    let form = Object.fromEntries(new FormData(e.target)),
      u = existing ? data.find((a) => a.id === existing) : unit;
    let action = ["Pick", "Release", "Dispatch"].includes(modal)
      ? modal
      : u
        ? "Store"
        : "Receive";
    try {
      let r = await fetch("/api/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firm,
          ...form,
          register: modal === "Create shipment",
          id: u?.id || String(form.id).trim().toUpperCase(),
          history: existing ? u?.history : snapshot,
          action,
          spot: destination || null,
        }),
      });
      let result = await r.json();
      await refresh();
      if (!r.ok) {
        error(result.error);
        return;
      }
      show("");
      if (destination) locate(destination);
      else if (action === "Receive")
        route(modal === "Create shipment" ? 13 : 3);
      tell(
        destination
          ? "Package assigned to " + destination
          : "Package " +
              {
                Pick: "picked",
                Release: "released",
                Dispatch: "dispatched",
                Receive: "received",
              }[action],
      );
      setTimeout(() => tell(""), 3000);
    } catch {
      error("Could not confirm the change. Check your connection and refresh.");
    } finally {
      wait(false);
    }
  }
  let match = (a) =>
    [a.id, a.customer, a.product, a.spot, location(a.spot)]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  let rows = data
    .filter((a) =>
      page === 3
        ? pending.includes(a)
        : page === 4
          ? a.spot ||
            ready.includes(a) ||
            out.includes(a) ||
            a.status === "Packed"
          : page === 1
            ? !a.spot || codes.includes(a.spot)
            : true,
    )
    .filter((a) => !filter || a.status === filter || a.customer === filter);
  let hits = [
    ...data.filter(match),
    ...free.filter((c) => match({ spot: c })).map((spot) => ({ spot })),
  ].slice(0, 8);
  function result(a) {
    a.spot ? locate(a.spot) : open("Package details", a);
  }
  function csv() {
    let file = new Blob([
      [
        [
          "ID",
          "Customer",
          "Contents",
          "Weight kg",
          "Box",
          "Status",
          "Received",
        ],
        ...rows.map((a) => [
          a.id,
          a.customer,
          a.product,
          a.weight,
          a.spot,
          a.status,
          new Date(a.created).toISOString(),
        ]),
      ]
        .map((r) =>
          r
            .map(
              (v) =>
                '"' +
                String(v ?? "")
                  .replace(/"/g, '""')
                  .replace(/^[=+@-]/, "'$&") +
                '"',
            )
            .join(","),
        )
        .join("\n"),
    ]);
    let link = document.createElement("a");
    link.download = "warehouse.csv";
    link.href = URL.createObjectURL(file);
    link.click();
    URL.revokeObjectURL(link.href);
  }
  const activity = (list) => (
    <>
      {list.length ? (
        list.map((h, i) => (
          <button
            className="event"
            key={i}
            onClick={() =>
              open(
                "Package details",
                data.find((a) => a.id === h.id),
              )
            }
          >
            <Box />
            <span>
              <b>{h.id}</b> · {h.label}
              <small>
                {h.customer} · {fmt(h.t)} {h.actor}
              </small>
            </span>
          </button>
        ))
      ) : (
        <div className="empty">
          <History />
          No movements yet
        </div>
      )}
    </>
  );
  const info = (a) => (
    <dl>
      {Object.entries({
        "Package ID": a.id,
        Customer: a.customer,
        Contents: a.product,
        Quantity: a.d?.qty || 1,
        Weight: a.weight + " kg",
        Location: location(a.spot) || "—",
        Status: a.status,
        Received: fmt(a.created),
        "Last moved": fmt(JSON.parse(a.history).at(-1)?.t || a.created),
      }).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{String(v)}</dd>
        </div>
      ))}
    </dl>
  );
  const actions = (a) => (
    <div className="actions">
      {a.spot ? (
        <>
          {can("Store") && (
            <button className="primary" onClick={() => open("Move package", a)}>
              Move package
            </button>
          )}
          {can("Pick") && <button onClick={() => open("Pick", a)}>Pick</button>}
          {can("Release") && (
            <button onClick={() => open("Release", a)}>Release</button>
          )}
        </>
      ) : (
        can("Store") &&
        !["Registered", "Picked up", "Delivered", "Dispatched"].includes(
          a.status,
        ) && (
          <button disabled={!free.length} onClick={() => open("Put away", a)}>
            Put away
          </button>
        )
      )}
      {!["Registered", "Picked up", "Delivered", "Dispatched"].includes(
        a.status,
      ) &&
        can("Dispatch") && (
          <button onClick={() => open("Dispatch", a)}>Dispatch</button>
        )}
      <button onClick={() => open("Print label", a)}>
        <Printer />
        Print label
      </button>
    </div>
  );
  const stats = [
    ["Total boxes", 96, Layers, "blue", 1],
    ["Available", free.length, PackageOpen, "green", 1],
    ["Assigned", 96 - free.length, Box, "yellow", 2, "In storage"],
    ["Awaiting putaway", pending.length, Clock3, "purple", 3],
  ];
  if (problem || !account)
    return (
      <section className="welcome pad">
        <h3>{problem || "Opening warehouse…"}</h3>
        {problem && <Accounts {...{ session, firm, load }} />}
      </section>
    );
  const roles = [
    "Viewer",
    "Operator",
    "Dispatcher",
    "Driver",
    "Accountant",
    "Customer Service",
    "Warehouse Operator",
    "Warehouse Manager",
    "Branch Manager",
    ...(can("Billing") ? ["Manager", "Company Admin"] : []),
  ];
  function invoices(items, admin) {
    return (
      <section className="pad manage">
        <h3>{admin ? "Subscription payments" : "Invoice history"}</h3>
        <p>
          {admin
            ? "Confirm only after verifying receipt of the full amount outside Warehouse."
            : "Select an invoice to print or save a PDF."}
        </p>
        {items.map((b) => (
          <div key={b.id} className="staff">
            <button
              className="link"
              onClick={() => open("Subscription invoice", b)}
            >
              {b.id}
            </button>
            <span>
              {b.name} · {b.plan}
              <small>
                {date(b.created)} · {b.contact}
              </small>
            </span>
            <b>{money(b.amount)}</b>
            {b.status}
            {admin && b.status === "Open" && (
              <button onClick={() => open("Confirm payment", b)}>
                Record payment
              </button>
            )}
          </div>
        ))}
      </section>
    );
  }
  const bill = [...account.bills, ...account.queue].find((b) => b.id === focus);
  const directory = account.directory || [],
    isMap = page === 1,
    agent = account.kind === "Agent",
    moving = data.filter((a) => a.status === "Dispatched"),
    delivered = data.filter((a) => a.status === "Delivered"),
    inBin = data.filter((a) => codes.includes(a.spot)),
    selectedRack = idOnly(sel).slice(0, 3),
    rackIndex = +selectedRack.slice(1) - 1;
  const limited = { 16: 2, 17: 2, 19: 3, 25: 3, 26: 4 }[page] || 1;
  const activeVehicle =
    moving.find((a) => a.id === trackId) ||
    moving
      .slice()
      .sort((a, b) => (b.d?.gps?.t || 0) - (a.d?.gps?.t || 0))
      .find((x) => x.d?.gps) ||
    moving[0];
  const rev = data.reduce((n, a) => n + (a.d?.paid ? a.d.charge : 0), 0);
  const palette = [
    "#0674ed",
    "#00a852",
    "#8545ee",
    "#fb8d13",
    "#fa3457",
    "#ffa900",
  ];
  const kline = (k) => {
    const bins = Array.from({ length: 14 }, () => 0);
    const match = (a) =>
      [
        true,
        !!a.spot,
        a.status === "Dispatched",
        a.status === "Delivered",
        a.status === "Awaiting putaway",
        !!a.d?.paid,
      ][k];
    data.filter(match).forEach((a) => {
      const age = Math.floor((Date.now() - a.created) / 86400000);
      if (age >= 0 && age < 14) bins[13 - age] += k === 5 ? a.d.charge : 1;
    });
    const max = Math.max(1, ...bins);
    return (
      <div className="kline">
        <div>Last 14 days</div>
        <svg viewBox="0 0 90 30">
          <polyline
            points={bins
              .map((n, i) => i * 6.8 + "," + (27 - (n / max) * 24))
              .join(" ")}
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
          />
        </svg>
      </div>
    );
  };
  const metrics = isMap
    ? [
        ["Total Packages", data.length, Package, 2],
        ["In Storage", inBin.length, Box, 2, "In storage"],
        ["Awaiting Putaway", pending.length, Clock3, 3],
        ["Available Locations", free.length, Grid2X2, 1],
        ["Occupied Locations", inBin.length, Boxes, 1],
        ["Pending Picks", ready.length, ShoppingCart, 4],
      ]
    : page === 12
      ? [
          [
            "Companies",
            directory.filter((x) => x.kind === "Company").length,
            Building2,
          ],
          ["Agents", directory.filter((x) => x.kind === "Agent").length, Users],
          ["Users & seats", directory.reduce((s, a) => s + a.seats, 0), Users],
          ["Shipments", directory.reduce((s, a) => s + a.volume, 0), Box],
          [
            "Open invoices",
            account.queue.filter((a) => a.status === "Open").length,
            ReceiptText,
            11,
          ],
          [
            "Paid (TZS)",
            account.queue
              .reduce((s, a) => s + (a.paid ? a.amount : 0), 0)
              .toLocaleString(),
            CreditCard,
            11,
          ],
        ]
      : [
          ["Total Shipments", data.length, Package, 2],
          ["Active Storage", data.filter((x) => x.spot).length, Warehouse, 1],
          ["In Transit", moving.length, Truck, 4, "Dispatched"],
          ["Delivered", delivered.length, CheckCircle, 2, "Delivered"],
          ["Pending Actions", pending.length, AlertTriangle, 3],
          ["Revenue (TZS)", rev.toLocaleString(), CreditCard, 18],
        ];
  const specials = [
    "Super Admin",
    "Pickup Management",
    "Delivery Management",
    "Storage Bookings",
    "Drivers & Vehicles",
    "Routes & Coverage",
    "Invoices & Payments",
    "Branches",
    "Map Designer",
    "Cycle Counts",
    "Notifications",
    "Settings",
    "Support",
    "Pricing",
    "Fleet Maintenance",
    "Live Tracking",
    "Agent Dashboard",
  ];
  const planIndex = Object.keys(plans).indexOf(account.effective);
  const editAccount = (mode) => {
    setAccountDraft({kind:account.kind, name: account.name, revision:account.accountRevision,
      billingEmail:account.contact,...account.profile});
    open(mode);
  };
  function comparePlans(direction) {
    route(10);
    filterPlans(direction);
  }
  const accountBar = can("Billing") && (
    <section className="accountBar">
      <div className="accountSummary">
        <span className="accountIcon">{agent ? <UserRoundCog/> : <Building2/>}</span>
        <div><b>{account.name}</b>
          <small>{account.effective} plan · {account.members.length+1}/{account.limit} users · {account.used}/{account.cap} shipments</small>
        </div>
      </div>
      <div className="accountButtons">
        <button onClick={()=>editAccount("Edit account")}><Pencil/>Edit account</button>
        {planIndex < Object.keys(plans).length-1 && <button className="primary" onClick={()=>comparePlans("Upgrade")}><ArrowUp/>Upgrade</button>}
        {planIndex > 0 && <button onClick={()=>comparePlans("Downgrade")}><ArrowDown/>Downgrade</button>}
        {firm !== "main" && <button className="dangerLink" onClick={()=>editAccount("Delete account")}><Trash2/>Delete account</button>}
      </div>
    </section>
  );
  const accountRows = directory.filter(a=>
    (kindFilter==="All" || a.kind===kindFilter) &&
    (stateFilter==="All" || a.state===stateFilter) &&
    [a.name,a.contact,a.plan,a.id].join(" ").toLowerCase().includes(directorySearch.trim().toLowerCase()));
  const target = accountDraft?.id && ["Manage account","Edit account","Delete account","Upgrade","Downgrade","Suspend","Reactivate"].includes(modal) ? accountDraft : null;
  const submitAccount = (action,fields) => manage((target ? "Admin" : "")+action,
    {...fields, revision:accountDraft.revision});
  const title =
    page === 0
      ? agent
        ? "Agent Dashboard"
        : "Company Dashboard"
      : page >= 12
        ? specials[page - 12]
        : [
            "Dashboard",
            "Warehouse Map",
            "Shipments",
            "Receiving & Putaway",
            "Transfers & Picking",
            "Customers",
            "Stock Movements",
            "Reports & Analytics",
            "Businesses",
            "Users & Permissions",
            "Subscription",
            "Billing Admin",
          ][page];
  const line = (i, I, name, sub = false) => (
    <button
      key={name}
      className={(page === i ? "active " : "") + (sub ? "sub" : "")}
      onClick={() => route(i)}
    >
      <I />
      {name}
    </button>
  );
  const button = (label, I, fn, sub = false) => (
    <button className={sub ? "sub" : ""} onClick={fn}>
      <I />
      {label}
    </button>
  );
  const group = {
    13: "Pickup",
    14: "Delivery",
    15: "Storage",
    16: "Vehicle",
    17: "Route",
    19: "Branch",
    20: "Layout",
    21: "Count",
    22: "Notice",
    24: "Support",
    25: "Rate",
    26: "Maintenance",
  }[page];
  const readForm = (e) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };
  const tabs = [
    "",
    "In storage",
    "Awaiting putaway",
    "Ready for dispatch",
    "Dispatched",
    "Delivered",
  ];
  const addon = unit && (
    <>
      {unit.d?.to && (
        <p>
          {unit.d.from} → {unit.d.to} · {unit.d.vehicle} {unit.d.eta}
        </p>
      )}
      {unit.d?.proof && <p>Delivery proof · {unit.d.proof}</p>}
      {unit.d?.charge && (
        <p>
          Invoice · {money(unit.d.charge)} · {unit.d.paid ? "Paid" : "Due"}
        </p>
      )}
      {unit.status === "Dispatched" && (
        <>
          <Geo gps={unit.d?.gps} from={unit.d?.from} to={unit.d?.to} />
          {(can("Dispatch") || account.me === "Driver") && (
            <>
              <button
                disabled={account.tier < 4}
                title={
                  account.tier < 4
                    ? "Requires Professional"
                    : "Share location until stopped or page closed"
                }
                onClick={() => track(watch ? "" : unit.id)}
              >
                {watch ? "Stop sharing GPS" : "Share this device’s GPS"}
              </button>
              <form
                onSubmit={(e) => {
                  let d = readForm(e);
                  track("");
                  manage("Deliver", { id: unit.id, ...d });
                }}
              >
                <label>
                  Recipient and delivery proof reference
                  <input name="proof" required />
                </label>
                <button className="primary">Confirm delivery</button>
              </form>
            </>
          )}
        </>
      )}
      {can("Store") &&
        ["Registered", "Picked up", "Ready for dispatch"].includes(
          unit.status,
        ) && (
          <button
            className="primary"
            onClick={() => manage("Stage", { id: unit.id })}
          >
            {
              {
                Registered: "Confirm pickup",
                "Picked up": "Receive into warehouse",
                "Ready for dispatch": "Confirm packing",
              }[unit.status]
            }
          </button>
        )}
      {account.tier >= 2 && can("Dispatch") && unit.status !== "Delivered" && (
        <details>
          <summary>Assign driver & route</summary>
          {vehicles.length ? (
            <form
              onSubmit={(e) =>
                manage("Allocate", { id: unit.id, ...readForm(e) })
              }
            >
              <label>
                Vehicle
                <select name="vehicle">
                  {vehicles.map((v) => (
                    <option value={v.id} key={v.id}>
                      {v.detail.name} · {v.detail.driver}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Origin
                <input name="from" defaultValue={unit.d?.from} />
              </label>
              <label>
                Destination
                <input name="to" defaultValue={unit.d?.to} />
              </label>
              <label>
                Estimated arrival
                <input type="date" name="eta" />
              </label>
              <button>Assign vehicle</button>
            </form>
          ) : (
            <button onClick={() => route(16)}>Drivers & vehicles</button>
          )}
        </details>
      )}
      {manager && (
        <details>
          <summary>Customer access</summary>
          <form
            onSubmit={(e) => manage("Link", { id: unit.id, ...readForm(e) })}
          >
            <label>
              Authorized customer email
              <input
                type="email"
                required
                name="client"
                defaultValue={unit.d?.client}
              />
            </label>
            <button>Update access</button>
          </form>
        </details>
      )}
      {finance && account.tier >= 3 && (
        <details>
          <summary>Customer invoice</summary>
          {!unit.d?.charge ? (
            <form
              onSubmit={(e) =>
                manage("Charge", { id: unit.id, ...readForm(e) })
              }
            >
              <label>
                Charge in TZS
                <input name="amount" required type="number" min="1" />
              </label>
              <button>Issue invoice</button>
            </form>
          ) : (
            <>
              <button onClick={() => open("Customer invoice", unit)}>
                View invoice
              </button>
              {!unit.d.paid && (
                <form
                  onSubmit={(e) =>
                    manage("Settle", { id: unit.id, ...readForm(e) })
                  }
                >
                  <label>
                    Verified payment reference
                    <input required name="reference" />
                  </label>
                  <button>Record full payment</button>
                </form>
              )}
            </>
          )}
        </details>
      )}
      {err && <p className="notice">{err}</p>}
    </>
  );
  return (
    <>
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <div>
            <Box />
          </div>
          <span>
            SWAHIVO<small>Logistics OS</small>
          </span>
        </div>

        {line(0, LayoutDashboard, agent ? "Agent Dashboard" : "Dashboard")}
        {!isMap && <h6>Operations</h6>}
        {line(2, Package, "Shipments")}
        {!isMap &&
          can("Receive") &&
          button("Create Shipment", Plus, () => open("Create shipment"))}
        {!isMap && line(13, Truck, "Pickup Management")}
        {!isMap && line(14, Truck, "Delivery Management")}
        <button
          className={isMap ? "active" : ""}
          onClick={() => fold(!expanded)}
        >
          <Warehouse />
          {isMap ? "Warehouse" : "Warehouse Management"}
          <ChevronDown />
        </button>
        {expanded && (
          <>
            {line(7, ChartColumn, "Overview", true)}
            {line(1, Box, "Warehouse Map", true)}
            {manager && line(20, Grid2X2, "Map Designer", true)}
            {button(
              "Racks & Bins",
              Layers,
              () => {
                route(1);
                expand(true);
              },
              true,
            )}
            {line(3, ArrowDownToLine, "Receiving & Putaway", true)}
            {button(
              "QR Labels & Scanner",
              ScanLine,
              () => open("Scan QR"),
              true,
            )}
            {button(
              "Locate Package",
              MapPin,
              () => {
                toggle(false);
                document.getElementById("search")?.focus();
              },
              true,
            )}
            {line(4, Boxes, "Transfers & Picking", true)}
            {line(21, Grid2X2, "Cycle Counts", true)}
            {line(6, History, "Stock Movements", true)}
            {line(15, PackageOpen, "Storage Bookings", true)}
          </>
        )}
        {line(5, Users, "Customers")}
        {line(16, Truck, "Drivers & Vehicles")}
        {line(17, Map, "Routes & Coverage")}
        {line(27, LocateFixed, "Live Tracking")}
        {line(26, Settings2, "Fleet Maintenance")}
        <h6>Finance</h6>
        {line(25, ReceiptText, "Quotes & Pricing")}
        {line(18, CreditCard, "Invoices & Payments")}
        {line(7, ChartColumn, "Reports & Analytics")}
        <h6>System</h6>
        {account.admin && line(12, LayoutDashboard, "Super Admin")}
        {line(19, Building2, "Branches")}
        {can("Team") && line(9, Users, "Users & Permissions")}
        {line(8, Building2, "Businesses")}
        {can("Billing") && line(10, CreditCard, "Subscription")}
        {account.admin && line(11, ReceiptText, "Billing Admin")}
        {line(22, Bell, "Notifications")}
        {line(24, Users, "Support")}
        {line(23, Settings2, "Settings")}
      </aside>
      {menu && <div className="shade" onClick={() => toggle(false)} />}

      <main>
        <header>
          <button className="mobile" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <div className="search">
            <Search />
            <input
              id="search"
              placeholder="Search packages, customers or boxes..."
              value={q}
              onChange={(e) => query(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && hits.length && q) result(hits[0]);
                if (e.key === "Escape") query("");
              }}
            />
            <button
              className="primary"
              onClick={() => q && hits.length && result(hits[0])}
            >
              <Search />
            </button>
            {q && (
              <section>
                {hits.map((a) => (
                  <button key={a.id || a.spot} onClick={() => result(a)}>
                    {a.id} {a.customer} · {a.spot || a.status}
                  </button>
                ))}
                {!hits.length && "No results"}
              </section>
            )}
          </div>
          {isMap && (
            <>
              <button className="scan" onClick={() => open("Scan QR")}>
                <ScanLine />
                Scan QR
              </button>
              <label className="choose">
                Warehouse
                <select
                  value={area.split("-")[0]}
                  onChange={(e) =>
                    areaChange(
                      floors.find((a) => a.code.startsWith(e.target.value))
                        .code,
                    )
                  }
                >
                  {floors
                    .filter(
                      (a, i) =>
                        i ===
                        floors.findIndex(
                          (v) => v.code.slice(0, 5) === a.code.slice(0, 5),
                        ),
                    )
                    .map((a) => (
                      <option key={a.code} value={a.code.slice(0, 5)}>
                        {a.code.slice(0, 5)} - {a.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="choose">
                Floor
                <select
                  value={area}
                  onChange={(e) => areaChange(e.target.value)}
                >
                  {floors
                    .filter((a) => a.code.slice(0, 5) === area.slice(0, 5))
                    .map((a) => (
                      <option key={a.code} value={a.code}>
                        {a.code.slice(-3)} - {a.info}
                      </option>
                    ))}
                </select>
              </label>
            </>
          )}
          <button
            className="plain"
            title="Notifications"
            onClick={() => route(22)}
          >
            <Bell />
            {ops.filter((o) => o.status === "Open").length || ""}
          </button>
          <button className="profile" onClick={() => route(8)}>
            <span className="avatar">
              {account.me.slice(0, 2).toUpperCase()}
            </span>
            <span>
              {account.name}
              <small>{account.me}</small>
            </span>
            <ChevronDown />
          </button>
        </header>
        <article>
          {!isMap && (
            <div className="title">
              <div>
                <h1>{title}</h1>
                <small>
                  {page === 0
                    ? "Welcome back! Here’s what’s happening with your logistics operations today."
                    : account.name + " · " + account.effective}
                </small>
              </div>
              {can("Receive") && page < 8 && (
                <button
                  className="primary"
                  onClick={() =>
                    open(page === 3 ? "Receive package" : "Create shipment")
                  }
                >
                  <Plus />
                  {page === 3 ? "Receive package" : "Create Shipment"}
                </button>
              )}
            </div>
          )}
          {page === 20 && manager && (
            <button className="primary" onClick={beginLayout}>
              Position racks · {area}
            </button>
          )}
          {watch && (
            <button onClick={() => track("")}>
              Sharing GPS for {watch} · Keep this page open · Stop sharing
            </button>
          )}

          {account.locked && (
            <p className="notice">
              Read only · The business owner must renew the subscription or
              settle an overdue invoice.
            </p>
          )}
          {err && !modal && <p className="notice">{err}</p>}
          {[0,8,10].includes(page) && accountBar}
          {page === 8 && (
            <section className="pad manage">
              <button className="primary" onClick={portal}>
                Customer dashboard & service requests
              </button>
              <Accounts {...{ firm, session, load }} />
            </section>
          )}
          {page === 9 && can("Team") && (
            <section className="pad manage">
              <h3>
                {account.members.length + 1} of {account.limit} users ·{" "}
                {account.effective}
              </h3>
              <p>
                The owner and pending invitations each use one seat. Staff must
                also have access to this private site. Give them the site link
                and ask them to sign in with the invited email, then open
                Businesses to join. No email is sent. The site owner must grant
                site access separately.
              </p>
              <form
                className="actions"
                onSubmit={(e) => {
                  e.preventDefault();
                  manage(
                    "Invite",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <input
                  type="email"
                  required
                  name="email"
                  placeholder="Staff email"
                />
                <select name="role">
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <button
                  className="primary"
                  disabled={busy || account.members.length + 1 >= account.limit}
                >
                  Add staff
                </button>
              </form>
              <div className="staff">
                <b>{account.contact}</b>Owner
              </div>
              {account.members.map((m) => (
                <div className="staff" key={m.email}>
                  <b>{m.email}</b>
                  {m.status}
                  {m.email === account.email ||
                  (m.role === "Manager" && !can("Billing")) ? (
                    m.role
                  ) : (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) =>
                          manage("Role", {
                            email: m.email,
                            role: e.target.value,
                          })
                        }
                      >
                        {roles.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          if (confirm("Remove access for " + m.email + "?"))
                            manage("Remove", { email: m.email });
                        }}
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              ))}
              <h3>Role permissions</h3>
              <p>
                Every role can search, view and export inventory and print
                labels.
              </p>
              {Object.entries(permissions).map(([role, list]) => (
                <div className="staff" key={role}>
                  <b>{role}</b>
                  {list.join(" · ") || "Read only"}
                </div>
              ))}
              <p>
                Store includes moving packages. Managers can manage non-manager
                staff. Only owners manage managers and subscriptions.
              </p>
              {account.audit.length > 0 && (
                <>
                  <h3>Recent account changes</h3>
                  {account.audit.map((a, i) => (
                    <p key={i}>
                      {fmt(a.stamp)} · {a.actor} · {a.detail}
                    </p>
                  ))}
                </>
              )}
            </section>
          )}
          {page === 10 && can("Billing") && (
            <>
              <section className="pad manage">
                <h3>
                  {account.effective} ·{" "}
                  {account.locked
                    ? "Read only"
                    : account.renew
                      ? "Renews"
                      : "Ends"}{" "}
                  {date(account.until)}
                </h3>
                <p>
                  {account.members.length + 1} / {account.limit} users ·{" "}
                  {account.used} / {account.cap.toLocaleString()} shipments this
                  month
                </p>
                <p>
                  Each new package counts once. Usage resets on the first day of
                  each month in Tanzania. Pay invoices separately and give the
                  administrator your payment reference. Unpaid accounts become
                  read-only at the end of the term.
                </p>
                <button
                  onClick={() => {
                    if (
                      account.renew
                        ? confirm(
                            "Stop future renewals? Current invoices remain due.",
                          )
                        : true
                    )
                      manage(account.renew ? "Cancel" : "Subscribe", {
                        plan: account.effective,
                      });
                  }}
                >
                  {account.renew ? "Cancel renewal" : "Restart subscription"}
                </button>
              </section>
              <section className="pad manage">
                <div className="plansHead">
                  <h3>{planFilter==="All" ? "Available plans" : planFilter+" options"}</h3>
                  {planFilter!=="All" && <button onClick={()=>filterPlans("All")}>Show all plans</button>}
                </div>
                <p>
                  Choose a plan for this workspace. Changes take effect
                  immediately. No payment is collected here.
                </p>
                <div className="plans">
                  {Object.entries(plans).map(([name, base], i) => {
                    if ((planFilter==="Upgrade" && i<=planIndex) || (planFilter==="Downgrade" && i>=planIndex)) return null;
                    const custom = i === 4,
                      terms = custom ? account.quote : base,
                      current = account.effective === name,
                      quoted = !!terms?.price;
                    const reason = current || !quoted ? "" :
                      account.members.length+1 > terms.seats ? "Reduce users and invitations to "+terms.seats+" or fewer." :
                      account.used > terms.cap ? "Monthly usage exceeds this plan. Try again next month." :
                      account.locked && account.bills.some(b=>b.status==="Open") ? "Settle your overdue invoice first." : "";
                    return (
                      <div key={name} className={current ? "current" : ""}>
                        <h3>{name}</h3>
                        <strong>
                          {quoted ? money(terms.price) : "Custom quote"}
                        </strong>
                        <small>
                          {quoted
                            ? "per month · " +
                              terms.seats +
                              " users · " +
                              terms.cap.toLocaleString() +
                              " shipments/month"
                            : "Custom users · Custom shipments"}
                        </small>
                        <ul>
                          {i > 0 && (
                            <li>
                              Everything in {Object.keys(plans)[i - 1]}, plus
                            </li>
                          )}
                          {base.features.map((v) => (
                            <li key={v}>{v}</li>
                          ))}
                        </ul>
                        {reason && <small className="planReason">{reason}</small>}
                        <button
                          disabled={
                            busy || current || !!reason || (custom && !!terms && !quoted)
                          }
                          className={current ? "" : "primary"}
                          onClick={() => {
                            if (!quoted) manage("Request");
                            else if (
                              confirm(
                                "Switch to " +
                                  name +
                                  " now for " +
                                  money(terms.price) +
                                  " per month? A new full month starts today. Unpaid current invoices will be replaced. No credit for previous payments.",
                              )
                            )
                              manage("Subscribe", { plan: name, revision:account.accountRevision });
                          }}
                        >
                          {current
                            ? "Current plan"
                            : custom && !quoted
                              ? terms
                                ? "Quote requested"
                                : "Request quote"
                              : (i >
                                Object.keys(plans).indexOf(account.effective)
                                  ? "Upgrade to "
                                  : "Downgrade to ") + name}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p>Shipment and seat limits apply to the entire business.</p>
              </section>
              {invoices(account.bills, false)}
            </>
          )}
          {page === 11 && account.admin && (
            <>
              {account.quotes.map((a) => (
                <section className="pad manage" key={a.firm}>
                  <h3>Enterprise quote · {a.name}</h3>
                  <p>{a.contact}</p>
                  <form
                    className="actions"
                    onSubmit={(e) => {
                      e.preventDefault();
                      let d = new FormData(e.currentTarget);
                      manage("Quote", {
                        id: a.firm,
                        price: Number(d.get("price")),
                        cap: Number(d.get("cap")),
                        seats: Number(d.get("seats")),
                      });
                    }}
                  >
                    {["price", "seats", "cap"].map((name, i) => (
                      <label key={name}>
                        {["Monthly TZS", "Users", "Shipments/month"][i]}
                        <input type="number" name={name} min={1} required />
                      </label>
                    ))}
                    <button className="primary">Issue quote</button>
                  </form>
                </section>
              ))}
              {invoices(account.queue, true)}
            </>
          )}
          {[0, 1, 7, 12].includes(page) && (
            <div className={"stats " + (isMap ? "compact" : "")}>
              {metrics.map(([name, n, I, i, f]: any, k) => (
                <button
                  style={
                    {
                      "--tone":
                        palette[
                          (isMap ? [0, 1, 3, 0, 4, 2] : [0, 1, 2, 3, 4, 5])[k]
                        ],
                    } as any
                  }
                  key={name}
                  onClick={() => route(i ?? 12, f)}
                >
                  <span>
                    <I />
                  </span>
                  <div>
                    {name}
                    <strong>{n}</strong>
                  </div>
                  {[0, 7].includes(page) && kline(k)}
                </button>
              ))}
            </div>
          )}
          {page === 12 && account.admin && (
            <>
              <section>
                <div className="bar">
                  <h3>Companies & individual agents</h3>
                  <button onClick={() => route(11)}>Billing admin</button>
                </div>
                <div className="directoryTools">
                  <input aria-label="Search accounts" type="search" placeholder="Search name, owner, plan or ID" value={directorySearch} onChange={e=>findAccount(e.target.value)}/>
                  <select aria-label="Account type" value={kindFilter} onChange={e=>filterKind(e.target.value)}>
                    <option value="All">All types</option><option>Company</option><option>Agent</option>
                  </select>
                  <select aria-label="Account status" value={stateFilter} onChange={e=>filterState(e.target.value)}>
                    <option value="All">All statuses</option><option>Active</option><option>Suspended</option>
                  </select>
                  <small>{accountRows.length} of {directory.length} accounts</small>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Company",
                          "Type",
                          "Owner",
                          "Plan",
                          "Users",
                          "Shipments",
                          "Status",
                          "Actions",
                        ].map((v) => (
                          <th key={v}>{v}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {!accountRows.length && <tr><td colSpan={8}>No accounts match these filters.</td></tr>}
                      {accountRows.map((a) => (
                        <tr key={a.id}>
                          <td>{a.name}</td>
                          <td>{a.kind}</td>
                          <td>{a.contact}</td>
                          <td>{a.plan}</td>
                          <td>{a.seats}</td>
                          <td>{a.volume}</td>
                          <td><span className={a.state==="Active"?"green":"yellow"}>{a.state}</span></td>
                          <td>
                            <button
                              onClick={async () => {
                                try {
                                  detail(
                                    await request(firm, {
                                      action: "Inspect",
                                      id: a.id,
                                    }),
                                  );
                                } catch (e) {
                                  error(e.message);
                                }
                              }}
                            >
                              View dashboard
                            </button>
                            {a.id !== "main" ? (
                              <button className="primary" aria-label={"Manage "+a.name} onClick={()=>{
                                setAccountDraft({...a,billingEmail:a.contact,...a.profile});
                                open("Manage account");
                              }}>Manage</button>
                            ) : <small> Platform account</small>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              {inspect && (
                <section className="pad manage">
                  <h3>
                    {inspect.target.name} · {inspect.target.plan}
                  </h3>
                  <p>
                    {inspect.target.contact} · {inspect.items.length} shipments
                    · {new Set(inspect.items.map((a) => a.customer)).size}{" "}
                    customers · {inspect.items.filter((a) => a.spot).length}{" "}
                    occupied · {inspect.branches.length + 1} locations
                  </p>
                  <h3>Users</h3>
                  <p>{inspect.target.contact} · Owner</p>
                  {inspect.staff.map((a) => (
                    <p key={a.email}>
                      {a.email} · {a.role}
                    </p>
                  ))}
                  <h3>Recent shipments</h3>
                  {inspect.items.slice(0, 20).map((a) => (
                    <p key={a.id}>
                      {a.id} · {a.customer} · {a.status}
                    </p>
                  ))}
                  <h3>Audit log</h3>
                  {inspect.history.map((a, i) => (
                    <p key={i}>
                      {fmt(a.stamp)} · {a.detail} · {a.actor}
                    </p>
                  ))}
                </section>
              )}
            </>
          )}
          {[0, 7].includes(page) && (
            <div className="overview">
              <section className="pad">
                <div className="bar">
                  <h3>Shipments Overview</h3>
                  <select
                    value={period}
                    onChange={(e) => days(+e.target.value)}
                  >
                    {[7, 14, 30, 90].map((i) => (
                      <option key={i} value={i}>
                        Last {i} days
                      </option>
                    ))}
                  </select>
                </div>
                <Trend rows={data} days={period} />
              </section>
              <section className="pad">
                <h3>Warehouse Capacity</h3>
                <div className="capacity">
                  <div
                    className="donut"
                    style={{
                      background:
                        "conic-gradient(#0969ed " +
                        (inBin.length / 96) * 100 +
                        "%,#e4ebf4 0)",
                    }}
                  >
                    <b>
                      {Math.round((inBin.length / 96) * 100)}%
                      <small>Occupied</small>
                    </b>
                  </div>
                  <div>
                    <p>Occupied　{inBin.length}</p>
                    <p>Available　{free.length}</p>
                    <b>Total capacity　96</b>
                  </div>
                </div>
                {floors.map((a) => (
                  <button
                    className="usage"
                    key={a.code}
                    onClick={() => {
                      areaChange(a.code);
                      route(1);
                    }}
                  >
                    {a.name} · {a.code}
                    <progress
                      max={96}
                      value={
                        data.filter(
                          (v) =>
                            v.spot &&
                            (v.spot.includes("/")
                              ? v.spot.startsWith(a.code)
                              : a.code === "WH001-F01"),
                        ).length
                      }
                    />
                  </button>
                ))}
              </section>
              <section className="pad">
                <div className="bar">
                  <h3>Live Tracking</h3>
                  <button className="link" onClick={() => route(27)}>
                    View All
                  </button>
                </div>
                <Geo
                  gps={activeVehicle?.d?.gps}
                  from={activeVehicle?.d?.from}
                  to={activeVehicle?.d?.to}
                />
              </section>
              <section className="pad">
                <h3>Storage Bookings</h3>
                <div className="counts">
                  {["Open", "Approved", "Rejected", "Completed"].map((v) => (
                    <button key={v} onClick={() => route(15)}>
                      <b>
                        {
                          records("Storage").filter((x) => x.status === v)
                            .length
                        }
                      </b>
                      {v}
                    </button>
                  ))}
                </div>
              </section>
              <section className="pad">
                <h3>Recent Invoices</h3>
                <div className="counts">
                  {["Unpaid", "Paid"].map((v) => (
                    <button key={v} onClick={() => route(18)}>
                      <b>
                        {
                          data.filter(
                            (a) => a.d?.charge && !!a.d.paid === (v === "Paid"),
                          ).length
                        }
                      </b>
                      {v}
                    </button>
                  ))}
                </div>
              </section>
              <section className="activity">
                <div className="bar">
                  <h3>Recent Activities</h3>
                  <button className="link" onClick={() => route(6)}>
                    View All
                  </button>
                </div>
                {activity(events.slice(0, 5))}
              </section>
            </div>
          )}
          {group && limited > account.tier && (
            <p className="notice">
              Available on {Object.keys(plans)[limited - 1]} or higher.
            </p>
          )}
          {group && (
            <section className="pad manage">
              <h3>{title}</h3>
              {limited <= (account.tier || 5) &&
                ((manager &&
                  [
                    "Branch",
                    "Layout",
                    "Vehicle",
                    "Route",
                    "Notice",
                    "Maintenance",
                  ].includes(group)) ||
                  (group === "Count" && can("Store")) ||
                  (group === "Rate" && finance)) && (
                  <form
                    onSubmit={(e) =>
                      manage("Record", { kind: group, ...readForm(e) })
                    }
                  >
                    {group === "Layout" ? (
                      <>
                        <label>
                          Floor
                          <select
                            value={area}
                            name="code"
                            onChange={(e) => areaChange(e.target.value)}
                          >
                            {floors.map((a) => (
                              <option key={a.code}>{a.code}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Location
                          <select name="name" defaultValue={short(sel)}>
                            {base.map((c) => (
                              <option key={c}>{c}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          State
                          <select name="info">
                            <option>Blocked</option>
                            <option>Disabled</option>
                            <option>Available</option>
                          </select>
                        </label>
                      </>
                    ) : (
                      <>
                        <label>
                          {
                            {
                              Vehicle: "Vehicle registration",
                              Branch: "Branch or warehouse name",
                              Route: "Route name",
                              Maintenance: "Vehicle registration",
                              Rate: "Service or storage rate",
                              Count: "Location code",
                              Notice: "Subject",
                            }[group]
                          }
                          <input name="name" required />
                        </label>
                        {group === "Branch" && (
                          <label>
                            Warehouse and floor code
                            <input
                              name="code"
                              placeholder="WH002-F01"
                              required
                            />
                          </label>
                        )}
                        {group === "Vehicle" && (
                          <label>
                            Driver account email
                            <input required name="driver" type="email" />
                          </label>
                        )}
                        <label>
                          {
                            {
                              Vehicle: "Driver name and capacity",
                              Branch: "Floor name",
                              Route: "Origin, destination and via points",
                              Maintenance:
                                "Service notes and next service date",
                              Rate: "Price in TZS and unit",
                              Count: "Actual count and discrepancies",
                              Notice: "Message",
                            }[group]
                          }
                          <input required name="info" />
                        </label>
                      </>
                    )}
                    <button className="primary" disabled={busy}>
                      Save {group.toLowerCase()}
                    </button>
                  </form>
                )}
              {["Pickup", "Delivery", "Storage", "Support"].includes(group) && (
                <button onClick={portal}>Request service</button>
              )}
              {records(group).map((o) => (
                <div key={o.id} className="staff">
                  <b>
                    {o.detail.name} · {o.detail.info || o.detail.notes}
                  </b>
                  {o.detail.code} {o.detail.driver} {o.actor} · {fmt(o.created)}{" "}
                  · {o.status}
                  {o.status === "Open" &&
                    ["Approved", "Rejected"].map((s) => (
                      <button
                        key={s}
                        onClick={() =>
                          manage("Resolve", { id: o.id, status: s })
                        }
                      >
                        {s === "Approved" ? "Approve" : "Reject"}
                      </button>
                    ))}
                  {o.status === "Approved" && (
                    <button
                      onClick={() =>
                        manage("Resolve", { id: o.id, status: "Completed" })
                      }
                    >
                      Complete
                    </button>
                  )}
                  {manager &&
                    o.status === "Active" &&
                    !["Branch", "Layout"].includes(group) && (
                      <button
                        onClick={() =>
                          manage("Resolve", { id: o.id, status: "Closed" })
                        }
                      >
                        Close
                      </button>
                    )}
                </div>
              ))}
              {!records(group).length && <p>No records yet.</p>}
            </section>
          )}
          {page === 23 && (
            <section className="pad manage">
              <h3>{account.name}</h3>
              <p>
                {account.email} · {account.me}
              </p>
              <button onClick={() => route(8)}>Manage accounts</button>
              <button onClick={portal}>Customer dashboard</button>
              <p>
                Mapbox routing ·{" "}
                {account.mapToken ? "Configured" : "Unavailable"}
              </p>
            </section>
          )}
          {[13, 14, 18, 27].includes(page) && (
            <section className="pad">
              <h3>{page === 18 ? "Customer invoices" : "Shipments"}</h3>
              {page === 27 && moving.length > 0 && (
                <label>
                  Tracking shipment
                  <select
                    value={activeVehicle?.id}
                    onChange={(e) => selectTrack(e.target.value)}
                  >
                    {moving.map((a) => (
                      <option value={a.id} key={a.id}>
                        {a.id} · {a.d?.vehicle || a.customer} · {a.d?.to}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {page === 27 && (
                <Geo
                  gps={activeVehicle?.d?.gps}
                  from={activeVehicle?.d?.from}
                  to={activeVehicle?.d?.to}
                />
              )}
              {data
                .filter((a) =>
                  page === 13
                    ? ["Registered", "Picked up"].includes(a.status)
                    : page === 18
                      ? a.d?.charge || finance
                      : page === 27
                        ? a.status === "Dispatched"
                        : [
                            "Dispatched",
                            "Delivered",
                            "Packed",
                            "Ready for dispatch",
                          ].includes(a.status),
                )
                .map((a) => (
                  <button
                    className="event"
                    key={a.id}
                    onClick={() => open("Package details", a)}
                  >
                    {a.id} · {a.customer} · {a.status} · {a.d?.vehicle}{" "}
                    {a.d?.charge
                      ? money(a.d.charge) + (a.d.paid ? " Paid" : " Due")
                      : ""}
                  </button>
                ))}
            </section>
          )}
          {isMap && (
            <div className="workspace">
              <section className={big ? "map big" : "map"}>
                <div className="bar">
                  {editing ? (
                    <div className="editbar">
                      <b>Drag racks · {area}</b>
                      <button
                        disabled={!draft.undo.length || busy}
                        onClick={() =>
                          edit({
                            ...draft,
                            positions: draft.undo.at(-1),
                            undo: draft.undo.slice(0, -1),
                          })
                        }
                      >
                        Undo
                      </button>
                      <button
                        disabled={busy}
                        onClick={() =>
                          edit({
                            ...draft,
                            positions: defaultLayout(),
                            undo: [...draft.undo, layout],
                          })
                        }
                      >
                        Reset
                      </button>
                      <button disabled={busy} onClick={() => edit(null)}>
                        Cancel
                      </button>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={saveLayout}
                      >
                        Save layout
                      </button>
                      {editError && <small role="alert">{editError}</small>}
                    </div>
                  ) : (
                    <>
                      <select
                        value={path ? "Path" : "Map"}
                        onChange={(e) => paths(e.target.value === "Path")}
                      >
                        <option value="Map">View: Operational Map</option>
                        <option>Path</option>
                      </select>
                      <div className="tools">
                        <button
                          title="Zoom in"
                          onClick={() => z(Math.min(3, zoom + 0.25))}
                        >
                          <Plus />
                        </button>
                        <button
                          title="Zoom out"
                          onClick={() => z(Math.max(1, zoom - 0.25))}
                        >
                          <Minus />
                        </button>
                        <button onClick={() => z(1)}>Fit</button>
                        <button
                          aria-pressed={zones}
                          onClick={() => zone(!zones)}
                        >
                          <MapPin />
                          Zones
                        </button>
                        <button
                          aria-pressed={racks}
                          onClick={() => rack(!racks)}
                        >
                          <Grid2X2 />
                          Racks
                        </button>
                        <button onClick={() => paths(!path)}>↔ Path</button>
                        <button onClick={() => label(!labels)}>
                          <Layers />
                          Labels
                        </button>
                        <button title="Expand map" onClick={() => expand(!big)}>
                          {big ? <Minimize /> : <Maximize />}
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <div className="scroll">
                  <div
                    className={editing ? "floor editing" : "floor"}
                    style={{
                      width: zoom * 100 + "%",
                      minWidth: "calc(var(--base,490px) * " + zoom + ")",
                    }}
                  >
                    {racks &&
                      Array.from({ length: 8 }, (_, i) => (
                        <div
                          className={
                            "rack" +
                            (editing && draft.active === i ? " dragging" : "")
                          }
                          onPointerDown={(e) => pointerDown(e, i)}
                          onPointerMove={pointerMove}
                          onLostPointerCapture={() => {
                            drag.current = null;
                            warnRack("");
                          }}
                          onKeyDown={(e) => {
                            if (!editing || !e.key.startsWith("Arrow")) return;
                            e.preventDefault();
                            moveRack(
                              i,
                              layout[i][0] +
                                (e.key === "ArrowRight"
                                  ? 1
                                  : e.key === "ArrowLeft"
                                    ? -1
                                    : 0),
                              layout[i][1] +
                                (e.key === "ArrowDown"
                                  ? 1
                                  : e.key === "ArrowUp"
                                    ? -1
                                    : 0),
                            );
                          }}
                          tabIndex={editing ? 0 : undefined}
                          aria-label={
                            editing ? "Move rack R0" + (i + 1) : undefined
                          }
                          key={i}
                          style={{
                            left: layout[i][0] + "%",
                            top: layout[i][1] + "%",
                          }}
                        >
                          <b>R0{i + 1}</b>
                          {codes.slice(i * 12, i * 12 + 12).map((c) => (
                            <button
                              key={c}
                              title={
                                location(c) + " · " + (at(c)?.id || stateOf(c))
                              }
                              aria-label={c}
                              disabled={editing}
                              className={
                                (at(c) ? "filled " : "") +
                                (sel === c ? "selected" : "") +
                                (!available(c) ? " " + stateOf(c) : "")
                              }
                              onClick={() => {
                                select(c);
                                expand(false);
                                if (window.matchMedia("(max-width:960px)").matches)
                                  requestAnimationFrame(() => document.querySelector(".binPanel")?.parentElement?.scrollIntoView({block:"center"}));
                              }}
                            >
                              {labels && short(c).slice(-2)}
                              {sel === c && <MapPin />}
                            </button>
                          ))}
                        </div>
                      ))}
                    {zones &&
                      [
                        "Receiving Area",
                        "Loading Zone",
                        "Office",
                        "Packing Area",
                        "Dispatch Area",
                      ].map((v, i) => (
                        <span
                          key={i}
                          style={{
                            top: [42, 87, 23, 59, 90][i] + "%",
                            left: (i < 2 ? 11 : 91) + "%",
                          }}
                        >
                          {v}
                        </span>
                      ))}
                    {!editing && zones && (
                      <svg className="aisleMarks" viewBox="0 0 150 100">
                        {layout.map(([x, y], i) => (
                          <path
                            key={i}
                            d={
                              "M" +
                              (x - 1.8) * 1.5 +
                              " " +
                              (y + 19) +
                              "v-7m-0.7 1.5l.7-1.5.7 1.5"
                            }
                            stroke="#018743"
                            strokeWidth=".54"
                            fill="none"
                          />
                        ))}
                      </svg>
                    )}
                    {path && (
                      <svg className="path" viewBox="0 0 150 100">
                        <path
                          d={
                            "M18 50 H" +
                            (layout[rackIndex][0] + 5) * 1.5 +
                            " V" +
                            (layout[rackIndex][1] + 15)
                          }
                          stroke="#0a9648"
                          strokeWidth="1"
                          strokeDasharray="2 1"
                          fill="none"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <footer>
                  <span>Available</span>
                  <span>Assigned</span>
                  <span>Selected</span>
                  <span>Blocked</span>
                  <span>Disabled</span>
                  <small>96 boxes</small>
                  {manager &&
                    (editing ? (
                      <button onClick={() => route(20)}>Bin settings</button>
                    ) : (
                      <button onClick={beginLayout}>Edit Map</button>
                    ))}
                </footer>
              </section>
              <div className="side">
                <section>
                  <div className="bar">
                    <h3>{p ? "Package Details" : "Storage Location"}</h3>
                    <span className={p ? "yellow" : "green"}>
                      {p ? "In Storage" : stateOf(sel)}
                    </span>
                  </div>
                  <div className="pad">
                    <div className="parcel">
                      <div className={p ? "carton" : "binQR"}>
                        <QRCodeSVG
                          value={p?.id || location(sel)}
                          marginSize={2}
                        />
                        <b>{p?.id || short(sel)}</b>
                      </div>
                      <div>
                        <h3>{p?.id || short(sel)}</h3>
                        {p ? (
                          info(p)
                        ) : (
                          <dl>
                            <div>
                              <dt>Warehouse</dt>
                              <dd>{area.slice(0, 5)}</dd>
                            </div>
                            <div>
                              <dt>Floor</dt>
                              <dd>{area.slice(-3)}</dd>
                            </div>
                            <div>
                              <dt>Rack</dt>
                              <dd>{selectedRack}</dd>
                            </div>
                            <div>
                              <dt>Location</dt>
                              <dd>{location(sel)}</dd>
                            </div>
                            <div>
                              <dt>Storage type</dt>
                              <dd>{card?.storage || "Standard"}</dd>
                            </div>
                            <div>
                              <dt>Capacity</dt>
                              <dd>1 package</dd>
                            </div>
                          </dl>
                        )}
                      </div>
                    </div>
                    {p ? (
                      <div className="actions">
                        <button
                          className="primary"
                          onClick={() => open("Package details", p)}
                        >
                          View details
                        </button>
                        {can("Store") && (
                          <button onClick={() => open("Move package", p)}>
                            Move Package
                          </button>
                        )}
                        <button onClick={() => open("Print label", p)}>
                          <Printer />
                          Print Label
                        </button>
                      </div>
                    ) : (
                      can("Store") &&
                      available(sel) && (
                        <button
                          className="primary wide"
                          onClick={() => open("Assign package")}
                        >
                          <Plus />
                          Assign package
                        </button>
                      )
                    )}
                  </div>
                </section>
                <section>
                  <div className="bar">
                    <h3>Rack {selectedRack} - Shelf View</h3>
                    <span className="blue">Aisle A | Zone A</span>
                  </div>
                  <div className="binPanel">
                    <div className="rackFace" role="group" aria-label={"Shelf bins for " + selectedRack}>
                      {[3,2,1].map((lvl,i) => (
                        <div key={lvl} className="rackRow">
                          <strong className={location(sel).includes("-L0"+lvl+"-") ? "activeFloor" : ""}>
                            L0{lvl}<small>{["Top","Middle","Bottom"][i]}</small>
                          </strong>
                          <div className="rail">
                            {codes.slice(rackIndex*12+i*4,rackIndex*12+i*4+4).map((c,j) => {
                              const item=at(c);
                              const description=location(c)+" · "+(item?.id || stateOf(c));
                              return <button key={c} title={description} aria-label={"Bin "+description}
                                aria-pressed={sel===c} onClick={()=>select(c)}
                                className={item ? "hasBox" : available(c) ? "vacant" : "closedBin"}>
                                <span>B0{j+1}</span>
                              </button>;
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="binInfo" aria-live="polite">
                      <div className="binTitle"><h3>Bin Details</h3>
                        <span className={p ? "yellow" : available(sel) ? "green" : "closedTag"}>{p ? "Occupied" : stateOf(sel)}</span>
                      </div>
                      <b className="binAddress">{location(sel)}</b>
                      {card?.label && <strong>{card.label}</strong>}
                      <div className="binLine">Storage type <b>{card?.storage || "Standard"}</b></div>
                      <div className="binLine">Current load <b>{p?.weight || 0} kg · {p ? 1 : 0}/1</b></div>
                      {card?.notes && <p className="binNotes">{card.notes}</p>}
                      {p ? <button className="boxLink" onClick={()=>open("Package details",p)}>
                        <b>{p.id}</b> · {p.customer}<br/>{p.product} · View package
                      </button> : available(sel) && can("Store") ?
                        <button className="primary" onClick={()=>open("Assign package")}>+ Assign package</button>
                        : <small>{available(sel) ? "Empty bin" : "Unavailable for storage"}</small>}
                      {can("Store") && <button onClick={()=>{
                        setCardDraft(card || {bin:sel,label:"",storage:"Standard",notes:"",revision:0});
                        open("Bin information");
                      }}>{card ? "Edit bin info" : "Add bin info"}</button>}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {[7].includes(page) && (
            <section className="pad">
              <h3>
                Storage utilization ·{" "}
                {Math.round(((96 - free.length) / 96) * 100)}%
              </h3>
              <div className="charts">
                {Array.from({ length: 8 }, (_, i) => {
                  let n = data.filter((a) =>
                    a.spot?.startsWith(prefix + "R0" + (i + 1)),
                  ).length;
                  return (
                    <div key={i}>
                      Rack 0{i + 1}
                      <progress value={n} max="12" />
                      {n}/12
                    </div>
                  );
                })}
              </div>
              <p>
                {ready.length} ready for dispatch · {out.length} dispatched ·{" "}
                {data
                  .reduce((s, a) => s + (a.spot ? a.weight : 0), 0)
                  .toFixed(2)}{" "}
                kg in storage
              </p>
            </section>
          )}
          {page === 6 ? (
            <section>{activity(events)}</section>
          ) : page === 5 ? (
            <section>
              {data.length ? (
                [...new Set(data.map((a) => a.customer))].map((c) => (
                  <button className="event" key={c} onClick={() => route(2, c)}>
                    <Users />
                    {c} · {data.filter((a) => a.customer === c).length} packages
                    <ArrowRight />
                  </button>
                ))
              ) : (
                <div className="empty">
                  Customers appear when you receive a package.
                </div>
              )}
            </section>
          ) : (
            page < 8 && (
              <section className="list">
                <div className="bar">
                  <h3>
                    {isMap
                      ? "Packages in This Warehouse"
                      : page === 3
                        ? "Awaiting putaway"
                        : page === 0
                          ? "Recent Shipments"
                          : "Packages"}{" "}
                    ({rows.length})
                  </h3>
                  {isMap ? (
                    <div className="tabs">
                      {tabs.map((s) => (
                        <button
                          key={s}
                          className={filter === s ? "primary" : ""}
                          onClick={() => change(s)}
                        >
                          {s || "All"} (
                          {
                            data.filter(
                              (x) =>
                                (!s || x.status === s) &&
                                (!x.spot || codes.includes(x.spot)),
                            ).length
                          }
                          )
                        </button>
                      ))}
                    </div>
                  ) : (
                    page !== 3 && (
                      <select
                        value={filter}
                        onChange={(e) => change(e.target.value)}
                      >
                        <option value="">All statuses</option>
                        {[
                          "Registered",
                          "Picked up",
                          "In storage",
                          "Ready for dispatch",
                          "Packed",
                          "Dispatched",
                          "Delivered",
                          ...(page !== 4 ? ["Awaiting putaway"] : []),
                          ...(data.some((a) => a.customer === filter)
                            ? [filter]
                            : []),
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    )
                  )}
                  <button onClick={csv}>
                    <Download />
                    Export
                  </button>
                </div>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Package ID",
                          "Customer",
                          "Contents",
                          "Box",
                          "Status",
                          "Weight",
                          "Received",
                          "",
                        ].map((s) => (
                          <th key={s}>{s}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((a) => (
                        <tr
                          key={a.id}
                          onClick={() => open("Package details", a)}
                        >
                          <td>{a.id}</td>
                          <td>{a.customer}</td>
                          <td>{a.product}</td>
                          <td>
                            <button
                              className="link"
                              onClick={(e) => {
                                e.stopPropagation();
                                result(a);
                              }}
                            >
                              {location(a.spot)}
                            </button>
                          </td>
                          <td>
                            <span className="badge">{a.status}</span>
                          </td>
                          <td>{a.weight} kg</td>
                          <td>{fmt(a.created)}</td>
                          <td>
                            <button className="link">View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!rows.length && (
                  <div className="empty">
                    No packages {filter ? "in this view" : "yet"}
                  </div>
                )}
              </section>
            )
          )}
        </article>
      </main>
      {msg && <div className="toast">{msg}</div>}
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) show("");
          }}
        >
          <section role="dialog">
            <div className="bar">
              <h3>
                {modal}
                {modal === "Assign package" ? " · " + location(destination || sel) : ""}
              </h3>
              <button disabled={busy} onClick={() => show("")}>
                <X />
              </button>
            </div>
            <div className="pad">
              {" "}
              {target && account.admin && (
                <div className="adminTarget">
                  <b>{target.name}</b><span>{target.kind} · {target.state} · {target.plan}</span>
                  <small>{target.contact} · ID {target.id}</small>
                </div>
              )}
              {modal === "Manage account" && target && account.admin ? (
                <div className="adminControls">
                  <p>{target.seats} users including invitations · {target.monthly} shipments this month</p>
                  <button onClick={()=>open("Edit account")}><Pencil/> Edit account</button>
                  {target.plan!=="Enterprise" && <button className="primary" onClick={()=>open("Upgrade")}><ArrowUp/> Upgrade</button>}
                  {target.plan!=="Agent" && <button onClick={()=>open("Downgrade")}><ArrowDown/> Downgrade</button>}
                  <button onClick={()=>open(target.state==="Active"?"Suspend":"Reactivate")}>{target.state==="Active"?"Suspend":"Reactivate"}</button>
                  <button className="dangerLink" onClick={()=>open("Delete account")}><Trash2/> Delete account</button>
                </div>
              ) : target && account.admin && ["Suspend","Reactivate"].includes(modal) ? (
                <div className="accountForm">
                  <p>{modal==="Suspend" ? "Owners and staff will lose workspace access. Records and subscription terms stay in place." : "Restore workspace access for the owner and authorized staff. Existing subscription limits apply."}</p>
                  {err && <p role="alert">{err}</p>}
                  <div className="accountButtons">
                    <button disabled={busy} onClick={()=>open("Manage account")}>Back</button>
                    <button disabled={busy} className="primary" onClick={()=>manage("State",{id:target.id,revision:target.revision,state:modal==="Suspend"?"Suspended":"Active"})}>{modal} account</button>
                  </div>
                </div>
              ) : target && account.admin && ["Upgrade","Downgrade"].includes(modal) ? (
                <div className="adminControls">
                  <p>{target.seats} users · {target.monthly} shipments this month. Changing plans starts a full month today and replaces the open invoice. Prior payments are not credited. Payment is manual.</p>
                  {Object.entries(plans).map(([name,base],index)=>{
                    const current=Object.keys(plans).indexOf(target.plan);
                    if(modal==="Upgrade" ? index<=current : index>=current) return null;
                    const terms=name==="Enterprise" ? {price:target.price,cap:target.quotedCap,seats:target.quotedSeats}:base;
                    if(!terms.price) return <button key={name} disabled={busy||!!target.quoteRequested} onClick={()=>submitAccount("Request",{})}>{target.quoteRequested?"Enterprise quote pending in Billing Admin":"Request Enterprise quote"}</button>;
                    const reason=target.seats>terms.seats?"Too many users or invitations":target.monthly>terms.cap?"Monthly shipment limit exceeded":"";
                    return <button key={name} className="planOption" disabled={busy||!!reason} onClick={()=>{
                      if(confirm(modal+" "+target.name+" ("+target.contact+") to "+name+" for "+money(terms.price)+" per month starting today?")) submitAccount("Subscribe",{plan:name});
                    }}>
                      <b>{name} · {money(terms.price)}/month</b>
                      <small>{terms.seats} users · {terms.cap} shipments/month</small>
                      {reason && <small className="planReason">{reason}</small>}
                    </button>;
                  })}
                  {err && <p role="alert">{err}</p>}
                  <button disabled={busy} onClick={()=>open("Manage account")}>Back</button>
                </div>
              ) : modal === "Edit account" && accountDraft ? (
                <form className="accountForm" onSubmit={(e)=>submitAccount("EditAccount",readForm(e))}>
                  <label>{accountDraft.kind==="Agent" ? "Agent name" : "Company name"}<input name="name" required autoFocus maxLength={60} defaultValue={accountDraft.name}/></label>
                  <label>Billing email<input type="email" name="billingEmail" required maxLength={254} defaultValue={accountDraft.billingEmail}/></label>
                  <label>Phone number<input type="tel" name="phone" maxLength={30} defaultValue={accountDraft.phone} placeholder="+255"/></label>
                  <label>Address<input name="address" maxLength={160} defaultValue={accountDraft.address}/></label>
                  <small>Changes apply to future invoices. The owner and sign-in email stay the same.</small>
                  {err && <p role="alert">{err}</p>}
                  <div className="accountButtons"><button type="button" disabled={busy} onClick={()=>show("")}>Cancel</button><button className="primary" disabled={busy}>Save changes</button></div>
                </form>
              ) : modal === "Delete account" && accountDraft ? (
                <form className="accountForm" onSubmit={(e)=>{
                  const values=readForm(e);
                  submitAccount("DeleteAccount",{confirmName:values.confirmName,acknowledged:values.acknowledged==="on"});
                }}>
                  <h3>{accountDraft.name}</h3>
                  <p>This permanently deletes this {accountDraft.kind==="Agent" ? "agent" : "company"} workspace, including {target?.volume ?? data.length} shipments, all staff access, warehouse layouts, bin cards and service requests. Renewal stops immediately.</p>
                  <p>Invoices and audit history are retained. Outstanding payments remain due. Other workspaces and your sign-in are unaffected.</p>
                  <label>Type <strong>{accountDraft.name}</strong> to confirm<input autoComplete="off" required name="confirmName"/></label>
                  <label className="acknowledge"><input type="checkbox" required name="acknowledged"/>I understand this cannot be undone.</label>
                  {err && <p role="alert">{err}</p>}
                  <div className="accountButtons"><button type="button" disabled={busy} onClick={()=>show("")}>Cancel</button><button className="deleteForever" disabled={busy}>Permanently delete account</button></div>
                </form>
              ) : modal === "Bin information" && cardDraft ? (
                <form className="binForm" onSubmit={e=>{
                  e.preventDefault();
                  manage("BinCard",{...Object.fromEntries(new FormData(e.currentTarget)),bin:cardDraft.bin,revision:cardDraft.revision});
                }}>
                  <b>{location(cardDraft.bin)}</b>
                  <label>Bin label<input autoFocus name="label" maxLength={60} defaultValue={cardDraft.label} placeholder="e.g. Small electronics"/></label>
                  <label>Storage type<input name="storage" required maxLength={40} defaultValue={cardDraft.storage}/></label>
                  <label>Handling notes<textarea name="notes" rows={4} maxLength={500} defaultValue={cardDraft.notes} placeholder="Instructions for warehouse staff"/></label>
                  <small>These details stay with the bin when a package moves.</small>
                  {err && <p role="alert">{err}</p>}
                  <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save bin info"}</button>
                </form>
              ) : modal === "Scan QR" ? (
                <Scanner
                  found={(v) => {
                    let a = data.find((s) => s.id === v);
                    v = String(v).trim().toUpperCase();
                    a = data.find((s) => s.id === v);
                    let c = floors
                      .flatMap((f) =>
                        base.map(
                          (x) =>
                            (f.code === "WH001-F01" ? "" : f.code + "/") + x,
                        ),
                      )
                      .find((c) => location(c) === v);
                    show("");
                    if (a) result(a);
                    else if (c) locate(c);
                    else {
                      tell("No matching package or box");
                      setTimeout(() => tell(""), 2800);
                    }
                  }}
                />
              ) : modal === "Customer invoice" && unit ? (
                <>
                  <h2>{account.name}</h2>
                  <h3>Invoice · {unit.id}</h3>
                  {info(unit)}
                  <p>
                    {money(unit.d.charge)} · {unit.d.paid || "Due"}
                  </p>
                  <button onClick={() => window.print()}>Print invoice</button>
                </>
              ) : bill &&
                ["Subscription invoice", "Confirm payment"].includes(modal) ? (
                <div className="invoice">
                  <h2>Swahivo Warehouse</h2>
                  <h3>
                    {bill.id} · {bill.status}
                  </h3>
                  <p>
                    Billed to {bill.name} · {bill.contact}
                  </p>
                  <p>
                    Issued {date(bill.created)} · {bill.plan}
                  </p>
                  <p>
                    {date(bill.start)} – {date(bill.finish)}
                  </p>
                  <strong>{money(bill.amount)}</strong>
                  <p>
                    {bill.paid
                      ? "Paid " + date(bill.paid) + " · " + bill.reference
                      : bill.status === "Open"
                        ? "Due by " + date(bill.finish)
                        : "Void"}
                  </p>
                  {modal === "Confirm payment" ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        manage("Confirm", {
                          id: bill.id,
                          reference: new FormData(e.currentTarget).get(
                            "reference",
                          ),
                        });
                      }}
                    >
                      <label>
                        Verified payment reference
                        <input
                          name="reference"
                          required
                          minLength={4}
                          maxLength={80}
                        />
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          style={{ width: "auto" }}
                          required
                        />
                        I verified the full payment outside Warehouse.
                      </label>
                      <p>{err}</p>
                      <button className="primary" disabled={busy}>
                        Confirm payment
                      </button>
                    </form>
                  ) : (
                    <button onClick={() => window.print()}>
                      Print invoice
                    </button>
                  )}
                </div>
              ) : modal === "Warehouse details" ? (
                <>
                  <h3>WH001 · Main Warehouse</h3>
                  <p>Dar es Salaam · Ground floor</p>
                  <p>8 racks · 12 boxes per rack · {free.length} available</p>
                  <button onClick={() => route(1)}>Open floor plan</button>
                </>
              ) : modal === "Package details" && unit ? (
                <>
                  {info(unit)}
                  {actions(unit)}
                  {addon}
                  {unit.spot && (
                    <button className="link" onClick={() => locate(unit.spot)}>
                      Locate on map
                    </button>
                  )}
                  {activity(events.filter((h) => h.id === unit.id))}
                </>
              ) : modal === "Print label" && unit ? (
                <>
                  <QRCodeSVG className="qr" value={unit.id} />
                  <h2>Swahivo · {unit.id}</h2>
                  {info(unit)}
                  <button onClick={() => window.print()}>Print</button>
                </>
              ) : (
                <form onSubmit={submit}>
                  {modal === "Assign package" && pending.length > 0 && (
                    <label>
                      Package
                      <select
                        value={existing}
                        onChange={(e) => choose(e.target.value)}
                      >
                        <option value="">New package</option>
                        {pending.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.id} · {a.customer}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {!unit && !existing && (
                    <>
                      <label>
                        Customer / user
                        <input
                          required
                          autoFocus
                          name="customer"
                          list="people"
                          placeholder="Customer name"
                          maxLength={90}
                        />
                        <datalist id="people">
                          {[...new Set(data.map((a) => a.customer))].map(
                            (c) => (
                              <option key={c}>{c}</option>
                            ),
                          )}
                        </datalist>
                      </label>
                      <label>
                        Package ID
                        <input
                          required
                          name="id"
                          pattern="[-a-zA-Z0-9_]{1,40}"
                          defaultValue={
                            "PKG-" + String(1001 + data.length).padStart(4, "0")
                          }
                        />
                      </label>
                      <label>
                        Customer portal email (optional)
                        <input name="client" type="email" />
                      </label>
                      <label>
                        Origin
                        <input name="from" />
                      </label>
                      <label>
                        Destination
                        <input name="to" />
                      </label>
                      <label>
                        Contents
                        <input
                          required
                          name="product"
                          placeholder="e.g. Electronics"
                          maxLength={90}
                        />
                      </label>
                      <label>
                        Quantity
                        <input
                          type="number"
                          name="qty"
                          required
                          min={1}
                          defaultValue={1}
                        />
                      </label>
                      <label>
                        Weight (kg)
                        <input
                          required
                          name="weight"
                          type="number"
                          min=".001"
                          step=".001"
                          max="100000"
                          placeholder="0.00"
                        />
                      </label>
                    </>
                  )}
                  {unit && (
                    <p>
                      {unit.id} · {unit.customer} · {unit.spot || unit.status}
                    </p>
                  )}
                  {["Move package", "Put away", "Receive package"].includes(
                    modal,
                  ) ? (
                    <label>
                      Storage box
                      <select
                        required={!!unit}
                        value={destination}
                        onChange={(e) => dest(e.target.value)}
                      >
                        {!unit && <option value="">Assign later</option>}
                        {free.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    unit && (
                      <p>
                        {
                          {
                            Pick: "Free this box and mark ready for dispatch?",
                            Release:
                              "Free this box and return the package to Receiving?",
                            Dispatch:
                              "Mark this package as dispatched? This closes the package.",
                          }[modal]
                        }
                      </p>
                    )
                  )}
                  {err && <p style={{ color: "crimson" }}>{err}</p>}
                  <button className="wide primary" disabled={busy}>
                    {busy ? "Saving…" : modal}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
function Scanner({ found }) {
  const [err, setErr] = state("");
  useEffect(() => {
    let off = false,
      stream,
      task;
    const video = document.getElementById("scanner") as HTMLVideoElement;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (off) {
          stream.getTracks().forEach((x) => x.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (off) return;
        const c = document.createElement("canvas"),
          ctx = c.getContext("2d", { willReadFrequently: true });
        task = setInterval(() => {
          if (!video.videoWidth) return;
          c.width = video.videoWidth;
          c.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const hit = jsQR(
            ctx.getImageData(0, 0, c.width, c.height).data,
            c.width,
            c.height,
          );
          if (hit) {
            clearInterval(task);
            found(hit.data);
          }
        }, 350);
      } catch {
        setErr("Camera unavailable. Upload a label or enter its ID.");
      }
    }
    start();
    return () => {
      off = true;
      clearInterval(task);
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, []);
  return (
    <>
      <video id="scanner" playsInline muted style={{ width: "100%" }} />
      <p>{err}</p>
      <label>
        Scan a label image
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const bitmap = await createImageBitmap(file),
                canvas = document.createElement("canvas"),
                size = Math.min(
                  1,
                  1800 / Math.max(bitmap.width, bitmap.height),
                );
              canvas.width = bitmap.width * size;
              canvas.height = bitmap.height * size;
              const context = canvas.getContext("2d");
              context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              const code = jsQR(
                context.getImageData(0, 0, canvas.width, canvas.height).data,
                canvas.width,
                canvas.height,
              );
              if (!code) throw Error();
              found(code.data);
            } catch {
              setErr("No readable QR code. Try a clear photo or enter the ID.");
            } finally {
              e.target.value = "";
            }
          }}
        />
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          found(new FormData(e.currentTarget).get("code"));
        }}
      >
        <label>
          Package ID
          <input name="code" required />
        </label>
        <button className="primary">Locate package</button>
      </form>
    </>
  );
}
const placeCache = new globalThis.Map();
async function resolveTown(value, token) {
  const v = value?.trim();
  if (!v) return null;
  if (/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/.test(v)) {
    const [lat, lng] = v.split(",").map(Number);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return [lng, lat];
  }
  if (placeCache.has(v)) return placeCache.get(v);
  const res = await fetch(
    "https://api.mapbox.com/geocoding/v5/mapbox.places/" +
      encodeURIComponent(v) +
      ".json?limit=1&access_token=" +
      token,
  );
  if (!res.ok) throw Error("Mapbox geocoding " + res.status);
  const p = (await res.json()).features[0]?.center;
  if (!p) throw Error("Location not found");
  placeCache.set(v, p);
  return p;
}
function Geo({ gps, from, to }) {
  const ref = useRef(null),
    runtime = useRef<any>(null),
    [ready, init] = state(false),
    [label, setLabel] = state(""),
    [full, resize] = state(false);
  const token = publicMap;
  useEffect(() => {
    let gone = false;
    async function start() {
      const leaflet = await import("leaflet"),
        L = leaflet.default || leaflet;
      if (gone || !ref.current) return;
      const map = L.map(ref.current, {
        attributionControl: true,
        scrollWheelZoom: false,
      }).setView([-5.95, 37.1], 5);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const routes = L.layerGroup().addTo(map);
      const observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(ref.current);
      runtime.current = { map, L, routes, observer };
      init(true);
    }
    start().catch(() => setLabel("Map could not load"));
    return () => {
      gone = true;
      runtime.current?.observer.disconnect();
      runtime.current?.map.remove();
      runtime.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready || !runtime.current) return;
    const { L, map, routes } = runtime.current;
    let off = false;
    const controller = new AbortController();
    const drawPoint = (p, color, description) => {
      L.circleMarker([p[1], p[0]], {
        radius: 8,
        fillColor: color,
        color: "white",
        weight: 3,
        fillOpacity: 1,
      })
        .bindTooltip(description)
        .addTo(routes);
    };
    async function draw() {
      routes.clearLayers();
      const point = gps ? [gps.lng, gps.lat] : null;
      if (point) {
        drawPoint(point, "#0762eb", "Last reported position");
        map.setView([gps.lat, gps.lng], 13, { animate: false });
      } else map.setView([-5.95, 37.1], 5, { animate: false });
      if (!token || !to || (!from && !point)) {
        setLabel(!token && to ? "Mapbox unavailable" : "");
        return;
      }
      setLabel("Finding road route…");
      const [a, b] = await Promise.all([
        point || resolveTown(from, token),
        resolveTown(to, token),
      ]);
      if (off) return;
      const res = await fetch(
        "https://api.mapbox.com/directions/v5/mapbox/driving/" +
          a.join(",") +
          ";" +
          b.join(",") +
          "?overview=full&geometries=geojson&access_token=" +
          token,
        { signal: controller.signal },
      );
      if (!res.ok) throw Error("Mapbox Directions " + res.status);
      const route = (await res.json()).routes?.[0];
      if (off) return;
      if (!route?.geometry?.coordinates?.length)
        throw Error("No road route available");
      routes.clearLayers();
      const line = L.polyline(
        route.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
        { weight: 4, color: "#0764ed" },
      ).addTo(routes);
      drawPoint(a, "#0764ed", gps ? "Last reported position" : "Origin");
      drawPoint(b, "#ee334e", "Destination");
      map.fitBounds(line.getBounds(), {
        padding: [22, 22],
        maxZoom: 16,
        animate: false,
      });
      setLabel(
        "Mapbox · " +
          (route.distance / 1000).toFixed(1) +
          " km · " +
          Math.round(route.duration / 60) +
          " min",
      );
    }
    draw().catch((e) => {
      if (!off)
        setLabel(
          e.message === "Failed to fetch"
            ? "Mapbox connection unavailable"
            : e.message,
        );
    });
    return () => {
      off = true;
      controller.abort();
    };
  }, [ready, from, to, token, gps?.lat, gps?.lng]);
  return (
    <div className={"routePanel" + (full ? " fullscreen" : "")}>
      <div className="roadmap" ref={ref} />
      <button
        aria-label={full ? "Close enlarged map" : "Enlarge route"}
        onClick={() => resize(!full)}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
      <small>
        {gps
          ? (Date.now() - gps.t < 90000 ? "Live GPS" : "Last GPS") +
            " · " +
            fmt(gps.t)
          : "No GPS shared"}{" "}
        {label}
      </small>
    </div>
  );
}
function Portal({ session, back, load }) {
  const [msg, say] = state(""),
    [term, search] = state("");
  useEffect(() => {
    const h = setInterval(() => load(), 9000);
    return () => clearInterval(h);
  }, []);
  return (
    <article className="portal">
      <div className="title">
        <h1>Swahivo · Customer dashboard</h1>
        <button onClick={back}>Accounts</button>
      </div>
      <p>{session.email}</p>
      <section className="pad">
        <h3>My shipments ({session.mine.length})</h3>
        <input
          placeholder="Track by package ID"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        {session.mine
          .filter((a) => a.id.includes(term.toUpperCase()))
          .map((a) => (
            <details key={a.firm + a.id}>
              <summary>
                {a.id} · {a.product} · {a.status}
              </summary>
              <p>
                {a.detail.from} → {a.detail.to} · {a.weight} kg
              </p>
              {a.history.map((h) => (
                <p key={h.t}>
                  {fmt(h.t)} · {h.label}
                </p>
              ))}
              {a.detail.proof && <p>Delivery proof · {a.detail.proof}</p>}
              {a.detail.gps && (
                <Geo gps={a.detail.gps} from={a.detail.from} to={a.detail.to} />
              )}
              {a.detail.charge && (
                <p>
                  Invoice · {money(a.detail.charge)} ·{" "}
                  {a.detail.paid ? "Paid" : "Due"}
                </p>
              )}
            </details>
          ))}
      </section>
      <section className="pad manage">
        <h3>Service requests</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            let d = Object.fromEntries(new FormData(e.currentTarget));
            try {
              await request(d.provider, { action: "Service", ...d });
              say("Request sent");
              load();
            } catch (e) {
              say(e.message);
            }
          }}
        >
          <label>
            Provider
            <select required name="provider">
              {session.providers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Service
            <select name="type">
              {["Pickup", "Delivery", "Storage", "Support"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Name
            <input name="name" required />
          </label>
          <label>
            Details, package ID or address
            <input name="notes" required maxLength={600} />
          </label>
          <button className="primary">Submit request</button>
          {msg}
        </form>
        {session.requests.map((r) => (
          <div className="staff" key={r.id}>
            {r.kind} · {JSON.parse(r.detail).notes} · {r.status}
          </div>
        ))}
      </section>
    </article>
  );
}
function Trend({ rows, days }) {
  const series = [
    ["Registered", "#176aff"],
    ["Received", "#12ad67"],
    ["Dispatched", "#7d48ef"],
    ["Delivered", "#f99126"],
  ];
  let lines = series.map(([k]) =>
    Array.from({ length: days }, (_, i) =>
      rows.reduce(
        (n, p) =>
          n +
          JSON.parse(p.history).filter(
            (h, j) =>
              (k === "Registered"
                ? j === 0
                : k === "Received"
                  ? h.label.startsWith("Assigned") || h.label === "Received"
                  : h.label.startsWith(k)) &&
              Math.floor((Date.now() - h.t) / 86400000) === days - 1 - i,
          ).length,
        0,
      ),
    ),
  );
  let peak = Math.max(4, ...lines.flat());
  return (
    <>
      <div className="legend">
        {series.map(([name, c]) => (
          <span key={name}>
            <i style={{ background: c }} />
            {name}
          </span>
        ))}
      </div>
      <svg className="trend" viewBox="0 0 430 196">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <path stroke="#e1e7ef" d={"M30 " + (12 + i * 40) + "h390"} />
            <text x="1" y={16 + i * 40}>
              {Math.round((peak * (4 - i)) / 4)}
            </text>
            <text x={30 + i * 90} y={192}>
              {new Date(
                Date.now() - Math.round(((days - 1) * (4 - i)) / 4) * 86400000,
              ).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </text>
          </g>
        ))}
        {lines.map((pts, i) => (
          <polyline
            key={i}
            stroke={series[i][1]}
            fill="none"
            strokeWidth="2.3"
            points={pts
              .map(
                (n, j) =>
                  30 + (j * 390) / (days - 1) + "," + (172 - (160 * n) / peak),
              )
              .join(" ")}
          />
        ))}
      </svg>
    </>
  );
}
