import { env } from "cloudflare:workers";
import { connectNeon } from "./db";
import { validLayout, plans, permissions, papers, designs, totals, hasPage } from "../../plans";
import { authenticate } from "./auth";
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error, status = 409) => reply({ error }, status);
const day = 86400000;
function next(t) {
  const d = new Date(t),
    date = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + 1, 1);
  d.setUTCDate(
    Math.min(
      date,
      new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
      ).getUTCDate(),
    ),
  );
  return d.getTime();
}
async function handle(req: Request) {
  const neonUrl = (env as any).DATABASE_URL;
  if (!neonUrl) return handleWithDb(req, (env as any).DB);
  const db = await connectNeon(neonUrl);
  try {
    return await handleWithDb(req, db);
  } finally {
    await db.close();
  }
}
async function handleWithDb(req: Request, db: any) {
  const s = (sql, ...args) =>
    args.length ? db.prepare(sql).bind(...args) : db.prepare(sql);
  const one = (sql, ...args) => s(sql, ...args).first(),
    all = async (sql, ...args) => (await s(sql, ...args).all()).results;
  const t = Date.now(),
    write = req.method === "POST";
  if (
    write &&
    (req.headers.get("content-type") !== "application/json" ||
      req.headers.get("sec-fetch-site") === "cross-site")
  )
    return fail("Invalid request", 403);
  const body = write ? await req.json() : {},
    { action: bodyAction, id, customer, product, weight, spot, history, plan, role } = body,
    requested = bodyAction || (!write ? new URL(req.url).searchParams.get("action") : "");
  if(!write && new URL(req.url).searchParams.get("website")==="1"){
    const settings=await (env as any).BUCKET.get("website/settings-v1.json");
    return settings?new Response(settings.body,{headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}}):reply({});
  }
  const identity = await authenticate(req,db,body,(env as any).WAREHOUSE_OWNER?.trim().toLowerCase(),next,env);
  if(identity instanceof Response)return identity;
  const {uid,email}=identity;
  const ok = () => reply({ ok: true }),
    deny = () => fail("Your role does not allow this action.", 403);
  const make = (id, name) =>
    s(
      "INSERT OR IGNORE INTO firms(id,name,owner,contact,created,plan,until_ms) VALUES(?,?,?,?,?,'Agent',?)",
      id,
      name,
      uid,
      email,
      t,
      next(t),
    );
  if (
    identity.kind==="Gateway" && email === (env as any).WAREHOUSE_OWNER &&
    !(await one("SELECT id FROM firms WHERE id='main'"))
  )
    await make("main", "Swahivo").run();
  if(identity.platformAdmin && !(await one("SELECT id FROM firms WHERE id='main'")))
    await make("main", "Swahivo").run();
  const selectedRole = req.headers.get("X-Workspace-Role");
  const platformAdmin = identity.platformAdmin === true || (identity.kind==="Gateway" && !!(await one(
    "SELECT id FROM firms WHERE id='main' AND owner=?",
    uid,
  )));
  const platformOwner = !selectedRole && platformAdmin;
  const firm = write ? body.firm : new URL(req.url).searchParams.get("firm");
  const admin=platformOwner && (!firm || firm==="main" || ["AdminEditAccount","AdminDeleteAccount","AdminSubscribe","AdminRequest","State"].includes(requested));
  if (selectedRole) {
    if(!platformAdmin || !firm || !Object.hasOwn(permissions,selectedRole) ||
       !(await one("SELECT id FROM firms WHERE id=? AND owner=? AND state='Active'",firm,uid)))return deny();
  }
  const elevated = ["AdminEditAccount", "AdminDeleteAccount", "AdminSubscribe", "AdminRequest"].includes(requested);
  if (elevated && (!admin || !firm || firm === "main" || !Number.isSafeInteger(body.revision)))
    return deny();
  const action = elevated ? requested.slice(5) : requested;
  if(action==="PublishWebsite"){
    if(!platformOwner||firm!=="main"||!write)return deny();
    const site=body.site;
    if(!site||typeof site!=="object")return fail("Invalid settings.");
    const safe:Record<string,string>={};
    for(const key of ["heading","intro","features","pricing","support","contact","announcement"]){
      const value=site[key]??"";
      if(typeof value!=="string"||value.length>(key==="intro"?240:90))return fail("Check the length of your text.");
      safe[key]=value.trim();
      if(key==="contact"&&safe[key]&&!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(safe[key]))return fail("Enter a valid contact email.");
    }
    for(const key of ["darkLogo","lightLogo","darkIcon","lightIcon"]){
      const image=site[key];
      if(!image)continue;
      if(typeof image!=="string"||image.length>300000||!/^data:image\/(webp;base64,UklGR|png;base64,iVBORw0KGgo)[\w+/]+=*$/.test(image))return fail("Unsupported image.");
      safe[key]=image;
    }
    await (env as any).BUCKET.put("website/settings-v1.json",JSON.stringify(safe));
    return reply(safe);
  }
  if (action === "Create") {
    if(!admin)return deny();
    const name = String(body.name || "").trim();
    if (!name || name.length > 60) return fail("Enter a business name.");
    const key = crypto.randomUUID();
    await db.batch([
      make(key, name),
      s(
        "UPDATE firms SET kind=? WHERE id=?",
        body.kind === "Agent" ? "Agent" : "Company",
        key,
      ),
    ]);
    return reply({ firm: key });
  }
  if (action === "Join") {
    const result = await s(
      "UPDATE staff SET uid=? WHERE firm=? AND email=? AND uid IS NULL AND EXISTS (SELECT 1 FROM firms WHERE id=staff.firm AND state='Active')",
      uid,
      firm,
      email,
    ).run();
    return result.meta.changes ? ok() : deny();
  }
  const clean = (v, n = 140) =>
    typeof v === "string" ? v.trim().slice(0, n) : "";
  const record = (kind, detail, status = "Open", key = crypto.randomUUID()) =>
    s(
      "INSERT INTO operations VALUES(?,?,?,?,?,?,?)",
      key,
      firm,
      kind,
      email,
      t,
      JSON.stringify(detail),
      status,
    );
  if (action === "State") {
    if (!admin || !id || id === "main" || !["Active","Suspended"].includes(body.state)) return deny();
    const result = await db.batch([
      s("UPDATE firms SET state=?,revision=revision+1 WHERE id=? AND state<>? AND revision=?",
        body.state, id, body.state, body.revision ?? -1),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1", id, email, body.state, t),
    ]);
    return result[0].meta.changes ? ok() : fail("Account changed. Refresh the directory.");
  }
  if (admin && action === "Inspect") {
    await s(
      "INSERT INTO audit VALUES(?,?,?,?)",
      id,
      email,
      "Platform support reviewed business",
      t,
    ).run();
    const target = await one(
      "SELECT id,name,contact,plan,state,kind,until_ms FROM firms WHERE id=?",
      id,
    );
    if (!target) return deny();
    const items = await all(
      "SELECT id,status,customer,spot,created FROM " +
        (id === "main" ? "parcels" : "stock WHERE firm=?") +
        " ORDER BY created DESC",
      ...(id === "main" ? [] : [id]),
    );
    return reply({
      target,
      items,
      staff: await all("SELECT email,role FROM staff WHERE firm=?", id),
      history: await all(
        "SELECT * FROM audit WHERE firm=? ORDER BY stamp DESC LIMIT 25",
        id,
      ),
      branches: await all(
        "SELECT detail FROM operations WHERE kind='Branch' AND firm=?",
        id,
      ),
    });
  }
  const token=(env as any).MAPBOX_PUBLIC_TOKEN;
  const tilePath=new URL(req.url).searchParams.get("tile");
  const mapFetch=(path:string)=>fetch("https://api.mapbox.com/"+path+(path.includes("?")?"&":"?")+"access_token="+encodeURIComponent(token),{signal:AbortSignal.timeout(12000)});
  const tile=(path:string)=>mapFetch("styles/v1/mapbox/streets-v12/tiles/512/"+path);
  if(!write&&tilePath){
    if(!token||!/^\d{1,2}\/\d{1,7}\/\d{1,7}$/.test(tilePath))return deny();
    const [z,x,y]=tilePath.split("/").map(Number);
    if(z>20||x>=2**z||y>=2**z)return deny();
    try{
      const res=await tile(tilePath);
      const type=res.headers.get("content-type");
      if(res.ok&&type?.startsWith("image/"))return new Response(res.body,{headers:{"Content-Type":type,"Cache-Control":"private, max-age=600"}});
    }catch{}
    return fail("Map unavailable.",503);
  }
  const locate=async (value:string)=>{
    if(!value?.trim())return null;
    const v=value.trim().slice(0,240);
    if(/^[+-]?\d+(?:\.\d+)?,\s*[+-]?\d+(?:\.\d+)?$/.test(v)){
      const [lat,lng]=v.split(",").map(Number);
      return Math.abs(lat)<=90&&Math.abs(lng)<=180?[lng,lat]:null;
    }
    try{
      const res=await mapFetch("search/geocode/v6/forward?q="+encodeURIComponent(v)+"&limit=1");
      if(res.ok)return (await res.json() as any).features?.[0]?.geometry?.coordinates||null;
    }catch{}
    return null;
  };
  if(action==="FindPlace"){
    if(!token||typeof body.place!=="string")return fail("Location search unavailable.");
    const point=await locate(body.place);
    return point?reply({point}):fail("Location not found. Try city and country, or coordinates.");
  }
  if(["Road","ShipmentMap","CheckMaps"].includes(action)){
    const mapCheck=action==="CheckMaps";
    if(mapCheck&&!admin)return deny();

    if(!token)return fail("Routing unavailable.");
    const checks=[
      ["-6.8165,39.2894","-6.7734,39.2459"],
      ["51.5034,-0.1276","51.5154,-0.1419"],
      ["40.7580,-73.9855","40.7484,-73.9857"],
      ["35.6812,139.7671","35.6586,139.7454"],
      ["-33.8688,151.2093","-33.8915,151.2767"],
      ["-23.5614,-46.6559","-23.5505,-46.6333"]
    ];
    const [from,to]=checks[Number.isInteger(body.city)?body.city:0]||checks[0];
    let d:any={from,to};
    if(!mapCheck){
      const workspace=await one("SELECT owner,state FROM firms WHERE id=?",firm);
      if(workspace?.state!=="Active")return deny();
      const shipment=firm==="main"?await one("SELECT detail FROM parcels WHERE id=?",id):await one("SELECT detail FROM stock WHERE firm=? AND id=?",firm,id);
      if(!shipment)return deny();
      d=JSON.parse(shipment.detail);
      if(selectedRole && d.client!==email && (!hasPage(selectedRole,27) || (selectedRole==="Driver" && d.driver!==email)))return deny();
      if(workspace.owner!==uid && d.client!==email){
        const seats=await one("SELECT f.plan,q.seats FROM firms f LEFT JOIN quotes q ON q.firm=f.id WHERE f.id=?",firm);
        const member=await one("SELECT role FROM (SELECT role,uid FROM staff WHERE firm=? ORDER BY rowid LIMIT ?) WHERE uid=?",firm,(seats.plan==="Enterprise"?seats.seats:plans[seats.plan].seats)-1,uid);
        if(!member || !hasPage(member.role,27) || (member.role==="Driver" && d.driver!==email))return deny();
      }
    }
    const [a,b]=await Promise.all([d.gps?[d.gps.lng,d.gps.lat]:locate(d.from),locate(d.to)]);
    let route=null,roadStatus="Check addresses",mapStatus="Unavailable";
    if(a&&b){
      try{
        const res=await mapFetch("directions/v5/mapbox/driving-traffic/"+a.join(",")+";"+b.join(",")+"?overview=full&geometries=geojson&alternatives=false");
        const r=res.ok?(await res.json() as any).routes?.[0]:null;
        if(r?.geometry?.coordinates?.length&&Number.isFinite(r.duration)&&Number.isFinite(r.distance)){
          route={geometry:r.geometry,distance:r.distance,duration:Math.round(r.duration)};
          roadStatus="Ready";
        }else roadStatus=res.ok?"No road connection":"HTTP "+res.status;
      }catch{roadStatus="Connection failed"}
    }
    if(action==="Road"&&!route)return fail("Road route unavailable.");
    if(mapCheck){
      try{
        const check=await tile("0/0/0");
        mapStatus=check.ok&&check.headers.get("content-type")?.startsWith("image/")?"Ready":"HTTP "+check.status;
        await check.body?.cancel();
      }catch{mapStatus="Connection failed"}
      return reply({roadStatus,mapStatus,route,a,b});
    }
    return reply({a,b,route,position:d.gps||null});
  }
  // A business is visible as a provider only to its members and linked customers.
  const linkedProviders = `SELECT f.id,f.name FROM firms f WHERE f.state='Active' AND (f.activation_until_ms IS NULL OR f.activation_until_ms>?) AND (
    f.owner=? OR EXISTS(SELECT 1 FROM staff m WHERE m.firm=f.id AND m.uid=?)
    OR (f.id='main' AND EXISTS(SELECT 1 FROM parcels WHERE json_extract(detail,'$.client')=?))
    OR EXISTS(SELECT 1 FROM stock p WHERE p.firm=f.id AND json_extract(p.detail,'$.client')=?)
    OR EXISTS(SELECT 1 FROM operations r WHERE r.firm=f.id AND r.actor=? AND r.kind IN ('Support','Pickup','Delivery','Storage'))
  )`;
  const links=[t,uid,uid,email,email,email];
  if (action === "Service") {
    const company=await one(linkedProviders+" AND f.id=?",...links,firm);
    if(!company)return deny();
    if (
      !["Pickup", "Delivery", "Storage", "Support"].includes(body.type) ||
      !clean(body.notes)
    )
      return fail("Select a provider and describe the request.");
    await record(body.type, {
      notes: clean(body.notes, 600),
      name: clean(body.name),
    }).run();
    return ok();
  }
  if (!firm && !write) {
    const accounts = await all(
      "SELECT f.id,f.name,f.kind,CASE WHEN f.owner=? OR (? AND f.id='main') THEN 'Owner' ELSE m.role END role FROM firms f LEFT JOIN staff m ON m.firm=f.id AND m.uid=? WHERE (f.owner=? OR m.uid=? OR (? AND f.id='main')) AND state='Active' AND (f.activation_until_ms IS NULL OR f.activation_until_ms>?) ORDER BY (f.id='main' AND (f.owner=? OR ?)) DESC, (f.owner=?) DESC,f.created,f.id",
      uid,
      admin,
      uid,
      uid,
      uid,
      admin,
      t,
      uid,
      admin,
      uid,
    );
    const invites = await all(
      "SELECT f.id,f.name,m.role FROM staff m JOIN firms f ON f.id=m.firm WHERE m.email=? AND m.uid IS NULL AND f.state='Active' AND (f.activation_until_ms IS NULL OR f.activation_until_ms>?)",
      email,
      t,
    );
    const providers = await all(linkedProviders+" ORDER BY f.name",...links);
    const mine = await all(
      "SELECT 'main' firm,id,status,created,history,detail,product,weight FROM parcels WHERE json_extract(detail,'$.client')=? AND EXISTS (SELECT 1 FROM firms WHERE id='main' AND state='Active') UNION ALL SELECT firm,id,status,created,history,detail,product,weight FROM stock WHERE json_extract(detail,'$.client')=? AND firm IN (SELECT id FROM firms WHERE state='Active')",
      email,
      email,
    );
    const requests = await all(
      "SELECT id,firm,kind,status,detail,created FROM operations WHERE actor=? AND firm IN (SELECT id FROM firms WHERE state='Active') AND kind IN ('Support','Pickup','Delivery','Storage') ORDER BY created DESC",
      email,
    );
    const providerRequest=await one("SELECT kind,name,plan,provider_firm,created,expires,code FROM login_requests WHERE email=? AND purpose='provider'",email);
    const providerAccounts=await all("SELECT id,name,kind,plan,activation_until_ms FROM firms WHERE owner=? AND activation_until_ms IS NOT NULL ORDER BY created DESC",uid);
    return reply({

      accounts,
      loginKind:identity.kind,
      invites,
      email,
      admin,
      providers,
      requests,
      providerApplication:providerRequest?{
        kind:providerRequest.kind,name:providerRequest.name,plan:providerRequest.plan,
        providerFirm:providerRequest.provider_firm,created:providerRequest.created,
        expires:providerRequest.expires,
        status:!providerRequest.code?"pending":providerRequest.expires>t?"issued":"expired",
      }:null,
      providerAccounts:providerAccounts.map(a=>({id:a.id,name:a.name,kind:a.kind,plan:a.plan,activationUntil:a.activation_until_ms,active:a.activation_until_ms>t})),
      mine: mine.map((p) => {
        let d = JSON.parse(p.detail);
        return {
          ...p,
          history: JSON.parse(p.history).map((h) => ({
            label: h.label,
            t: h.t,
          })),
          detail: {
            to: d.to,
            from: d.from,
            proof: d.proof,
            charge: d.charge,
            paid: !!d.paid,
            gps: d.gps,
          },
        };
      }),
    });
  }
  if (admin && action === "Confirm") {
    const bill = await one(
      "SELECT * FROM bills WHERE id=? AND status='Open'",
      id,
    );
    const ref = String(body.reference || "")
      .trim()
      .toUpperCase();
    if (!bill || ref.length < 4 || ref.length > 80)
      return fail("Check the invoice and payment reference.");
    let res = await db.batch([
      s(
        "UPDATE bills SET status='Paid',reference=?,paid=? WHERE id=? AND status='Open'",
        ref,
        t,
        id,
      ),
      s(
        "INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",
        bill.firm,
        email,
        "Payment confirmed · " + id,
        t,
      ),
    ]);
    return res[0].meta.changes ? ok() : fail("Invoice changed. Refresh.");
  }
  if (admin && action === "Quote") {
    const { seats, cap, price } = body;
    if (![seats, cap, price].every((x) => Number.isSafeInteger(x) && x > 0))
      return fail("Use positive whole numbers.");
    const r = await s(
      "UPDATE quotes SET seats=?,cap=?,price=? WHERE firm=? AND price IS NULL",
      seats,
      cap,
      price,
      id,
    ).run();
    return r.meta.changes ? ok() : fail("Quote no longer pending.");
  }
  const f = await one("SELECT * FROM firms WHERE id=?", firm || "");
  if (!f || (f.state === "Suspended" && !elevated) || (f.activation_until_ms && f.activation_until_ms<=t && !admin)) return deny();
  if (elevated && body.revision !== f.revision)
    return fail("Account changed. Reopen the account to review its current details.");
  const ownsWorkspace = f.owner === uid,
    owner = (ownsWorkspace || (admin && firm==="main")) && (!selectedRole || selectedRole==="Owner"),
    me = selectedRole || (owner || elevated
      ? "Owner"
      : (await one("SELECT role FROM staff WHERE firm=? AND uid=?", firm, uid))
          ?.role);
  if (!me) return deny();
  const quote = await one("SELECT * FROM quotes WHERE firm=?", firm);
  const terms = (name) => (name === "Enterprise" ? quote : plans[name]);
  const effective = f.plan,
    limit = terms(f.plan).seats;
  const startMonth = new Date(t + 3 * 3600000);
  const month =
    Date.UTC(startMonth.getUTCFullYear(), startMonth.getUTCMonth(), 1) -
    3 * 3600000;
  const members = await all(
    "SELECT email,role,uid FROM staff WHERE firm=? ORDER BY rowid",
    firm,
  );
  if (!ownsWorkspace && !elevated && !members.slice(0, limit - 1).some((a) => a.uid === uid))
    return fail(
      "Staff access is paused. Ask your business owner to renew.",
      403,
    );
  const can = (a) => permissions[me].includes(a);
  const profile = JSON.parse(f.profile);
  const invoice = (name, start, finish, rev) =>
    s(
      "INSERT OR IGNORE INTO bills(id,firm,name,contact,plan,amount,created,status,start,finish) SELECT ?,?,?,?,?,?,?,'Open',?,? WHERE EXISTS (SELECT 1 FROM firms WHERE id=? AND revision=? AND renew=1)",
      "INV-" + crypto.randomUUID().slice(0, 13).toUpperCase(),
      firm,
      f.name,
      profile.billingEmail || f.contact,
      name,
      terms(name).price,
      t,
      start,
      finish,
      firm,
      rev,
    );
  const log = (detail) =>
    s("INSERT INTO audit VALUES(?,?,?,?)", firm, email, detail, t);
  const main = firm === "main",
    table = main ? "parcels" : "stock",
    where = main ? "1=1" : "firm=?",
    args = main ? [] : [firm];
  const used = (
    await one(
      "SELECT count(*) n FROM " + table + " WHERE " + where + " AND created>=?",
      ...args,
      month,
    )
  ).n;
  if (!elevated && f.renew && (!f.revision || !(await one("SELECT 1 FROM bills WHERE firm=? LIMIT 1",firm))))
    await db.batch([
      invoice(f.plan, f.created, f.until_ms, f.revision),
      s("UPDATE firms SET revision=1 WHERE id=? AND revision=0", firm),
    ]);
  if (!elevated && !f.revision) f.revision = 1;
  const open = await one(
    "SELECT * FROM bills WHERE firm=? AND status='Open'",
    firm,
  );
  if (!elevated && f.renew && t >= f.until_ms && !open) {
    const end = next(t);
    await db.batch([
      s(
        "UPDATE firms SET until_ms=?,revision=revision+1 WHERE id=? AND revision=? AND renew=1",
        end,
        firm,
        f.revision,
      ),
      invoice(f.plan, t, end, f.revision + 1),
    ]);
    f.until_ms = end;
    f.revision++;
  }
  const locked = t >= f.until_ms;
  const tier = admin ? 5 : Object.keys(plans).indexOf(effective) + 1;
  const required =
    { Vehicle: 2, Route: 2, Branch: 3, Rate: 3, Maintenance: 4 }[body.kind] ||
    { GPS: 4, Charge: 3, Settle: 3, Allocate: 2 }[action] ||
    1;
  if (write && tier < required)
    return fail(
      "Requires " +
        Object.keys(plans)[required - 1] +
        " or higher. Ask your owner to upgrade.",
    );
  const lead =
    can("Team") || me === "Branch Manager" || me === "Warehouse Manager";
  const finance = can("Finance") || can("Team");
  const staffName=actor=>lead ? actor : actor===email ? "You" : "Staff";
  const publicHistory=raw=>lead ? raw : JSON.stringify(JSON.parse(raw).map(entry=>({...entry,actor:staffName(entry.actor)})));
  const logoKey = "workspace/"+firm+"/logo.png";
  if (!write && new URL(req.url).searchParams.has("logo")) {
    if (!f.logo) return fail("No logo.",404);
    const image=await (env as any).BUCKET.get(logoKey);
    return image ? new Response(image.body,{headers:{"Content-Type":"image/png","X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}}) : fail("Logo unavailable.",404);
  }
  if (action==="Logo") {
    if (!owner || locked) return deny();
    if (body.previewOnly===true && !body.image) return fail("Choose a logo.");
    if (body.image === "") await (env as any).BUCKET.delete(logoKey);
    else {
      if(typeof body.image!=="string" || body.image.length>480000 || !body.image.startsWith("iVBORw0KGgo"))
        return fail("Choose a smaller image.");
      const png=Uint8Array.from(atob(body.image),c=>c.charCodeAt(0));
      const view=new DataView(png.buffer);
      if(png.length<33 || view.getUint32(12)!==0x49484452 || view.getUint32(16)>720 || view.getUint32(20)>360)
        return fail("Invalid image size.");
      const bucket=(env as any).BUCKET;
      if(body.previewOnly===true){
        const key=logoKey+"-preview-"+crypto.randomUUID();
        try{
          await bucket.put(key,png);
          const copy=new Uint8Array(await (await bucket.get(key)).arrayBuffer());
          if(copy.length!==png.length||!copy.every((v,i)=>v===png[i]))return fail("Upload failed.");
          return ok();
        } finally {await bucket.delete(key);}
      }
      await bucket.put(logoKey,png);
    }
    await db.batch([s("UPDATE firms SET logo=? WHERE id=?",body.image?crypto.randomUUID():"",firm),log(body.image?"Logo uploaded":"Logo removed")]);
    return ok();
  }
  const notify = (recipient, kind, recordId, title, message) =>
    s("INSERT INTO notifications VALUES(?,?,?,?,?,?,?,?,0)", crypto.randomUUID(), firm, recipient, kind, recordId, clean(title, 100), clean(message, 300), t);
  const warehouseRecipients = () => {
    const targets = new Set([f.contact, email]);
    for (const member of members)
      if (permissions[member.role]?.includes("Verify") || permissions[member.role]?.includes("Store")) targets.add(member.email);
    return [...targets].filter(Boolean);
  };
  const notifyWarehouse = async (kind, requestId, title, message) => warehouseRecipients().map(to => notify(to, kind, requestId, title, message));
  const canVerify = can("Verify"), canSubmit = can("Receive");
  if (action === "SubmitReceivingRequest") {
    if (!canSubmit || locked) return deny();
    const items = body.items;
    const customerInfo = body.customerInfo || {};
    const destination = clean(body.warehouse, 30);
    const branches = destination === "WH001-F01" ? [] : await all("SELECT detail FROM operations WHERE firm=? AND kind='Branch' AND status='Active'", firm);
    const warehouseExists = destination === "WH001-F01" || branches.some(row => JSON.parse(row.detail).code === destination);
    if (!Array.isArray(items) || items.length < 1 || items.length > 50 ||
        !clean(customerInfo.name, 90) || !/^WH[0-9]{3}-F[0-9]{2}$/.test(destination) || !warehouseExists)
      return fail("Check the customer, warehouse and package list.");
    const normalized = [];
    const usedIds = new Set();
    for (const [index, raw] of items.entries()) {
      const packageId = clean(raw?.id, 40).toUpperCase() || "PKG-" + crypto.randomUUID().slice(0, 8).toUpperCase();
      const quantity = Number(raw?.quantity ?? 1), mass = Number(raw?.weight);
      const name = clean(raw?.name || raw?.contents, 90), contents = clean(raw?.contents || raw?.name, 180);
      if (!/^[A-Z0-9_-]{1,40}$/.test(packageId) || usedIds.has(packageId) || !name ||
          !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000 ||
          !Number.isFinite(mass) || mass <= 0 || mass > 100000)
        return fail("Check package " + (index + 1) + " and use unique package IDs, positive quantities and weights.");
      usedIds.add(packageId);
      const volume = Number(raw?.volume || 0);
      if (!Number.isFinite(volume) || volume < 0 || volume > 1000) return fail("Check package dimensions.");
      normalized.push({
        id: packageId, tracking: "TRK-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
        name, contents, quantity, weight: mass, volume,
        category: clean(raw?.category || "General", 60),
        condition: clean(raw?.condition || "Good", 40), fragile: raw?.fragile === true,
        notes: clean(raw?.notes, 300),
      });
    }
    if (used + normalized.length > terms(f.plan).cap) return fail("Monthly shipment limit reached.");
    const requestId = crypto.randomUUID();
    const number = "WR-" + new Date(t).getUTCFullYear() + "-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const details = {
      customerInfo: {
        name: clean(customerInfo.name, 90), customerId: clean(customerInfo.customerId, 60),
        phone: clean(customerInfo.phone, 40), email: clean(customerInfo.email, 254).toLowerCase(),
        address: clean(customerInfo.address, 180), country: clean(customerInfo.country, 60),
        region: clean(customerInfo.region, 60), city: clean(customerInfo.city, 60),
      },
      sender: body.sender || {}, receiver: body.receiver || {},
      serviceType: clean(body.serviceType || "Warehouse storage only", 60),
      expectedArrival: clean(body.expectedArrival, 40), priority: clean(body.priority || "Normal", 20),
      instructions: clean(body.instructions, 500), originBranch: clean(body.originBranch, 30),
    };
    if (details.customerInfo.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(details.customerInfo.email)) return fail("Check the customer email.");
    const statements = [s(
      "INSERT INTO receiving_requests(id,firm,number,submitted_by,submitted_email,warehouse,status,created,updated,revision,detail) VALUES(?,?,?,?,?,?,'Pending Warehouse Verification',?,?,0,?)",
      requestId, firm, number, uid, email, destination, t, t, JSON.stringify(details),
    )];
    for (const item of normalized) {
      const packageDetail = {
        ...item, client: details.customerInfo.email, from: clean(body.sender?.pickupLocation || body.sender?.address, 180),
        to: clean(body.receiver?.address || body.receiver?.city, 180), requestNumber: number,
      };
      const history = JSON.stringify([{ t, actor: email, label: "Registered · submitted to " + destination }]);
      if (main) statements.push(s(
        "INSERT INTO parcels(id,customer,product,weight,spot,status,created,history,detail) VALUES(?,?,?,?,NULL,'Pending Warehouse Verification',?,?,?)",
        item.id, details.customerInfo.name, item.name, item.weight, t, history, JSON.stringify(packageDetail),
      ));
      else statements.push(s(
        "INSERT INTO stock(firm,id,customer,product,weight,spot,status,created,history,detail) VALUES(?,?,?,?,?,NULL,'Pending Warehouse Verification',?,?,?)",
        firm, item.id, details.customerInfo.name, item.name, item.weight, t, history, JSON.stringify(packageDetail),
      ));
      statements.push(s(
        "INSERT INTO receiving_request_items(firm,request_id,package_id,expected_quantity,expected_weight,expected_detail,status) VALUES(?,?,?,?,?,?,'Pending Warehouse Verification')",
        firm, requestId, item.id, item.quantity, item.weight, JSON.stringify(item),
      ));
    }
    statements.push(log("Receiving request submitted · " + number));
    statements.push(...await notifyWarehouse("Receiving request", requestId, "Incoming warehouse request", number + " · " + normalized.length + " package(s)"));
    await db.batch(statements);
    return reply({ ok: true, requestId, number, warehouse: destination, status: "Pending Warehouse Verification", packages: normalized.map(({ id, tracking }) => ({ id, tracking })) });
  }
  if (["ConfirmReceivingArrival", "StartReceivingInspection"].includes(action)) {
    if (!canVerify || locked) return deny();
    const requestId = clean(body.requestId, 80);
    const item = await one("SELECT * FROM receiving_requests WHERE firm=? AND id=?", firm, requestId);
    if (!item || item.submitted_email === email) return deny();
    const nextStatus = action === "ConfirmReceivingArrival" ? "Arrived at Warehouse" : "Under Inspection";
    const allowedStatuses = action === "ConfirmReceivingArrival" ? ["Pending Warehouse Verification"] : ["Arrived at Warehouse", "Pending Warehouse Verification"];
    if (!allowedStatuses.includes(item.status)) return fail("This request is no longer ready for that step.");
    const changed = await db.batch([
      s("UPDATE receiving_requests SET status=?,updated=?,revision=revision+1 WHERE firm=? AND id=? AND revision=? AND status=? AND submitted_email<>?", nextStatus, t, firm, requestId, body.revision, item.status, email),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1", firm, email, nextStatus + " · " + item.number, t),
      s("INSERT INTO notifications(id,firm,recipient,kind,record_id,title,body,created,read_at) SELECT ?,?,?,?,?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND status=? AND updated=? AND revision=? AND submitted_email<>?)", crypto.randomUUID(), firm, item.submitted_email, "Receiving request", requestId, "Warehouse request updated", item.number + " · " + nextStatus, t, firm, requestId, nextStatus, t, Number(body.revision)+1, email),
    ]);
    return changed[0].meta.changes ? reply({ ok: true, status: nextStatus }) : fail("Request changed. Refresh and retry.");
  }
  if (action === "VerifyReceivingRequest") {
    if (!canVerify || locked) return deny();
    const requestId = clean(body.requestId, 80);
    const receiving = await one("SELECT * FROM receiving_requests WHERE firm=? AND id=?", firm, requestId);
    if (!receiving || receiving.submitted_email === email || receiving.status !== "Under Inspection") return deny();
    const submitted = await all("SELECT * FROM receiving_request_items WHERE firm=? AND request_id=? ORDER BY package_id", firm, requestId);
    const actual = body.items;
    const signature = body.signature;
    if (!Array.isArray(actual) || actual.length !== submitted.length || typeof signature !== "string" ||
        signature.length > 250000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(signature) || body.confirmed !== true)
      return fail("Confirm the inspection and add an authenticated signature.");
    const byId = new Map(actual.map(i => [String(i?.packageId || ""), i]));
    const checked = [];
    for (const row of submitted) {
      const report = byId.get(row.package_id);
      if (!report) return fail("Every expected package needs an inspection result.");
      const expected = JSON.parse(row.expected_detail), actualQuantity = Number(report.actualQuantity), accepted = Number(report.acceptedQuantity), actualWeight = Number(report.actualWeight || 0);
      const discrepancy = clean(report.discrepancy, 300);
      if (!Number.isSafeInteger(actualQuantity) || actualQuantity < 0 || actualQuantity > 100000 ||
          !Number.isSafeInteger(accepted) || accepted < 0 || accepted > actualQuantity ||
          !Number.isFinite(actualWeight) || actualWeight < 0 || actualWeight > 100000 ||
          ((actualQuantity !== row.expected_quantity || accepted !== actualQuantity || actualWeight !== row.expected_weight) && !discrepancy))
        return fail("Record actual quantity, weight and a discrepancy reason for each difference.");
      checked.push({ row, expected, actualQuantity, accepted, actualWeight, discrepancy, condition: clean(report.condition || expected.condition, 40), notes: clean(report.notes, 300) });
    }
    const acceptedCount = checked.filter(i => i.accepted > 0).length;
    const mismatched = checked.some(i => i.actualQuantity !== i.row.expected_quantity || i.accepted !== i.actualQuantity || i.actualWeight !== i.row.expected_weight);
    const status = acceptedCount === 0 ? "Rejected" : acceptedCount < checked.length || mismatched ? "Partially accepted" : "Verified";
    const inspectionId = crypto.randomUUID(), grn = "GRN-" + new Date(t).getUTCFullYear() + "-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const signedAt = t, comments = clean(body.comments, 1000);
    const signedContent = JSON.stringify({ requestId, number: receiving.number, verifier: email, signedAt, status, comments, signature, items: checked.map(i => ({ packageId: i.row.package_id, actualQuantity: i.actualQuantity, acceptedQuantity: i.accepted, actualWeight: i.actualWeight, discrepancy: i.discrepancy })) });
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signedContent));
    const integrityHash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
    const detail = { requestNumber: receiving.number, warehouse: receiving.warehouse, customer: JSON.parse(receiving.detail).customerInfo, submittedBy: receiving.submitted_email, submitted: JSON.parse(receiving.detail), items: checked.map(i => ({ packageId: i.row.package_id, submitted: i.expected, expectedQuantity: i.row.expected_quantity, actualQuantity: i.actualQuantity, acceptedQuantity: i.accepted, rejectedQuantity: Math.max(0, i.actualQuantity - i.accepted), missingQuantity: Math.max(0, i.row.expected_quantity - i.actualQuantity), expectedWeight: i.row.expected_weight, actualWeight: i.actualWeight, condition: i.condition, discrepancy: i.discrepancy, notes: i.notes })), verifiedBy: email, verifiedAt: signedAt, comments, signatureHash: integrityHash, status };
    const statements = [s("UPDATE receiving_requests SET status=?,updated=?,revision=revision+1,inspection_id=? WHERE firm=? AND id=? AND status='Under Inspection' AND revision=? AND submitted_email<>?", status, t, inspectionId, firm, requestId, body.revision, email)];
    statements.push(s("INSERT INTO warehouse_inspections(id,firm,request_id,version,verifier_email,verified_at,status,comments,signature_hash,grn,detail) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", inspectionId, firm, requestId, receiving.revision + 1, email, signedAt, status, comments, integrityHash, grn, JSON.stringify(detail), firm, requestId, inspectionId));
    for (const check of checked) {
      const itemStatus = check.accepted === 0 ? "Rejected" : check.accepted < check.actualQuantity || check.actualQuantity !== check.row.expected_quantity ? "Partially accepted" : "Accepted";
      const actualDetail = { condition: check.condition, notes: check.notes };
      statements.push(s("INSERT INTO warehouse_inspection_items(firm,inspection_id,package_id,expected_quantity,actual_quantity,accepted_quantity,expected_weight,actual_weight,actual_detail,discrepancy) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", firm, inspectionId, check.row.package_id, check.row.expected_quantity, check.actualQuantity, check.accepted, check.row.expected_weight, check.actualWeight, JSON.stringify(actualDetail), check.discrepancy, firm, requestId, inspectionId));
      statements.push(s("UPDATE receiving_request_items SET actual_quantity=?,accepted_quantity=?,actual_weight=?,actual_detail=?,status=? WHERE firm=? AND request_id=? AND package_id=? AND EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", check.actualQuantity, check.accepted, check.actualWeight, JSON.stringify(actualDetail), itemStatus, firm, requestId, check.row.package_id, firm, requestId, inspectionId));
      const parcelStatus = check.accepted > 0 ? "Awaiting putaway" : "Rejected";
      const parcel = await one("SELECT history FROM " + table + " WHERE " + where + " AND id=?", ...args, check.row.package_id);
      if (!parcel) return fail("A package in this request is missing. Refresh before signing.");
      const newHistory = JSON.stringify([...JSON.parse(parcel.history), { t, actor: email, label: check.accepted > 0 ? "Warehouse verified · awaiting putaway" : "Warehouse rejected · " + (check.discrepancy || "not accepted") }]);
      if (main) statements.push(s("UPDATE parcels SET status=?,history=? WHERE id=? AND status='Pending Warehouse Verification' AND EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", parcelStatus, newHistory, check.row.package_id, firm, requestId, inspectionId));
      else statements.push(s("UPDATE stock SET status=?,history=? WHERE firm=? AND id=? AND status='Pending Warehouse Verification' AND EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", parcelStatus, newHistory, firm, check.row.package_id, firm, requestId, inspectionId));
    }
    statements.push(s("INSERT INTO receiving_signatures(id,firm,request_id,inspection_id,signer_email,signer_name,signature_data,integrity_hash,signed_at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", crypto.randomUUID(), firm, requestId, inspectionId, email, email, signature, integrityHash, signedAt, firm, requestId, inspectionId));
    statements.push(s("INSERT INTO documents(firm,number,kind,style,detail,created,actor) SELECT ?,?,'Goods received note','Signature',?,?,? WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", firm, grn, JSON.stringify(detail), t, email, firm, requestId, inspectionId));
    statements.push(s("INSERT INTO audit SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", firm, email, "Signed " + grn + " · " + receiving.number, t, firm, requestId, inspectionId));
    statements.push(s("INSERT INTO notifications(id,firm,recipient,kind,record_id,title,body,created,read_at) SELECT ?,?,?,?,?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", crypto.randomUUID(), firm, receiving.submitted_email, "Receiving request", requestId, "Warehouse verification complete", receiving.number + " · " + status + " · " + grn, t, firm, requestId, inspectionId));
    for (const recipient of warehouseRecipients())
      statements.push(s("INSERT INTO notifications(id,firm,recipient,kind,record_id,title,body,created,read_at) SELECT ?,?,?,?,?,?,?,?,0 WHERE EXISTS(SELECT 1 FROM receiving_requests WHERE firm=? AND id=? AND inspection_id=?)", crypto.randomUUID(), firm, recipient, "Putaway", requestId, "Verified packages awaiting putaway", receiving.number + " · " + acceptedCount + " accepted package(s)", t, firm, requestId, inspectionId));
    const verified = await db.batch(statements);
    return verified[0]?.meta?.changes
      ? reply({ ok: true, status, grn, inspectionId, integrityHash, acceptedPackages: acceptedCount, rejectedPackages: checked.length - acceptedCount })
      : fail("Request changed while you were reviewing it. Refresh and retry.");
  }
  if (action === "GetReceivingSignature") {
    const requestId = clean(body.requestId || new URL(req.url).searchParams.get("requestId"), 80);
    const requestRow = await one("SELECT submitted_email FROM receiving_requests WHERE firm=? AND id=?", firm, requestId);
    if (!requestRow || (!canVerify && requestRow.submitted_email !== email)) return deny();
    const signed = await one("SELECT signer_email,signer_name,signature_data,integrity_hash,signed_at FROM receiving_signatures WHERE firm=? AND request_id=? ORDER BY signed_at DESC LIMIT 1", firm, requestId);
    return signed ? reply(signed) : fail("No signed receiving document is available.", 404);
  }
  if (action === "ReadNotification") {
    if (!write) return deny();
    const result = await s("UPDATE notifications SET read_at=? WHERE firm=? AND recipient=? AND id=? AND read_at=0", t, firm, email, clean(body.notificationId, 80)).run();
    return result.meta.changes ? ok() : fail("Notification changed or is unavailable.");
  }
  if (action === "AssignPutaway") {
    if (!can("Store") || locked) return deny();
    const packageId = clean(body.id, 40).toUpperCase(), requestId = clean(body.requestId, 80);
    const code = clean(body.spot, 80);
    let normalized = code;
    const full = /^(WH[0-9]{3}-F[0-9]{2})-A-(R0[1-8])-L0([1-4])-B0([1-3])$/.exec(code);
    if (full) normalized = full[1] + "/" + full[2] + "-B" + String((Number(full[3]) - 1) * 3 + Number(full[4])).padStart(2, "0");
    const split = normalized.includes("/") ? normalized.split("/") : ["WH001-F01", normalized];
    const branchRows = split[0] === "WH001-F01" ? [] : await all("SELECT detail FROM operations WHERE firm=? AND kind='Branch' AND status='Active'", firm);
    const layoutRows = await all("SELECT detail FROM operations WHERE firm=? AND kind='Layout' AND status='Active'", firm);
    const branchExists = split[0] === "WH001-F01" || branchRows.some(row => JSON.parse(row.detail).code === split[0]);
    const blocked = layoutRows.some(row => { const detail = JSON.parse(row.detail); return detail.code === split[0] && detail.name === split[1] && ["Blocked", "Disabled"].includes(detail.info); });
    if (split.length !== 2 || !/^R0[1-8]-B(0[1-9]|1[012])$/.test(split[1]) || !branchExists || blocked)
      return fail("Choose an available bin in an authorized warehouse.");
    const packageRow = await one("SELECT p.*,i.status item_status,r.status request_status,r.submitted_email FROM " + table + " p JOIN receiving_request_items i ON i.firm=? AND i.package_id=p.id AND i.request_id=? JOIN receiving_requests r ON r.firm=i.firm AND r.id=i.request_id WHERE " + (main ? "1=1" : "p.firm=?") + " AND p.id=?", ...(main ? [firm, requestId, packageId] : [firm, requestId, firm, packageId]));
    if (!packageRow || !["Accepted", "Partially accepted"].includes(packageRow.item_status) || !["Verified", "Partially accepted", "Awaiting putaway", "In storage"].includes(packageRow.request_status) || !["Awaiting putaway", "In storage"].includes(packageRow.status)) return fail("Only signed, accepted packages can be assigned to storage.");
    const currentAssignment = await one("SELECT * FROM package_assignments WHERE firm=? AND package_id=?", firm, packageId);
    if (currentAssignment?.bin === normalized) return reply({ ok: true, status: "In storage", spot: normalized });
    if ((currentAssignment && packageRow.status !== "In storage") || (!currentAssignment && packageRow.status !== "Awaiting putaway"))
      return fail("Refresh the package before assigning a bin.");
    const card = await one("SELECT weight_capacity,package_capacity,volume_capacity,status FROM bin_cards WHERE firm=? AND bin=?", firm, normalized);
    if (card?.status && card.status !== "Available") return fail("This bin is blocked.");
    const detail = JSON.parse(packageRow.detail), volume = Number(detail.volume || 0);
    const weightCapacity = Number(card?.weight_capacity || 100), packageCapacity = Number(card?.package_capacity || 5), volumeCapacity = Number(card?.volume_capacity || 1);
    const target = await one("SELECT * FROM bin_capacities WHERE firm=? AND bin=?", firm, normalized);
    if (!target) await s("INSERT OR IGNORE INTO bin_capacities(firm,bin,package_capacity,weight_capacity,volume_capacity) VALUES(?,?,?,?,?)", firm, normalized, packageCapacity, weightCapacity, volumeCapacity).run();
    const currentTarget = target || await one("SELECT * FROM bin_capacities WHERE firm=? AND bin=?", firm, normalized);
    if (!currentTarget) return fail("The selected bin is unavailable.");
    const old = currentAssignment ? await one("SELECT * FROM bin_capacities WHERE firm=? AND bin=?", firm, currentAssignment.bin) : null;
    if (currentAssignment && !old) return fail("Current bin details are unavailable.");
    const label = currentAssignment ? "Moved from " + currentAssignment.bin + " to " + normalized : "Put away in " + normalized;
    const updatedHistory = JSON.stringify([...JSON.parse(packageRow.history), { t, actor: email, label }]);
    const statements = [s("UPDATE bin_capacities SET packages=packages+1,weight=weight+?,volume=volume+?,revision=revision+1 WHERE firm=? AND bin=? AND revision=? AND status='Available' AND packages<package_capacity AND weight+?<=weight_capacity AND volume+?<=volume_capacity", packageRow.weight, volume, firm, normalized, currentTarget.revision, packageRow.weight, volume)];
    if (currentAssignment) statements.push(s("UPDATE bin_capacities SET packages=packages-1,weight=weight-?,volume=volume-?,revision=revision+1 WHERE firm=? AND bin=? AND revision=? AND packages>0 AND weight>=? AND volume>=? AND changes()=1", currentAssignment.weight, currentAssignment.volume, firm, currentAssignment.bin, old.revision, currentAssignment.weight, currentAssignment.volume));
    if (currentAssignment) statements.push(s("UPDATE package_assignments SET bin=?,weight=?,volume=?,assigned_by=?,assigned_at=?,revision=revision+1 WHERE firm=? AND package_id=? AND bin=? AND revision=? AND changes()=1", normalized, packageRow.weight, volume, email, t, firm, packageId, currentAssignment.bin, currentAssignment.revision));
    else statements.push(s("INSERT INTO package_assignments(id,firm,package_id,request_id,bin,weight,volume,assigned_by,assigned_at) SELECT ?,?,?,?,?,?,?,?,? WHERE changes()=1", crypto.randomUUID(), firm, packageId, requestId, normalized, packageRow.weight, volume, email, t));
    statements.push(s("UPDATE " + table + " SET status='In storage',history=? WHERE " + where + " AND id=? AND status=? AND history=? AND changes()=1", updatedHistory, ...args, packageId, packageRow.status, packageRow.history));
    statements.push(s("INSERT INTO operations SELECT ?,?,?,?,?,?,? WHERE changes()=1", crypto.randomUUID(), firm, "Movement", email, t, JSON.stringify({ packageId, from: currentAssignment?.bin || null, to: normalized, requestId }), "Completed"));
    statements.push(s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1", firm, email, label + " · " + packageId, t));
    statements.push(s("INSERT INTO notifications(id,firm,recipient,kind,record_id,title,body,created,read_at) SELECT ?,?,?,?,?,?,?,?,0 WHERE changes()=1", crypto.randomUUID(), firm, packageRow.submitted_email, "Putaway", requestId, currentAssignment ? "Package location updated" : "Package placed into storage", packageId + " · " + normalized, t));
    statements.push(s("UPDATE receiving_requests SET status='In storage',updated=?,revision=revision+1 WHERE firm=? AND id=? AND status IN ('Verified','Partially accepted','Awaiting putaway') AND NOT EXISTS(SELECT 1 FROM receiving_request_items i WHERE i.firm=receiving_requests.firm AND i.request_id=receiving_requests.id AND i.status IN ('Accepted','Partially accepted') AND NOT EXISTS(SELECT 1 FROM package_assignments pa WHERE pa.firm=i.firm AND pa.package_id=i.package_id)) AND changes()=1", t, firm, requestId));
    const result = await db.batch(statements);
    return result[0]?.meta?.changes ? reply({ ok: true, status: "In storage", spot: normalized }) : fail("Bin capacity is full or the package changed. Refresh and retry.");
  }
  const canScan=can("Receive") || can("Store") || can("Dispatch");
  if(action==="ScanNote" || action==="ScanHistory") {
    const item=await one("SELECT detail,history FROM "+table+" WHERE "+where+" AND id=?",...args,id);
    if(!item || !(canScan || (me==="Driver" && JSON.parse(item.detail).driver===email)))return deny();
    if(action==="ScanHistory")return reply((await all("SELECT stamp,actor,note FROM scan_notes WHERE firm=? AND package=? ORDER BY stamp DESC LIMIT 100",firm,id)).map(v=>({...v,actor:staffName(v.actor)})));
    if(locked)return deny();
    if(!clean(body.note) || body.note.length>500)return fail("Enter a note of up to 500 characters.");
    if(body.history!==publicHistory(item.history))return fail("Package changed. Scan again to review.");
    const result=await db.batch([
      s("INSERT INTO scan_notes SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM "+table+" WHERE "+where+" AND id=? AND history=?)",firm,id,t,email,body.note.trim(),...args,id,item.history),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",firm,email,"Scan recorded · "+id,t)
    ]);
    return result[0].meta.changes?ok():fail("Scan again to review the latest details.");
  }
  const canPaper=finance || can("Store") || can("Dispatch") || can("Receive");
  if(action==="DocumentList" || action==="Document" || action==="SaveDocument") {
    if(!canPaper)return deny();
    const catalog=papers.filter(p=>p.cargo || finance);
    if(action==="DocumentList")return reply((await all("SELECT number,kind,style,created FROM documents WHERE firm=? ORDER BY created DESC",firm)).filter(d=>catalog.some(p=>p.name===d.kind)));
    if(action==="Document"){
      const row=await one("SELECT * FROM documents WHERE firm=? AND number=?",firm,body.number);
      if(!row || !catalog.some(p=>p.name===row.kind))return deny();
      return reply({...JSON.parse(row.detail),number:row.number,kind:row.kind,style:row.style});
    }
    const d=body.doc, paper=catalog.find(p=>p.name===d?.kind), design=designs.find(p=>p.name===d?.style);
    if(locked || !paper || !design || paper.tier>tier || design.tier>tier)return deny();
    const valid=(v,max)=>typeof v==="string" && v.length<=max;
    const dateOk=v=>valid(v,10)&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
    if(!valid(d.client,120)||!d.client.trim()||!valid(d.address,240)||!valid(d.reference,120)||
      !valid(d.notes,4000)||!valid(d.terms,1000)||!valid(d.signer,100)||!valid(d.title,100)||
      !dateOk(d.date)||(d.due!==""&&(!dateOk(d.due)||d.due<d.date))||
      !Array.isArray(d.lines)||!d.lines.length||d.lines.length>40||
      !d.lines.every(l=>valid(l?.text,200)&&l.text.trim()&&Number.isFinite(l.qty)&&l.qty>0&&l.qty<=1000000&&Number.isSafeInteger(l.rate)&&l.rate>=0&&l.rate<=1e12)||
      !Number.isFinite(d.tax)||d.tax<0||d.tax>100||!Number.isSafeInteger(d.shipping)||d.shipping<0||!Number.isSafeInteger(totals(d).total))
      return fail("Check dates, item descriptions, quantities and amounts.");
    if(paper.code==="RC" && (!d.reference.trim()||totals(d).total<=0))return fail("Enter the payment reference and amount received.");
    const number=paper.code+"-"+crypto.randomUUID().slice(0,8).toUpperCase();
    const {client,address,reference,notes,terms:conditions,signer,title,date,due,tax,shipping}=d;
    const detail={client,address,reference,notes,terms:conditions,signer,title,date,due,tax,shipping,
      company:f.name,contact:[profile.billingEmail||f.contact,profile.phone,profile.address].filter(Boolean).join(" · "),
      lines:d.lines.map(({text,qty,rate})=>({text,qty,rate}))};
    await db.batch([s("INSERT INTO documents VALUES(?,?,?,?,?,?,?)",firm,number,paper.name,design.name,JSON.stringify(detail),t,email),log("Created "+number)]);
    return reply({...detail,number,kind:paper.name,style:design.name});
  }
  const ops = await all(
    "SELECT * FROM operations WHERE firm=? ORDER BY created DESC",
    firm,
  );
  const modulePage={Rate:25,Count:21,Support:24,Pickup:13,Delivery:14,Storage:15,Branch:19,Layout:20,Vehicle:16,Route:17,Maintenance:26,Notice:22};
  const allowed = (kind) => hasPage(me,modulePage[kind]) && mayManage(kind);
  const mayManage = (kind) =>
    kind === "Rate"
      ? finance
      : kind === "Count"
        ? can("Store")
        : kind === "Support" ||
            kind === "Pickup" ||
            kind === "Delivery" ||
            kind === "Storage"
          ? lead || can("Dispatch") || me === "Customer Service"
          : lead;
  const opts = ops.map((o) => ({ ...o, detail: JSON.parse(o.detail) }));
  if (action === "BinCard") {
    if (locked || !can("Store")) return deny();
    const { bin, label, storage, notes, revision } = body;
    const weightCapacity = Number(body.weightCapacity ?? 100), packageCapacity = Number(body.packageCapacity ?? 5), volumeCapacity = Number(body.volumeCapacity ?? 1), status = body.status || "Available";
    if (typeof bin !== "string" ||
        !/^(?:WH[0-9]{3}-F[0-9]{2}\/)?R0[1-8]-B(0[1-9]|1[012])$/.test(bin) ||
        (bin.includes("/") && bin.split("/")[0] !== "WH001-F01" && !opts.some(o => o.kind === "Branch" && o.detail.code === bin.split("/")[0])) ||
        typeof label !== "string" || label.length > 60 ||
        typeof storage !== "string" || !storage.trim() || storage.length > 40 ||
        typeof notes !== "string" || notes.length > 500 ||
        !Number.isFinite(weightCapacity) || weightCapacity <= 0 || weightCapacity > 100000 ||
        !Number.isSafeInteger(packageCapacity) || packageCapacity < 1 || packageCapacity > 1000 ||
        !Number.isFinite(volumeCapacity) || volumeCapacity <= 0 || volumeCapacity > 1000 ||
        !["Available", "Blocked"].includes(status) ||
        !Number.isSafeInteger(revision) || revision < 0)
      return fail("Check the bin and card fields.");
    const capacity = await one("SELECT * FROM bin_capacities WHERE firm=? AND bin=?", firm, bin);
    if (capacity && (capacity.packages > packageCapacity || capacity.weight > weightCapacity || capacity.volume > volumeCapacity || (status === "Blocked" && capacity.packages > 0)))
      return fail("Move the stored packages before reducing or blocking this bin.");
    const fields = [label.trim(), storage.trim(), notes.trim(), weightCapacity, packageCapacity, volumeCapacity, status];
    const writeCard = revision === 0
      ? s("INSERT OR IGNORE INTO bin_cards(firm,bin,label,storage,notes,revision,weight_capacity,package_capacity,volume_capacity,status) VALUES(?,?,?,?,?,1,?,?,?,?)", firm, bin, ...fields)
      : s("UPDATE bin_cards SET label=?,storage=?,notes=?,weight_capacity=?,package_capacity=?,volume_capacity=?,status=?,revision=revision+1 WHERE firm=? AND bin=? AND revision=?", ...fields, firm, bin, revision);
    const result = await db.batch([writeCard,
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1", firm, email, "Bin card saved · " + bin, t),
      s("UPDATE bin_capacities SET package_capacity=?,weight_capacity=?,volume_capacity=?,status=?,revision=revision+1 WHERE firm=? AND bin=? AND changes()=1", packageCapacity, weightCapacity, volumeCapacity, status, firm, bin)]);
    return result[0].meta.changes ? ok() : fail("Someone changed this bin. Close and reopen the card to review their update.");
  }
  if (action === "Position") {
    if (!lead || locked) return deny();
    const { floor, positions, revision } = body;
    if (
      !validLayout(positions) ||
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      (floor !== "WH001-F01" &&
        !opts.some((o) => o.kind === "Branch" && o.detail.code === floor))
    )
      return fail("Invalid floor or rack positions.");
    const q =
      revision === 0
        ? s(
            "INSERT OR IGNORE INTO rack_positions VALUES(?,?,1,?)",
            firm,
            floor,
            JSON.stringify(positions),
          )
        : s(
            "UPDATE rack_positions SET positions=?,revision=revision+1 WHERE firm=? AND floor=? AND revision=?",
            JSON.stringify(positions),
            firm,
            floor,
            revision,
          );
    const saved = await db.batch([
      q,
      s(
        "INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",
        firm,
        email,
        "Rack layout saved · " + floor,
        t,
      ),
    ]);
    return saved[0].meta.changes
      ? ok()
      : fail("Layout changed elsewhere. Cancel to load the newest version.");
  }
  if (action === "Record" && !locked) {
    const k = body.kind;
    if (
      ![
        "Branch",
        "Vehicle",
        "Maintenance",
        "Rate",
        "Count",
        "Route",
        "Layout",
        "Notice",
      ].includes(k) ||
      !allowed(k)
    )
      return deny();
    const d = {
      name: clean(body.name),
      info: clean(body.info, 500),
      code: clean(body.code, 30),
      driver: clean(body.driver).toLowerCase(),
    };
    if (!d.name) return fail("Name required.");
    if (
      k === "Branch" &&
      (!/^WH[0-9]{3}-F[0-9]{2}$/.test(d.code) ||
        d.code === "WH001-F01" ||
        opts.some((o) => o.kind === "Branch" && o.detail.code === d.code))
    )
      return fail("Enter a new location code like WH002-F01.");
    if (
      k === "Layout" &&
      (!/^R0[1-8]-B(0[1-9]|1[012])$/.test(d.name) ||
        !["Blocked", "Disabled", "Available"].includes(d.info))
    )
      return fail("Invalid location.");
    if (
      k === "Layout" &&
      d.info !== "Available" &&
      (await one(
        "SELECT id FROM " + table + " WHERE " + where + " AND spot=?",
        ...args,
        (d.code === "WH001-F01" ? "" : d.code + "/") + d.name,
      ))
    )
      return fail("Move the stored package first.");
    await db.batch([record(k, d, "Active"), log(k + " · " + d.name)]);
    return ok();
  }
  if (action === "Resolve" && !locked) {
    let o = opts.find((x) => x.id === id);
    if (
      !o ||
      !allowed(o.kind) ||
      !["Approved", "Rejected", "Completed", "Closed"].includes(body.status) ||
      ["Layout", "Branch"].includes(o.kind)
    )
      return deny();
    await db.batch([
      s(
        "UPDATE operations SET status=? WHERE id=? AND firm=?",
        body.status,
        id,
        firm,
      ),
      log(o.kind + " · " + body.status),
    ]);
    return ok();
  }
  if (spot != null && typeof spot !== "string") return deny();
  const splitSpot = spot?.includes("/") ? spot.split("/") : ["WH001-F01", spot];
  if (
    spot &&
    (spot.startsWith("WH001-F01/") ||
      splitSpot.length !== 2 ||
      (splitSpot[0] !== "WH001-F01" &&
        !opts.some(
          (o) => o.kind === "Branch" && o.detail.code === splitSpot[0],
        )) ||
      ["Blocked", "Disabled"].includes(
        opts.find(
          (o) =>
            o.kind === "Layout" &&
            o.detail.code === splitSpot[0] &&
            o.detail.name === splitSpot[1],
        )?.detail.info,
      ))
  )
    return fail("Location unavailable.");
  const dispatch = can("Dispatch");
  if (
    [
      "Allocate",
      "Deliver",
      "GPS",
      "Charge",
      "Settle",
      "Stage",
      "Link",
    ].includes(action) &&
    !locked
  ) {
    const item = await one(
      "SELECT * FROM " + table + " WHERE " + where + " AND id=?",
      ...args,
      id,
    );
    if (!item) return deny();
    const d = JSON.parse(item.detail),
      events = JSON.parse(item.history),
      driver = me === "Driver" && d.driver === email;
    let status = item.status,
      label = "";
    if (action === "GPS" || action === "Deliver") {
      if (!(driver || dispatch) || status !== "Dispatched") return deny();
      if (action === "GPS") {
        if (
          !Number.isFinite(body.lat) ||
          !Number.isFinite(body.lng) ||
          Math.abs(body.lat) > 90 ||
          Math.abs(body.lng) > 180
        )
          return fail("Invalid coordinates.");
        d.gps = { lat: body.lat, lng: body.lng, t };
      } else {
        if (!clean(body.proof))
          return fail("Enter recipient and proof reference.");
        d.proof = clean(body.proof, 300);
        delete d.gps;
        status = label = "Delivered";
      }
    }
    if (action === "Allocate") {
      const v = opts.find(
        (o) =>
          o.kind === "Vehicle" &&
          o.detail.code !== "TRAILER" &&
          o.id === body.vehicle &&
          o.status === "Active",
      );
      if (!dispatch || !v || status === "Delivered") return deny();
      delete d.gps;
      d.vehicle = v.detail.name;
      d.driver = v.detail.driver;
      d.to = clean(body.to) || d.to;
      d.from = clean(body.from) || d.from;
      d.eta = clean(body.eta);
      label = "Assigned to " + d.vehicle;
    }
    if (action === "Link") {
      if (!lead || !hasPage(me,5) || !/^\S+@\S+\.\S+$/.test(body.client)) return deny();
      d.client = clean(body.client).toLowerCase();
      label = "Customer access updated";
    }
    if (action === "Stage") {
      if (
        !can("Store") ||
        !["Registered", "Picked up", "Ready for dispatch"].includes(status)
      )
        return deny();
      status = label = {
        Registered: "Picked up",
        "Picked up": "In transit",
        "Ready for dispatch": "Packed",
      }[status];
    }
    if (action === "Charge" || action === "Settle") {
      if (!finance || d.paid) return deny();
      if (action === "Charge") {
        if (!(Number.isSafeInteger(+body.amount) && +body.amount > 0))
          return fail("Enter a positive TZS amount.");
        d.charge = +body.amount;
        label = "Invoice issued";
      } else {
        if (!d.charge || !clean(body.reference))
          return fail("Payment reference required.");
        d.paid = clean(body.reference);
        label = "Payment recorded";
      }
    }
    if (label) events.push({ label, actor: email, t });
    let r = await s(
      "UPDATE " +
        table +
        " SET status=?,detail=?,history=? WHERE " +
        where +
        " AND id=? AND detail=? AND history=?",
      status,
      JSON.stringify(d),
      JSON.stringify(events),
      ...args,
      id,
      item.detail,
      item.history,
    ).run();
    return r.meta.changes ? ok() : fail("Shipment changed. Refresh and retry.");
  }

  if (!write) {
    let parcels = await all(
      "SELECT p.*,COALESCE(pa.bin,p.spot) AS current_bin FROM " + table + " p LEFT JOIN package_assignments pa ON pa.firm=? AND pa.package_id=p.id WHERE " + (main ? "1=1" : "p.firm=?") + " ORDER BY p.created DESC",
      firm, ...args,
    );
    parcels = parcels
      .map((p) => ({ ...p, spot: p.current_bin || p.spot, d: JSON.parse(p.detail) }))
      .filter((p) => me !== "Driver" || p.d.driver === email);
    parcels=parcels.map(p=>{
      const d={...p.d};
      if(!finance){delete d.paid;delete d.charge;}
      if(!lead)delete d.client;
      if(!hasPage(me,27)){delete d.gps;delete d.driver;}
      return {...p,history:publicHistory(p.history),d,detail:JSON.stringify(d)};
    });
    const directory = admin
      ? await all(
      "SELECT f.id,f.name,f.contact,f.kind,f.state,f.plan,f.created,f.until_ms,f.activation_until_ms,f.revision,f.profile,q.price,q.seats quotedSeats,q.cap quotedCap,q.firm quoteRequested,(SELECT count(*) FROM stock WHERE firm=f.id AND created>=?) monthly,1+(SELECT count(*) FROM staff WHERE firm=f.id) seats,CASE WHEN f.id='main' THEN (SELECT count(*) FROM parcels) ELSE (SELECT count(*) FROM stock WHERE firm=f.id) END volume FROM firms f LEFT JOIN quotes q ON q.firm=f.id ORDER BY f.created DESC",month,
        )
      : [];
    const receivingRequests = can("Receive") || can("Verify") || can("Store")
      ? await all(
          "SELECT * FROM receiving_requests WHERE firm=? " + (can("Verify") ? "" : can("Store") ? "AND (submitted_email=? OR status IN ('Verified','Partially accepted','Awaiting putaway','In storage')) " : "AND submitted_email=? ") + "ORDER BY created DESC LIMIT 100",
          ...(can("Verify") ? [firm] : [firm, email]),
        )
      : [];
    const requestsWithItems = await Promise.all(receivingRequests.map(async requestRow => ({
      ...requestRow,
      detail: JSON.parse(requestRow.detail),
      items: await Promise.all((await all("SELECT * FROM receiving_request_items WHERE firm=? AND request_id=? ORDER BY package_id", firm, requestRow.id)).map(async item => {
        const assigned=await one("SELECT bin FROM package_assignments WHERE firm=? AND package_id=?",firm,item.package_id);
        return {...item, expected: JSON.parse(item.expected_detail), actual: JSON.parse(item.actual_detail || "{}"), bin:assigned?.bin||""};
      })),
    })));
    const notifications = await all("SELECT id,kind,record_id,title,body,created,read_at FROM notifications WHERE firm=? AND recipient=? ORDER BY created DESC LIMIT 100", firm, email);
    return reply({
      binCards: !hasPage(me,1) ? [] : await all(
        "SELECT bin,label,storage,notes,revision,weight_capacity,package_capacity,volume_capacity,status FROM bin_cards WHERE firm=?", firm),
      layouts: !hasPage(me,1) ? [] : (
        await all(
          "SELECT floor,revision,positions FROM rack_positions WHERE firm=?",
          firm,
        )
      ).map((r) => ({ ...r, positions: JSON.parse(r.positions) })),
      tier,
      routing: admin ? !!(env as any).MAPBOX_PUBLIC_TOKEN : undefined,
      receivingRequests: requestsWithItems,
      notifications,
      logo:f.logo, canPaper, canScan:canScan || me==="Driver",
      directory: directory.map(row => ({...row,profile:JSON.parse(row.profile)})),
      kind: f.kind,
      ops: opts.filter((o) =>
        me !== "Driver"
          ? allowed(o.kind) ||
            (hasPage(me,1) && ["Branch","Layout"].includes(o.kind)) || (["Notice","Vehicle","Route"].includes(o.kind) && hasPage(me,modulePage[o.kind]))
          : o.kind === "Notice",
      ).map(o=>({...o,actor:staffName(o.actor)})),
      used,
      locked,
      quote: owner ? quote : null,
      quotes: admin
        ? await all("SELECT * FROM quotes WHERE price IS NULL")
        : [],
      cap: terms(f.plan).cap,
      parcels,
      me,
      effective,
      limit,
      name: f.name,
      email,
      admin,
      contact: can("Team")? f.contact : undefined,
      documentContact: canPaper ? [profile.billingEmail || f.contact,profile.phone,profile.address].filter(Boolean).join(" · ") : undefined,
      profile: owner ? profile : undefined,
      accountRevision: owner ? f.revision : undefined,
      until: f.until_ms,
      activationUntil:f.activation_until_ms,
      renew: f.renew,
      members: can("Team")
        ? members.map(({ email, role, uid }, i) => ({
            email,
            role,
            status: i >= limit - 1 ? "Paused" : uid ? "Active" : "Invited",
          }))
        : [],
      bills: owner
        ? await all(
            "SELECT * FROM bills WHERE firm=? ORDER BY created DESC",
            firm,
          )
        : [],
      queue: admin
        ? await all("SELECT * FROM bills ORDER BY status,created DESC")
        : [],
      audit: owner
        ? await all(
            "SELECT * FROM audit WHERE firm=? ORDER BY stamp DESC LIMIT 50",
            firm,
          )
        : [],
    });
  }
  if (["Invite", "Role", "Remove"].includes(action)) {
    if (locked && action !== "Remove") return fail("Renew your plan first.");
    if (!can("Team")) return deny();
    const target = String(body.email || "")
        .trim()
        .toLowerCase(),
      old = members.find((a) => a.email === target);
    if (
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(target) ||
      target.length > 200 ||
      [email, f.contact].includes(target)
    )
      return fail("Enter a different valid staff email.");
    if (
      !owner &&
      (["Manager", "Company Admin"].includes(old?.role) ||
        ["Manager", "Company Admin"].includes(role))
    )
      return deny();
    if (
      action !== "Remove" &&
      (role === "Owner" || !Object.hasOwn(permissions, role))
    )
      return deny();
    if (action === "Invite" && old)
      return fail("This email already has a seat.");
    if (action !== "Invite" && !old) return fail("Refresh the team list.");
    let cmd =
      action === "Invite"
        ? s(
            "INSERT INTO staff(firm,email,role) SELECT ?,?,? WHERE (SELECT count(*) FROM staff WHERE firm=?)<?",
            firm,
            target,
            role,
            firm,
            limit - 1,
          )
        : action === "Role"
          ? s(
              "UPDATE staff SET role=? WHERE firm=? AND email=? AND role=?",
              role,
              firm,
              target,
              old.role,
            )
          : s(
              "DELETE FROM staff WHERE firm=? AND email=? AND role=?",
              firm,
              target,
              old.role,
            );
    const result = await db.batch([
      cmd,
      s(
        "INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",
        firm,
        email,
        action + " · " + target + " " + (role || ""),
        t,
      ),
    ]);
    return result[0].meta.changes
      ? ok()
      : fail("Seat limit reached or staff changed.");
  }
  if (action === "Request" && (owner || elevated)) {
    await db.batch([
      s("INSERT OR IGNORE INTO quotes(firm,name,contact) VALUES(?,?,?)", firm,f.name,profile.billingEmail || f.contact),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",firm,email,"Enterprise quote requested",t),
    ]);
    return ok();
  }
  if (action === "EditAccount" || action === "DeleteAccount") {
    if ((!owner && !elevated) || (action === "DeleteAccount" && main)) return deny();
    if (body.revision !== f.revision)
      return fail("Account changed. Reopen this form to review the latest details.");
    if (action === "EditAccount") {
      const name = clean(body.name, 61);
      const phone = clean(body.phone, 31);
      const address = clean(body.address, 161);
      const billingEmail = clean(body.billingEmail, 255).toLowerCase();
      if (!name || name.length > 60 || phone.length > 30 || address.length > 160 ||
          billingEmail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(billingEmail))
        return fail("Enter a valid account name and billing email. Check phone and address lengths.");
      const result = await db.batch([
        s("UPDATE firms SET name=?,profile=?,revision=revision+1 WHERE id=? AND owner=? AND revision=?",
          name, JSON.stringify({phone,address,billingEmail}), firm, f.owner, f.revision),
        s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",firm,email,"Account details updated",t),
        s("UPDATE quotes SET name=?,contact=? WHERE firm=? AND changes()=1", name,billingEmail,firm)
      ]);
      return result[0].meta.changes ? ok() : fail("Account changed. Reopen the form.");
    }
    if (body.confirmName !== f.name || body.acknowledged !== true)
      return fail("Type the exact workspace name and confirm permanent deletion.");
    const result = await db.batch([
      s("DELETE FROM firms WHERE id=? AND owner=? AND name=? AND revision=? AND id!='main'",
        firm, f.owner, f.name, f.revision),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1", firm,email,"Workspace deleted · "+f.name,t),
      ...["receiving_signatures","warehouse_inspection_items","warehouse_inspections","package_assignments","receiving_request_items","notifications","bin_capacities","receiving_requests","staff","stock","operations","quotes","rack_positions","bin_cards","documents","scan_notes"].map(table =>
        s("DELETE FROM "+table+" WHERE firm=? AND NOT EXISTS (SELECT 1 FROM firms WHERE id=?)", firm,firm))
    ]);
    if(result[0].meta.changes && f.logo) await (env as any).BUCKET.delete(logoKey);
    return result[0].meta.changes ? ok() : fail("Account changed. Reopen the form.");
  }
  if (action === "Subscribe" && (owner || elevated)) {
    if(f.activation_until_ms&&!admin)return fail("This provider plan is covered for one year. Request any change or renewal from the customer dashboard.",409);
    if (
      !Object.hasOwn(plans, plan) ||
      !terms(plan)?.price ||
      members.length >= terms(plan).seats ||
      used > terms(plan).cap
    )
      return fail("Check plan capacity or quote.");
    if (body.revision !== undefined && body.revision !== f.revision)
      return fail("Your subscription changed. Review your plan and try again.");
    if (plan === f.plan && (elevated || f.renew)) return fail("This plan is already active.");
    if (locked && open) return fail("Settle the overdue invoice first.");
    if (plan === f.plan && !locked && !open) {
      await s(
        "UPDATE firms SET renew=1,revision=revision+1 WHERE id=?",
        firm,
      ).run();
      return ok();
    }
    const end = next(t);
    let r = await db.batch([
      s(
        "UPDATE firms SET plan=?,until_ms=?,renew=1,revision=revision+1 WHERE id=? AND revision=?",
        plan,
        end,
        firm,
        f.revision,
      ),
      s(
        "UPDATE bills SET status='Void' WHERE firm=? AND status='Open' AND changes()=1",
        firm,
      ),
      invoice(plan, t, end, f.revision + 1),
      s("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",firm,email,"Plan changed · " + plan,t),
    ]);
    return r[0].meta.changes ? ok() : fail("Please refresh.");
  }
  if (action === "Cancel" && owner) {
    await db.batch([
      s("UPDATE firms SET renew=0,revision=revision+1 WHERE id=?", firm),
      log("Renewal stopped"),
    ]);
    return ok();
  }
  if (
    action === "Rename" &&
    owner &&
    body.name?.trim() &&
    body.name.length <= 60
  ) {
    await db.batch([
      s("UPDATE firms SET name=?,revision=revision+1 WHERE id=?", body.name.trim(), firm),
      log("Renamed to " + body.name),
    ]);
    return ok();
  }
  if (locked) return fail("Subscription inactive. Contact your owner.");
  if (
    !["Receive", "Store", "Pick", "Release", "Dispatch"].includes(action) ||
    !can(action)
  )
    return deny();
  if (
    spot !== null &&
    (typeof spot !== "string" ||
      !/^R0[1-8]-B(0[1-9]|1[012])$/.test(splitSpot[1]))
  )
    return fail("Invalid location");
  if (typeof id !== "string" || !/^[A-Z0-9_-]{1,40}$/.test(id))
    return fail("Enter a valid package ID");
  if (action === "Receive") {
    if (spot) return fail("Registering a shipment cannot assign warehouse inventory. Submit a receiving request instead.");
    if (body.client && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.client))
      return fail("Check customer email.");
    if (
      ![product, customer].every(
        (x) => typeof x === "string" && x.trim() && x.length <= 90,
      ) ||
      !(+weight > 0 && +weight <= 100000)
    )
      return fail("Check package details");
    const saved = await s(
      "INSERT INTO " +
        table +
        " SELECT " +
        (main ? "" : "?,") +
        "?,?,?,?,?,?,?,?,? WHERE (SELECT count(*) FROM " +
        table +
        " WHERE " +
        where +
        " AND created>=?)<?",
      ...args,
      id,
      customer.trim(),
      product.trim(),
      +weight,
      spot,
      "Registered",
      t,
      JSON.stringify([
        {
          t,
          actor: email,
          label: "Registered",
        },
      ]),
      JSON.stringify({
        client: clean(body.client).toLowerCase(),
        from: clean(body.from),
        to: clean(body.to),
        qty: Math.max(1, Math.floor(+body.qty || 1)),
      }),
      ...args,
      month,
      terms(f.plan).cap,
    ).run();
    if (!saved.meta.changes) return fail("Monthly shipment limit reached.");
  } else {
    const p = await one(
      "SELECT p.*,COALESCE(pa.bin,p.spot) AS current_bin FROM " + table + " p LEFT JOIN package_assignments pa ON pa.firm=? AND pa.package_id=p.id WHERE " + (main ? "1=1" : "p.firm=?") + " AND p.id=?",
      firm, ...args,
      id,
    );
    if (p) p.spot = p.current_bin || p.spot;
    if (
      !p ||
      (p.history !== history && publicHistory(p.history) !== history) ||
      ["Delivered", "Dispatched", "Registered", "Picked up"].includes(p.status)
    )
      return fail("Package changed. Reopen it.");
    if (
      (action === "Store") !== !!spot ||
      (!p.spot && ["Pick", "Release"].includes(action))
    )
      return fail("Invalid movement");
    if (action === "Store" && (!p.spot && p.status !== "In storage"))
      return fail("Use the verified putaway workflow before storing a package.");
    if (["Pick", "Release", "Dispatch"].includes(action)) {
      const assignment = await one("SELECT * FROM package_assignments WHERE firm=? AND package_id=?", firm, id);
      if (assignment) {
        if (!db.transaction) return fail("Atomic inventory movement is unavailable. Contact your administrator.", 503);
        const nextStatus = action === "Pick" ? "Ready for dispatch" : action === "Release" ? "Awaiting putaway" : "Dispatched";
        const recipient = await one("SELECT r.submitted_email FROM receiving_requests r JOIN receiving_request_items i ON i.firm=r.firm AND i.request_id=r.id WHERE r.firm=? AND i.package_id=?", firm, id);
        try {
          return await db.transaction(async () => {
            const capacity = await one("SELECT * FROM bin_capacities WHERE firm=? AND bin=?", firm, assignment.bin);
            if (!capacity) throw new Error("Current bin capacity is unavailable.");
            const freed = await s("UPDATE bin_capacities SET packages=packages-1,weight=weight-?,volume=volume-?,revision=revision+1 WHERE firm=? AND bin=? AND revision=? AND packages>0 AND weight>=? AND volume>=?", assignment.weight, assignment.volume, firm, assignment.bin, capacity.revision, assignment.weight, assignment.volume).run();
            if (!freed.meta.changes) throw new Error("Current bin changed. Refresh and retry.");
            const deleted = await s("DELETE FROM package_assignments WHERE firm=? AND package_id=? AND bin=? AND revision=?", firm, id, assignment.bin, assignment.revision).run();
            if (!deleted.meta.changes) throw new Error("Package location changed. Refresh and retry.");
            const label = { Pick: "Picked from ", Release: "Released from ", Dispatch: "Dispatched from " }[action] + assignment.bin;
            const events = JSON.stringify([...JSON.parse(p.history), { t, actor: email, label }]);
            const changed = await s("UPDATE " + table + " SET status=?,spot=NULL,history=? WHERE " + where + " AND id=? AND history=? AND status=?", nextStatus, events, ...args, id, p.history, p.status).run();
            if (!changed.meta.changes) throw new Error("Package changed. Refresh and retry.");
            await s("INSERT INTO operations VALUES(?,?,?,?,?,?,?)", crypto.randomUUID(), firm, "Movement", email, t, JSON.stringify({ packageId: id, from: assignment.bin, to: null, action }), "Completed").run();
            await log(label + " · " + id).run();
            if (recipient?.submitted_email) await notify(recipient.submitted_email, "Package movement", id, "Package " + nextStatus.toLowerCase(), id + " · " + nextStatus).run();
            return ok();
          });
        } catch (e) {
          return fail(String(e?.message || "Package changed. Refresh and retry."));
        }
      }
    }
    const status =
      action === "Dispatch"
        ? "Dispatched"
        : action === "Pick"
          ? "Ready for dispatch"
          : action === "Release"
            ? "Awaiting putaway"
            : "In storage";
    let label = spot
      ? (p.spot ? "Moved from " + p.spot + " to " : "Assigned to ") + spot
      : { Pick: "Picked", Release: "Released", Dispatch: "Dispatched" }[
          action
        ] + (p.spot ? " from " + p.spot : "");
    let result = await s(
      "UPDATE " +
        table +
        " SET status=?,spot=?,history=? WHERE " +
        where +
        " AND id=? AND history=?",
      status,
      spot,
      JSON.stringify([...JSON.parse(p.history), { t, actor: email, label }]),
      ...args,
      id,
      p.history,
    ).run();
    if (!result.meta.changes)
      return fail("Record changed. Refresh and try again.");
  }
  return ok();
}
async function run(req: Request) {
  try {
    return await handle(req);
  } catch (e) {
    if (String(e).includes("UNIQUE"))
      return fail(
        "Package ID, storage box or payment reference already in use.",
      );
    return fail("Unable to complete this request. Try again.",500);
  }
}
export const GET = run;
export const POST = run;
