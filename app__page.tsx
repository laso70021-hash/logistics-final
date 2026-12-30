"use client";
import {useId as useId25} from "react";
import {Mail as Mail25,FileText as File25,Headphones as Headphones25,Container as Container25} from "lucide-react";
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
  LockKeyhole,
  LocateFixed,
  ClipboardList,
  Inbox,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import jsQR from "jsqr";

const neonAuthUrl=(import.meta as any).env?.VITE_NEON_AUTH_URL||"";
let authClientPromise:Promise<any>|null=null;
function getAuthClient(){
  return authClientPromise??=(import("@neon/neon-js/auth").then(({createAuthClient})=>createAuthClient(neonAuthUrl)));
}
let cachedNeonToken="",cachedNeonTokenUntil=0;
async function neonAccessToken(){
  if(cachedNeonToken&&cachedNeonTokenUntil>Date.now()+30000)return cachedNeonToken;
  try{
    const result=await (await getAuthClient()).getSession();
    const token=(result.data?.session as any)?.token||"";
    cachedNeonToken=token;
    if(token){
      const encoded=token.split(".")[1]?.replace(/-/g,"+").replace(/_/g,"/");
      const payload=encoded?JSON.parse(atob(encoded)):{};
      cachedNeonTokenUntil=Number(payload.exp||0)*1000||Date.now()+600000;
    }else cachedNeonTokenUntil=0;
    return token;
  }catch{cachedNeonToken="";cachedNeonTokenUntil=0;return "";}
}
function clearNeonToken(){cachedNeonToken="";cachedNeonTokenUntil=0;}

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
import { validLayout, defaultLayout, plans, permissions, papers, designs, totals, workspaces, hasPage, landing } from "./plans";
const money = (n) => "TZS " + n.toLocaleString("en-US");
const date = (n) =>
  new Date(n).toLocaleDateString("en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Dar_es_Salaam",
  });
// Owner overrides last only for this running page, never for a later sign-in.
const roleSelections=new globalThis.Map<string,string>();
function roleHeaders(firm) {
  const role=roleSelections.get(firm);
  return role ? {"X-Workspace-Role":role} : {};
}
// Guest previews never use the authenticated store or change session cookies.
const previewRoles=["Company","Agent","Customer",...Object.keys(permissions).filter(r=>r!=="Owner")];
const previewParam=typeof window==="undefined"?null:new URLSearchParams(window.location.search).get("preview");
const guestRole=previewRoles.includes(previewParam)?previewParam:previewParam===null?null:"all";
function sampleStore(role,rich=false){
  const kind=role==="Agent"?"Agent":"Company",id="preview-"+kind.toLowerCase();
  const me=["Company","Agent"].includes(role)?"Owner":role;
  const can=a=>permissions[me]?.includes(a);
  const staff=previewRoles.slice(3).map(role=>({role,email:role.toLowerCase().replaceAll(" ","-")+"@example.invalid",status:"Active"}));
  const email=role.toLowerCase().replaceAll(" ","-")+"@example.invalid",name="Demo "+kind;
  const created=Date.now()-3600000;
  const history=[{label:"Received",t:created,actor:name}];
  const d={from:"Dar es Salaam",to:"Arusha",client:"customer@example.invalid",driver:"driver@example.invalid",charge:45000,paid:false};
  const item={id:"DEMO-1001",firm:id,customer:"Demo Customer",product:"Office supplies",weight:12,status:"Awaiting putaway",spot:null,created};
  const customer=role==="Customer";
  const session={admin:false,email,demo:role,preview:true,loginKind:customer?"Customer":me==="Owner"?kind:"Staff",
    invites:[],requests:[],accounts:customer?[]:[{id,name,kind,role:me}],
    providers:customer?[{id,name}]:[],mine:customer?[{...item,detail:d,history}]:[]};
  const scan=can("Receive")||can("Store")||can("Dispatch");
  const account:any={admin:false,email,me,kind,name,effective:"Professional",tier:4,locked:false,limit:100,cap:2000,used:1,
    until:created+30*86400000,renew:false,canScan:scan||me==="Driver",canPaper:scan||can("Finance")||can("Team"),
    profile:{},members:can("Team")?staff:[],bills:[],queue:[],quotes:[],audit:[],directory:[],layouts:[],binCards:[],ops:[],
    parcels:[{...item,d,detail:JSON.stringify(d),history:JSON.stringify(history)}]};
  const finance=can("Team")||can("Finance"),lead=can("Team")||["Branch Manager","Warehouse Manager"].includes(me);
  const docs=[],notes=[],copy=v=>structuredClone(v);
  const requireDemo=(condition,message="Your demo role does not allow this action.")=>{if(!condition)throw Error(message)};
  const vehicle={id:"demo-van",kind:"Vehicle",detail:{name:"Van 01",driver:d.driver,info:"Demo fleet",code:""},status:"Active",actor:name,created};
  const operation=(kind,detail,status="Active")=>({kind,detail,status,created:Date.now(),id:crypto.randomUUID(),actor:email});
  account.contact="owner@example.invalid";
  account.accountRevision=0;
  account.profile={phone:"",address:"",billingEmail:account.contact};
  if(hasPage(me,16)||can("Dispatch"))account.ops.push(vehicle);
  if(hasPage(me,24))account.ops.push(operation("Support",{name:"Demo Customer",notes:"Please confirm the pickup time."},"Pending"));
  if(role==="Driver"){
    const trip=account.parcels[0];
    trip.status="Dispatched";trip.d.vehicle="Van 01";
    trip.history=JSON.stringify([...history,{t:created+1000,actor:name,label:"Dispatched"}]);
  }
  if(rich){
    const cities=["Dar es Salaam","Morogoro","Dodoma","Arusha","Tanga","Moshi","Mwanza","Iringa","Mbeya"];
    const names=["Kibo Freight","Bahari Cargo","Upendo Traders","Tanga Express","Kijani Foods","Moshi Supplies","Lake Transport","Iringa Fresh"];
    for(let i=0;i<8;i++){
      const vehicle="TRK-"+(105+i),driver="driver"+(i+1)+"@example.invalid";
      if(hasPage(me,16)){
        account.ops.push(operation("Vehicle",{name:vehicle,driver,info:["Scania P410","Isuzu FVR","Volvo FM","MAN TGS"][i%4],code:""}));
        account.ops.push(operation("Vehicle",{name:"T "+(715+i)+" BZG",info:["Dry van · 53 ft","Reefer · 40 ft","Flatbed · 48 ft","Container chassis · 40 ft"][i%4],code:"TRAILER"}));
      }
      if(hasPage(me,17))account.ops.push(operation("Route",{name:"RT-00"+(32+i),info:cities[i]+" → "+cities[i+1]}));
      if(hasPage(me,24))account.ops.push(operation("Support",{name:names[i],notes:["Confirm pickup","Update delivery address","Storage inquiry"][i%3]},["Open","Approved","Completed"][i%3]));
    }
    for(let i=0;i<(customer?12:me==="Driver"?7:84);i++){
      const j=i%8,t=created-(i*37%31)*86400000-i*120000;
      const spot=!customer&&me!=="Driver"&&i>=20?base[1+((i-20)*37%95)]:null;
      const status=spot?"In storage":["Dispatched","Delivered","Registered","Packed","Awaiting putaway"][i%5];
      const det={...d,from:cities[j],to:cities[j+1],vehicle:me==="Driver"?"Van 01":"TRK-"+(105+j),driver:me==="Driver"?email:"driver"+(j+1)+"@example.invalid",charge:150000+j*30000,paid:status==="Delivered",eta:status==="Delivered"?new Date(t+(i===6?-86400000:86400000)).toISOString().slice(0,10):(10+j)+":25 EAT"};
      const events=[{label:"Registered",actor:name,t},{label:status,actor:name,t:t+60000}];
      const v={...item,id:"SHP-"+(2452+i),customer:names[j],product:["Office supplies","Textiles","Machine parts","Coffee beans","Electronics"][i%5],weight:12+j,created:t,status,spot};
      if(customer)session.mine.push({...v,detail:det,history:events});
      else account.parcels.push({...v,d:det,history:JSON.stringify(events)});
    }
    account.used=account.parcels.length;
  }
  const actions={Rate:25,Count:21,Support:24,Pickup:13,Delivery:14,Storage:15,Branch:19,Layout:20,Vehicle:16,Route:17,Maintenance:26,Notice:22};
  const allowed=k=>hasPage(me,actions[k])&&(k==="Rate"?finance:k==="Count"?can("Store"):["Support","Pickup","Delivery","Storage"].includes(k)?lead||can("Dispatch")||me==="Customer Service":lead);
  return (firm,b)=>{
    if(!b&&!firm)return copy(session);
    requireDemo(firm===id);
    if(customer){
      requireDemo(b?.action==="Service"&&["Pickup","Delivery","Storage","Support"].includes(b.type)&&b.notes?.trim());
      const op=operation(b.type,JSON.stringify({name:b.name,notes:b.notes}),"Pending");
      session.requests.unshift(op);return {ok:true};
    }
    if(!b){
      const result=copy(account);
      for(const p of result.parcels){
        if(!finance){delete p.d.charge;delete p.d.paid}
        if(!lead)delete p.d.client;
        if(!hasPage(me,27))delete p.d.driver;
        p.detail=JSON.stringify(p.d);
      }
      return result;
    }
    const a=b.action,now=Date.now(),p=account.parcels.find(x=>x.id===b.id);
    const event=(row,label)=>{row.history=JSON.stringify([...JSON.parse(row.history),{actor:email,label,t:now}])};
    const validBin=spot=>/^(?:WH\d{3}-F\d{2}\/)?R0[1-8]-B(0[1-9]|1[012])$/.test(spot);
    const free=spot=>{
      requireDemo(validBin(spot),"Choose a valid bin.");
      requireDemo(!account.parcels.some(x=>x.spot===spot),"This bin is occupied.");
      const rule=account.ops.find(o=>o.kind==="Layout"&&((o.detail.code==="WH001-F01"?"":o.detail.code+"/")+o.detail.name===spot));
      requireDemo(!rule||rule.detail.info==="Available","This bin is blocked.");
    };
    if(["Receive","Store","Pick","Release","Dispatch"].includes(a)){
      requireDemo(can(a));
      if(b.spot){requireDemo(can("Store"));free(b.spot)}
      if(a==="Receive"){
        requireDemo(!p,"Package ID already exists.");
        requireDemo(/^[A-Z0-9_-]{1,40}$/.test(b.id)&&b.customer?.trim()&&b.product?.trim()&&+b.weight>0&&+b.weight<=100000,"Check the package ID, customer, contents and weight.");
        const row={id:b.id,firm:id,customer:b.customer.trim(),product:b.product.trim(),weight:+b.weight,spot:b.spot||null,created:now,
          status:b.spot?"In storage":b.register?"Registered":"Awaiting putaway",history:"[]",
          d:{qty:Math.max(1,+b.qty||1),from:b.from||"",to:b.to||"",client:(b.client||"").toLowerCase()}};
        event(row,b.spot?"Assigned to "+b.spot:b.register?"Registered":"Received");
        account.parcels.unshift(row);account.used++;
      }else{
        requireDemo(p&&p.history===b.history&&!["Delivered","Dispatched","Registered","Picked up"].includes(p.status),"Reopen the package or complete pickup first.");
        requireDemo((a==="Store")===!!b.spot&&(!["Pick","Release"].includes(a)||p.spot),"Invalid movement.");
        const old=p.spot;
        p.status=({Store:"In storage",Pick:"Ready for dispatch",Release:"Awaiting putaway",Dispatch:"Dispatched"})[a];
        p.spot=b.spot||null;event(p,b.spot?(old?"Moved from "+old+" to ":"Assigned to ")+b.spot:p.status);
      }
    }else if(a==="Stage"){
      const next={Registered:"Picked up","Picked up":"Awaiting putaway","Ready for dispatch":"Packed"};
      requireDemo(can("Store")&&p&&next[p.status]);p.status=next[p.status];event(p,p.status);
    }else if(a==="Position"||a==="BinCard"){
      const layout=a==="Position",list=layout?account.layouts:account.binCards,key=layout?"floor":"bin";
      requireDemo(layout?lead&&validLayout(b.positions):can("Store")&&validBin(b.bin));
      const old=list.find(x=>x[key]===b[key]);
      requireDemo((old?.revision||0)===b.revision,"Reopen the latest version.");
      if(old)list.splice(list.indexOf(old),1);
      list.push({...copy(b),revision:b.revision+1});
    }else if(a==="Record"){
      requireDemo(allowed(b.kind)&&b.name?.trim());
      if(b.kind==="Branch")requireDemo(/^WH\d{3}-F\d{2}$/.test(b.code)&&b.code!=="WH001-F01"&&!account.ops.some(x=>x.kind==="Branch"&&x.detail.code===b.code),"Enter a new floor code.");
      if(b.kind==="Layout"&&b.info!=="Available")requireDemo(!account.parcels.some(p=>p.spot===(b.code==="WH001-F01"?"":b.code+"/")+b.name),"Move the stored package first.");
      account.ops.unshift(operation(b.kind,{name:b.name,driver:b.driver||"",code:b.code||"",info:b.info||""}));
    }else if(a==="Resolve"){
      const o=account.ops.find(x=>x.id===b.id);requireDemo(o&&allowed(o.kind));o.status=b.status;
    }else if(a==="Allocate"){
      const v=account.ops.find(x=>x.id===b.vehicle&&x.kind==="Vehicle"&&x.detail.code!=="TRAILER"&&x.status==="Active");
      requireDemo(can("Dispatch")&&p&&v&&p.status!=="Delivered");
      Object.assign(p.d,{vehicle:v.detail.name,driver:v.detail.driver,from:b.from||p.d.from,to:b.to||p.d.to,eta:b.eta});event(p,"Assigned to "+v.detail.name);
    }else if(a==="Deliver"){
      requireDemo(p?.status==="Dispatched"&&(can("Dispatch")||me==="Driver"&&p.d.driver===email)&&b.proof?.trim());
      p.d.proof=b.proof;p.status="Delivered";delete p.d.gps;event(p,"Delivered");
    }else if(a==="Link"){
      requireDemo(lead&&hasPage(me,5)&&p);p.d.client=b.client;event(p,"Customer access updated");
    }else if(a==="Settle"||a==="Charge"){
      requireDemo(finance&&p&&!p.d.paid);
      if(a==="Charge"){requireDemo(+b.amount>0);p.d.charge=+b.amount}
      else{requireDemo(p.d.charge&&b.reference?.trim());p.d.paid=b.reference}
      event(p,a==="Charge"?"Invoice issued":"Payment recorded");
    }else if(a==="ScanHistory"||a==="ScanNote"){
      requireDemo(account.canScan&&p);
      if(a==="ScanHistory")return copy(notes.filter(n=>n.id===p.id));
      requireDemo(b.note?.trim()&&b.history===p.history);
      notes.unshift({id:p.id,note:b.note,actor:email,stamp:now});event(p,"Scan note recorded");
    }else if(["DocumentList","Document","SaveDocument"].includes(a)){
      requireDemo(account.canPaper);
      if(a==="DocumentList")return copy(docs);
      if(a==="Document"){const doc=docs.find(x=>x.number===b.number);requireDemo(doc);return copy(doc)}
      const paper=papers.find(x=>x.name===b.doc?.kind&&(x.cargo||finance)&&x.tier<=account.tier);
      requireDemo(paper&&designs.some(x=>x.name===b.doc.style&&x.tier<=account.tier));
      requireDemo(b.doc.client?.trim()&&b.doc.lines?.every(l=>l.text.trim()&&l.qty>0&&l.rate>=0),"Check customer and line items.");
      docs.unshift({...copy(b.doc),number:paper.code+"-DEMO-"+(docs.length+1),created:now});return copy(docs[0]);
    }else if(["Invite","Role","Remove"].includes(a)){
      const member=account.members.find(m=>m.email===b.email);
      requireDemo(can("Team")&&b.email&&b.email!==email&&b.email!==account.contact);
      if(a!=="Remove")requireDemo(previewRoles.slice(3).includes(b.role));
      requireDemo(me==="Owner"||![member?.role,b.role].some(r=>["Manager","Company Admin"].includes(r)));
      if(a==="Invite"){requireDemo(!member,"Already on the team.");account.members.push({email:b.email,role:b.role,status:"Invited"})}
      else{requireDemo(member);if(a==="Role")member.role=b.role;else account.members.splice(account.members.indexOf(member),1)}
    }else if(a==="EditAccount"||a==="Rename"){
      requireDemo(me==="Owner"&&b.name?.trim());account.name=session.accounts[0].name=b.name;
      if(a==="EditAccount")account.profile={phone:b.phone,address:b.address,billingEmail:b.billingEmail};
      account.accountRevision++;
    }else if(a==="Logo"){
      requireDemo(me==="Owner");if(!b.previewOnly)account.demoLogo=b.image?"data:image/png;base64,"+b.image:"";
    }else if(["Request","Subscribe","Cancel"].includes(a)){
      requireDemo(me==="Owner");
      if(a==="Request")account.quote={name:account.name,price:null};
      else if(a==="Cancel")account.renew=false;
      else{
        requireDemo(Object.hasOwn(plans,b.plan)&&b.plan!=="Enterprise");const plan=plans[b.plan];
        requireDemo(plan.seats>=account.members.length+1,"Remove staff before switching to this plan.");
        Object.assign(account,{effective:b.plan,tier:Object.keys(plans).indexOf(b.plan)+1,cap:plan.cap,limit:plan.seats,renew:true});
      }
      account.accountRevision++;
    }else if(a==="GPS"){
      requireDemo(p?.status==="Dispatched"&&(can("Dispatch")||me==="Driver"&&p.d.driver===email));
      p.d.gps={lat:b.lat,lng:b.lng,t:now};
    }else if(a==="ShipmentMap"){
      requireDemo(p&&hasPage(me,27));return p.d.from==="Dar es Salaam"&&p.d.to==="Arusha"?{a:[39.28,-6.81],b:[36.68,-3.37],route:{distance:640000,duration:36000,geometry:{type:"LineString",coordinates:[[39.28,-6.81],[38.92,-6.62],[38.35,-5.17],[37.72,-4.09],[37.34,-3.35],[36.68,-3.37]]}}}:{route:null};
    }else if(a==="DeleteAccount"){
      requireDemo(me==="Owner"&&b.confirmName===account.name&&b.acknowledged);
      window.location.replace("/dashboard?preview=all");
    }else throw Error("This action requires a live account.");
    if(me==="Owner")account.audit.unshift({stamp:now,actor:email,detail:a+" · "+(b.id||b.name||name)});
    return {ok:true};
  };
}
const guestStore=guestRole && guestRole!=="all"?sampleStore(guestRole,true):null;
async function request(firm: string = "", body: any = null, context: string = firm): Promise<any> {
  const token=await neonAccessToken();
  const headers={ ...(body?{"Content-Type":"application/json"}:{}), ...(["Service","Join"].includes(body?.action)?{}:roleHeaders(context)), ...(token?{Authorization:"Bearer "+token}:{}) };
  let r = await fetch(
    "/api/store" + (firm ? "?firm=" + encodeURIComponent(firm) : ""),
    body
      ? {
          method: "POST",
          headers,
          body: JSON.stringify({ ...body, firm }),
        }
      : { cache: "no-store", headers },
  ).catch(()=>{throw Error("Connection unavailable. Try again.")});
  const value = await r.json().catch(()=>{throw Error("Connection unavailable. Try again.")});
  if (!r.ok) throw Object.assign(new Error(value.error || "Please try again."),{status:r.status});
  return value;
}
async function signOut(){
  try{
    await (await getAuthClient()).signOut();
    clearNeonToken();
    await request("",{auth:"logout"}).catch(()=>undefined);
    window.location.replace("/login");
  }catch{alert("Unable to sign out. Please try again.")}
}
const websiteText={
  heading:["Homepage headline","See every package from receiving to delivery."],
  intro:["Homepage introduction","Manage warehouse storage, team handoffs, dispatch and delivery records in one workspace."],
  features:["Product headline","One workspace for every handoff."],
  pricing:["Pricing headline","Choose the right fit for your team."],
  support:["Help headline","How can we help?"],
  contact:["Support email",""],
  announcement:["Announcement (optional)",""]
};
const marks={darkLogo:"Logo on light backgrounds",lightLogo:"Logo on dark backgrounds",darkIcon:"Icon on light backgrounds",lightIcon:"Icon on dark backgrounds"};
const mark=(site,key)=>site[key]||"/"+key+".png";
const copy=(site,key)=>site[key]||websiteText[key][1];
function useWebsite(){
  const [site,setSite]=state<any>({});
  useEffect(()=>{
    let active=true;
    const apply=value=>{if(active){setSite(value);const icon=document.querySelector<HTMLLinkElement>("#siteIcon");if(icon)icon.href=mark(value,window.matchMedia("(prefers-color-scheme: dark)").matches?"lightIcon":"darkIcon")}};
    const change=e=>apply(e.detail);
    window.addEventListener("branding",change);
    fetch("/api/store?website=1").then(res=>res.ok?res.json():{}).then(apply).catch(()=>{});
    return ()=>{active=false;window.removeEventListener("branding",change)};
  },[]);
  return site;
}
function Brand({light=false}){
  const site=useWebsite();
  return <img className="siteMark" src={mark(site,light?"lightLogo":"darkLogo")} alt="Swahivo"/>;
}
function websiteDraft(saved){
  const draft={...saved};
  for(const key of Object.keys(websiteText))draft[key]=copy(saved,key);
  return draft;
}
function WebsiteEditor(){
  const [draft,edit]=state<any>(null),[notice,say]=state(""),[busy,wait]=state(false);
  async function readSite(){
    wait(true);say("");
    try{const res=await fetch("/api/store?website=1");if(!res.ok)throw Error();edit(websiteDraft(await res.json()))}
    catch{say("Unable to load site settings. Please retry.")}finally{wait(false)}
  }
  async function changeImage(file,key){
    if(!file)return;
    if(file.size>5242880||!/^image\/(png|jpeg|webp)$/.test(file.type))return say("Choose a PNG, WebP or JPEG under 5 MB.");
    wait(true);say("");
    try{
      const pic=await createImageBitmap(file),canvas=document.createElement("canvas");
      const scale=Math.min(1,800/pic.width,240/pic.height);
      canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale));
      canvas.getContext("2d").drawImage(pic,0,0,canvas.width,canvas.height);pic.close();
      const value=canvas.toDataURL("image/webp",.94);
      if(value.length>300000)throw Error();
      edit(old=>({...old,[key]:value}));
    }catch{say("Cannot process this image. Try a smaller logo.")}finally{wait(false)}
  }
  async function saveSite(e){
    e.preventDefault();wait(true);say("");
    try{
      const data=await request("main",{action:"PublishWebsite",site:draft});
      edit(websiteDraft(data));window.dispatchEvent(new CustomEvent("branding",{detail:data}));say("Website updated.");
    }catch(e){say(e.message)}finally{wait(false)}
  }
  return <div className="siteEdit">
    <h3>Website · swahivo.com</h3>
    <div className="actions"><button disabled={busy} onClick={()=>draft?edit(null):readSite()}>{draft?"Close editor":"Edit website"}</button><a href="/" target="_blank" rel="noopener">View site ↗</a></div>
    {draft&&<form onSubmit={saveSite}>
      <fieldset disabled={busy}>
        {Object.entries(websiteText).map(([key,[label,base]])=><label key={key}>{label}<input type={key==="contact"?"email":"text"} maxLength={key==="intro"?240:90} required={!!base} value={draft[key]??base} onChange={e=>edit({...draft,[key]:e.target.value})}/></label>)}
        <div className="logoGrid">{Object.entries(marks).map(([key,label])=><div key={key}>
          <div className={key.startsWith("light")?"night":""}><img src={mark(draft,key)} alt={label}/></div>
          <label>{label}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>changeImage(e.target.files?.[0],key)}/></label>
          <button type="button" onClick={()=>edit({...draft,[key]:""})}>Use original</button>
        </div>)}</div>
        <button className="primary">Save website changes</button>
      </fieldset>
    </form>}
    <p role="status">{notice}</p>
  </div>
}
function AccessForm({initial="login",selected=""}){
  const [mode,setMode]=state(initial),[email,setEmail]=state("");
  const [resetToken,setResetToken]=state("");
  const [message,notify]=state(""),[problem,warn]=state(""),[busy,wait]=state(false);
  const titles={login:"Welcome back",register:"Create your account",forgot:"Set or reset password",activate:"Activate account",reset:"Choose a new password"};
  const chooseMode=next=>{setMode(next);notify("");warn("")};
  useEffect(()=>{
    const token=new URLSearchParams(window.location.search).get("token")||"";
    if(token){setResetToken(token);chooseMode("reset");}
  },[]);
  const codeStep=mode==="activate";
  const passwordStep=mode==="register"||codeStep||mode==="reset";
  const registration=mode==="register";
  async function submit(e){
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
    if(passwordStep && data.password!==data.confirm)return warn("Passwords do not match.");
    wait(true);warn("");notify("");
    try{
      if(registration){
        try{await (await getAuthClient()).signUp.email({name:email.trim().split("@")[0]||"Customer",email:email.trim().toLowerCase(),password:data.password});}
        catch(signUpError){
          const message=String(signUpError?.message||"").toLowerCase();
          if(!message.includes("already")&&!message.includes("exists")&&!message.includes("duplicate"))throw signUpError;
          try{await (await getAuthClient()).signIn.email({email:email.trim().toLowerCase(),password:data.password});}
          catch{throw Error("This email already has an account. Sign in or reset its password.");}
        }
        await request("",{auth:"customer_register"});
        window.location.replace("/dashboard");
      }else if(mode==="forgot"){
        await (await getAuthClient()).requestPasswordReset({email,redirectTo:window.location.origin+"/forgot-password"});
        notify("If an account exists for that address, a password reset link is on its way.");
      }else if(mode==="reset"){
        if(!resetToken)throw Error("This reset link is missing or expired. Request a new one.");
        await (await getAuthClient()).resetPassword({token:resetToken,newPassword:data.password});
        clearNeonToken();setResetToken("");window.history.replaceState({},"","/login");
        chooseMode("login");notify("Password changed. Sign in with your new password.");
      }else if(mode==="activate"){
        try{await (await getAuthClient()).signUp.email({name:email.trim().split("@")[0]||"Warehouse user",email:email.trim().toLowerCase(),password:data.password});}
        catch(signUpError){
          try{await (await getAuthClient()).signIn.email({email:email.trim().toLowerCase(),password:data.password});}
          catch{throw signUpError;}
        }
        await request("",{auth:"activate",code:data.code});
        window.location.replace("/dashboard");
      }else{
        try{await (await getAuthClient()).signIn.email({email:email.trim().toLowerCase(),password:data.password});}
        catch(signInError){
          const legacy=await request("",{auth:"legacy_verify",email,password:data.password});
          if(!legacy.ok)throw signInError;
          try{await (await getAuthClient()).signUp.email({name:email.trim().split("@")[0]||"Warehouse user",email:email.trim().toLowerCase(),password:data.password});}
          catch{throw Error("This account has started moving to Neon Auth. Use Forgot password? to finish the migration.");}
        }
        clearNeonToken();
        try{await request("",{auth:"migrate",password:data.password});}
        catch(migrationError){if(migrationError.status!==404)throw migrationError;}
        const session=await request();
        if(session.email!==email.trim().toLowerCase())throw Error("Session unavailable. Please allow cookies and sign in again.");
        window.location.replace("/dashboard");
      }
    }catch(e:any){warn(e.message)}finally{wait(false)}
  }
  return <div className="signPage brandAuth">
    <div className="authScene"><a href="/"><Brand light/></a><div><h2>From the warehouse floor to the final mile.</h2></div></div>
    <section className="accessPanel">
      <div className="accessBrand"><a href="/"><Brand/></a></div>
      <h1>{titles[mode]}</h1>
      {mode==="login"&&<p>Sign in to your warehouse dashboard.</p>}
      {mode==="forgot"&&<p>Enter your account email and we’ll send a secure link so you can choose a new password.</p>}
      {registration&&<p>Create a customer account to see shipments linked to your email. From your dashboard, you can apply for a Company or Agent workspace. Staff can join with a company invitation.</p>}
      {message&&<p className="accessInfo" role="status">{message}</p>}
      <form key={mode} onSubmit={submit}>
        <label>Email address<input value={email} type="email" name="email" required maxLength={200} autoComplete="username" placeholder="name@company.com" onChange={e=>setEmail(e.target.value)}/></label>
        {codeStep&&<label>One-time code<input autoComplete="one-time-code" name="code" required placeholder="Enter your code"/></label>}
        {(mode==="login"||passwordStep)&&<label>{mode==="reset"||codeStep?"New password":"Password"}<input type="password" name="password" required minLength={mode==="login"?undefined:15} maxLength={256} autoComplete={mode==="login"?"current-password":"new-password"}/>{passwordStep&&<small>At least 15 characters</small>}</label>}
        {passwordStep&&<label>Confirm password<input type="password" name="confirm" required minLength={15} maxLength={256} autoComplete="new-password"/></label>}
        {problem&&<p role="alert">{problem}</p>}
        <button disabled={busy} className="primary">{busy?"Please wait…":({login:"Sign in",register:"Create customer account",forgot:"Email me a secure link",activate:"Activate and sign in",reset:"Save new password"})[mode]}<ArrowRight size={17}/></button>
      </form>
      {mode==="login"&&<AdminShortcut/>}
      {mode==="login" && <button type="button" className="guestLaunch" onClick={()=>window.location.assign("/dashboard?preview=all")}><LayoutDashboard size={18}/>Demo Accounts<ArrowRight size={17}/></button>}
      <div className="accessLinks">
        {mode==="login"?<button className="link" onClick={()=>window.location.assign("/signup")}>Create customer account</button>:<button className="link" onClick={()=>window.location.assign("/login")}>Back to sign in</button>}
      </div>
    </section>
  </div>
}
function AccessRequests(){
  const [items,setItems]=state<any[]>([]),[issued,setIssued]=state<any>(null),[problem,warn]=state(""),[busy,wait]=state(false);
  async function act(auth="queue",item=null){
    if(busy)return;
    wait(true);warn("");setIssued(null);
    try{
      if(auth!=="queue"){
        if(auth==="issue"&&!confirm(item.purpose==="provider"
          ? item.plan==="Free"
            ? "Have you approved the Free provider plan for "+item.email+"? The code will grant one year of provider access when activated."
            : "Have you verified one-year payment for the "+item.plan+" plan for "+item.email+"? The code will grant one year of provider access when activated."
          : "Have you independently verified the identity and email ownership of "+item.email+"? This code grants access to the linked account."))return;
        const result=await request("",{auth,nonce:item.nonce});
        if(result.code)setIssued({email:item.email,...result});
      }
      setItems((await request("",{auth:"queue"})).items);
    }catch(e){warn(e.message)}finally{wait(false)}
  }
  useEffect(()=>{act()},[]);
  return <section className="pad authQueue">
    <div className="bar"><h3>Sign-in requests</h3><button disabled={busy} onClick={()=>act()}>Refresh</button></div>
    {problem&&<p role="alert">{problem}</p>}
    {issued&&<div className="accessInfo"><p>{issued.purpose==="provider"
      ? `${issued.kind} · ${issued.plan} · send privately to ${issued.email}. Redeem by ${date(issued.expires)}; provider access lasts one year from activation.`
      : `Share privately with ${issued.email} only. Expires in 15 minutes.`}</p><code>{issued.code}</code><button onClick={()=>setIssued(null)}>Hide code</button></div>}
    {!items.length&&!busy&&<p>No pending requests.</p>}
    {items.map(i=><div className="staff" key={i.nonce}>
      <div><b>{i.email}</b><small>{i.purpose==="provider"?i.kind+" provider · "+i.plan+" plan"+(i.plan==="Free"?" · 3 shipments / month":plans[i.plan]?.price?" · "+money(plans[i.plan].price*12)+" / year":" · custom annual quote")+" · "+i.name:i.kind+" activation · "+i.name} · {fmt(i.created)}</small></div>
      <button disabled={busy} onClick={()=>act("issue",i)}>{i.expires>Date.now()?"Replace code":"Issue code"}</button>
      <button disabled={busy} onClick={()=>act("dismiss",i)}>Dismiss</button>
    </div>)}
  </section>
}

function WarehouseLoader() {
  const site=useWebsite();
  return (
    <div className="warehouseSplash" role="status" aria-live="polite">
      <div className="warehouseIntro">
        <picture className="warehouseLogo">
          <source media="(prefers-color-scheme: dark)" srcSet={mark(site,"lightLogo")} />
          <img src={mark(site,"darkLogo")} alt="Swahivo" />
        </picture>
        <div className="warehouseProgress" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100}>
          <div className="warehouseProgressFill" />
        </div>
        <span className="warehouseLoadingStatus">Loading…</span>
      </div>
    </div>
  );
}

function AdminShortcut(){
 const [available,setAvailable]=state(false);
 useEffect(()=>{
  if(guestRole)return;
  let active=true;
  request("",{auth:"adminAccess"}).then(r=>{if(active)setAvailable(r.allowed===true)}).catch(()=>{});
  return ()=>{active=false};
 },[]);
 return available?<button className="guestLaunch" type="button" onClick={()=>window.location.assign("/dashboard")}><LayoutDashboard/>Open Super Admin dashboard</button>:null;
}
function Welcome32({session={},role,account={},data=[]}:any){
 const [hour,setHour]=state(()=>new Date().getHours());
 useEffect(()=>{const timer=setInterval(()=>setHour(new Date().getHours()),60000);return ()=>clearInterval(timer)},[]);
 const demo=["Chris","Amina","Neema","James","Grace","Isaac","Anna","Ali","Zawadi","David","Rehema","Juma","Mary","Baraka","Eva"];
 const raw=session.preview?demo[["Super Admin",...previewRoles].indexOf(role)]:
 (session.firstName||session.displayName||session.name||session.email||"").trim().split(/[ @._+\-]/)[0];
 const name=raw&&/^\p{L}{2,20}$/u.test(raw)&&!/^(admin|support|info|office|sales|contact|owner|demo|test)$/i.test(raw)?raw[0].toUpperCase()+raw.slice(1):"";
 const count=(n:number,one:string,many=one+"s")=>n+" "+(n===1?one:many);
 const status=(v:string)=>data.filter((a:any)=>a.status===v).length;
 const summary=role==="Super Admin"?count((account.directory||[]).length,"business","businesses")+" · "+(account.queue||[]).filter((a:any)=>!a.paid).length+" awaiting payment":
 role==="Company Admin"?count((account.members||[]).length,"team member"):
 role==="Customer Service"?count((account.ops||[]).filter((a:any)=>["Support","Delivery","Storage","Pickup"].includes(a.kind)).length,"service request"):
 role==="Accountant"?count(data.filter((a:any)=>a.d?.charge).length,"invoice"):
 /Warehouse|Operator|Viewer/.test(role)?status("In storage")+" in storage · "+status("Awaiting putaway")+" awaiting putaway":
 count(data.length,role==="Driver"?"assigned shipment":"shipment")+" · "+status("Dispatched")+" in transit";
 return <div className="headingTitle25" style={{minWidth:0,overflowWrap:"anywhere"}} data-dashboard={role+" Dashboard"}><h1 style={{overflowWrap:"anywhere"}}>Good {hour<12?"morning":hour<18?"afternoon":"evening"}{name?", "+name:""}</h1><small style={{display:"block",whiteSpace:"normal",lineHeight:1.35}}>{summary}</small></div>
}
function AdminPreview(){
 const [directory,save]=state(()=>["Kibo Freight","Bahari Cargo","Amani Express","Mji Logistics","Coast Transit","Kijani Freight","Lake Transport","Moshi Supplies"].map((name,i)=>({
 id:"sample-"+i,name,kind:i%3?"Company":"Agent",seats:i+2,plan:["Agent","Starter","Business","Professional"][i%4],state:i===3?"Suspended":"Active",created:Date.now()-i*86400000,until_ms:Date.now()+2592000000
 })));
 const [days,period]=state(7),[selected,select]=state(""),[menu,toggle]=state(false);
 const target=directory.find(a=>a.id===selected);
 const [queue,update]=state(()=>directory.map((a,i)=>({id:a.id,name:a.name,amount:plans[a.plan].price,paid:i%3!==0,created:a.created})));
 const jump=id=>{toggle(false);document.getElementById(id)?.scrollIntoView({block:"start"})};
 const exit=()=>window.location.replace("/dashboard?preview=all");
 const entries=directory.map(a=>({key:a.id,status:a.state,fields:[a.name,a.kind,a.plan,a.seats,a.state],action:<button onClick={()=>select(a.id)}>Manage</button>}));
 const bills=queue.map(a=>({key:a.id,status:a.paid?"Paid":"Due",fields:[a.name,compactNum(a.amount),a.paid?"Paid":"Due"],action:a.paid?<CheckCircle/>:<button onClick={()=>update(items=>items.map(b=>a.id===b.id?{...b,paid:true}:b))}>Confirm demo payment</button>}));
 return <><aside className={"nav25 "+(menu?"open":"")}><div className="brand"><Brand/></div>
 <button className="active" onClick={()=>jump("overview27")}><LayoutDashboard/>Dashboard</button><h6>Platform demo</h6>
 <button onClick={()=>jump("directory25")}><Building2/>Businesses</button><button onClick={()=>jump("billing27")}><CreditCard/>Subscriptions</button>
 <button onClick={exit}><ArrowRight/>Exit demo</button></aside>
 {menu&&<div className="shade" onClick={()=>toggle(false)}/>}
 <main className="ui25" id="overview27"><header>
 <button className="mobile" aria-label="Open navigation" onClick={()=>toggle(true)}><Menu/></button>
 <Welcome32 session={{preview:true}} role="Super Admin" account={{directory,queue}}/>
 <button className="profile" onClick={exit}><span className="avatar">SA</span><span>Exit demo</span></button>
 </header><article>
 <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:14}}><strong>Demo only</strong><span>Sample records reset on exit.</span><select aria-label="Reporting period" value={days} onChange={e=>period(+e.target.value)}><option value={7}>7 days</option><option value={30}>30 days</option></select><button onClick={exit}>Exit demo</button></div>
 <Summary25 role="Super Admin" data={[]} account={{directory,queue}} firm="" preview days={days} go={i=>jump(i===11?"billing27":"directory25")} adminView={a=>select(a.id)} view={a=>select(a.id)}/>
 <h2 id="directory25">Companies & individual agents</h2>
 <Register25 title="Businesses" headers={["Business","Type","Plan","Users","Status"]} entries={entries}/>
 <h2 id="billing27">Subscription invoices</h2>
 <Register25 title="Invoices" headers={["Business","Amount (TZS)","Status"]} entries={bills}/>
 {target&&<div className="overlay"><section className="pad" role="dialog" aria-label="Manage demo business">
 <form onSubmit={e=>{e.preventDefault();const values=new FormData(e.currentTarget);save(list=>list.map(a=>a.id===target.id?{...a,plan:String(values.get("plan")),state:String(values.get("status"))}:a));select("")}}>
 <h3>{target.name}</h3><label>Plan<select name="plan" defaultValue={target.plan}>{["Agent","Starter","Business","Professional"].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Status<select name="status" defaultValue={target.state}><option>Active</option><option>Suspended</option></select></label>
 <button className="primary">Save demo changes</button><button type="button" onClick={()=>select("")}>Cancel</button></form></section></div>}
 </article></main></>
}

function DemoAccounts({guest=false}){
  function launch(role){
    window.location.assign("/dashboard?preview="+encodeURIComponent(role)+(guest?"":"&returnAdmin=1"));
  }
  return <section className="pad rolePicker" style={{maxWidth:680,margin:"4vh auto"}}>
    <h1>Demo accounts</h1>{guest?<><p>Try shipments, bin assignments and role permissions with fictional data. Exiting or refreshing resets your demo.</p><button onClick={()=>window.location.assign("/login")}>Back to sign in</button></>:<>
    <p>Explore each dashboard with sample data. Exiting or refreshing resets the demo. Use fictional information only.</p>
    <button onClick={()=>window.location.assign("/dashboard")}>Return to Super Admin</button></>}
    <div className="roleGrid"><button onClick={()=>launch("Super Admin")}><b>Super Admin</b><small>Isolated platform demo</small></button>{previewRoles.map(role=>
      <button key={role} onClick={()=>launch(role)}><b>{role}</b><small>{role==="Customer"?"Track DEMO-1001":role==="Agent"?"Demo agency":role==="Company"?"Demo company owner":"Demo company staff"}</small></button>)}</div>
  </section>
}
function DemoReturn({session}){
  if(session.preview)return <button onClick={()=>window.location.replace(new URLSearchParams(window.location.search).has("returnAdmin")?"/dashboard?demo=1":"/dashboard?preview=all")}><LayoutDashboard/>Exit demo · {session.demo}</button>;
  return session.demo?<button onClick={async()=>{try{await request("",{auth:"gateway"});location.replace("/dashboard?demo=1")}catch(e){alert(e.message)}}}>Exit demo · {session.demo}</button>:null;
}
export function WarehouseApp() {
  const [needsLogin,showLogin]=state(false);
  const [customer, view] = state(false);
  const [returning,setReturning]=state(false);
  const [session, save] = state<any>(null),
    [firm, switchTo] = state(""),
    [message, warn] = state("");
  const [roleVersion,changeRole]=state(0);
  function switchRole(role) {
    if(role && session.admin)roleSelections.set(firm,role);
    else roleSelections.delete(firm);
    setReturning(false);changeRole(n=>n+1);
  }
  const current=useRef({email:"",firm:""});
  const sequence=useRef(0);
  async function load(next = "") {
    const ticket=++sequence.current;
    try {
      const v = await request();
      if(ticket!==sequence.current)return;
      const fresh=current.current.email!==v.email;
      showLogin(false);
      const destination=landing(v,fresh?"":next||current.current.firm);
      if(fresh || destination.firm!==current.current.firm){
        roleSelections.clear();
        setReturning(false);
        view(destination.role==="Customer");
      }
      current.current={email:v.email,firm:destination.firm};
      save(v);
      warn("");
      switchTo(destination.firm);
    } catch (e) {
      if(ticket!==sequence.current)return;
      roleSelections.clear();
      current.current={email:"",firm:""};
      save(null);switchTo("");view(false);showLogin(e.status===401);warn(e.message);
    }
  }
  useEffect(() => {
    const query=new URLSearchParams(window.location.search);
    if(query.has("login"))showLogin(true);
    else if(query.has("gateway"))request("",{auth:"gateway"}).then(()=>window.location.replace("/dashboard")).catch(()=>showLogin(true));
    else load();
    function restore(e){if(e.persisted)window.location.reload()}
    window.addEventListener("pageshow",restore);
    return ()=>window.removeEventListener("pageshow",restore);
  }, []);
  if(session?.preview && guestRole==="all")return previewParam==="Super Admin"?<AdminPreview/>:<DemoAccounts guest/>;
  if(needsLogin)return <AccessForm/>;
  if(!session && !message)return <WarehouseLoader/>;
  if (customer && session)
    return <Portal session={session} enter={async id=>{roleSelections.clear();await load(id);setReturning(false);view(false)}} load={load} back={(picker=false) => {setReturning(picker===true);view(false)}} />;
  if (firm)
    return (
      <Workspace
        showPicker={returning} key={JSON.stringify([session.email,firm,session.accounts.find(a=>a.id===firm)?.role,roleVersion])}
        {...{ session, firm, load, switchRole }}
        portal={() => {
          load();
          view(true);
        }}
      />
    );
  return (
    <section className="welcome pad">
      <h1><Brand/></h1>
      {session && (
        <button className="primary" onClick={() => view(true)}>
          Customer dashboard
        </button>
      )}
      {session ? (
        <><Accounts {...{ session, firm, load }} /><button onClick={signOut}>Sign out</button></>
      ) : (
        message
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
      {session.admin&&<form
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
      </form>}
      <p>{error}</p>
      <button onClick={() => load()}>Refresh invitations</button>
    </>
  );
}
const accents=["#f4742a","#386be6","#159a61","#f4742a"];
const compactNum=(n)=>typeof n==="number"?n.toLocaleString("en",{notation:n>=1e6?"compact":"standard",maximumFractionDigits:1}):n;
function Status25({value}){
 const tone=/paid|delivered|active|available|complete|approved|resolved/i.test(value)&&!/unpaid/i.test(value)?"ok":/pending|await|packed|open|due|invited/i.test(value)?"wait":/closed|reject|late|suspended/i.test(value)?"stop":"go";
 return <span className={"chip25 "+tone}>{value}</span>
}
function Plot25({values,color,large=false}){
 const max=Math.max(1,...values),w=360,h=large?124:54;
 const points=values.map((v,i)=>[4+i*(w-8)/(values.length-1),h-6-v*(h-13)/max]);
 const key=useId25().replace(/[^a-z0-9]/gi,"");
 return <svg className={large?"line25":"spark25"} viewBox={"0 0 "+w+" "+h} preserveAspectRatio="none" role="img" aria-label={values.join(", ")}>
 <defs><linearGradient id={key} x2="0%" y2="100%"><stop stopColor={color} stopOpacity=".23"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
 {large&&[0,1,2,3].map(i=><path key={i} d={"M0 "+(i*36+8)+"h360"} stroke="#eee"/>)}
 <polygon points={"4,"+h+" "+points.join(" ")+" 356,"+h} fill={"url(#"+key+")"}/>
 <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={large?2.4:2} strokeLinejoin="round"/>
 {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={large?3.5:1.9} stroke={color} strokeWidth="1.6" fill={large?"white":color}><title>{values[i]}</title></circle>)}
 </svg>
}
function series25(records,days=7){
 const dates=records.map(x=>Math.floor((Number(x.created)+10800000)/86400000)),today=Math.floor((Date.now()+10800000)/86400000);
 return Array.from({length:7},(_,i)=>dates.filter(t=>t>today-days+Math.floor(days*i/7)&&t<=today-days+Math.floor(days*(i+1)/7)).length)
}
function revenueSeries25(records,days=7){
 const today=Math.floor((Date.now()+10800000)/86400000);
 return Array.from({length:7},(_,i)=>records.reduce((sum,row)=>{
  const day=Math.floor((Number(row.created)+10800000)/86400000),from=today-days+Math.floor(days*i/7),to=today-days+Math.floor(days*(i+1)/7);
  return sum+(row.paid&&day>from&&day<=to?Number(row.amount)||0:0)
 },0))
}
function Cards25({items,days=7,admin=false}){
 const cardAccents=admin?["var(--admin-accent)","var(--admin-ink)","var(--admin-ink)","var(--admin-accent)"]:accents;
 return <div className="cards25">{items.map(([label,value,Icon,rows=[],action],i)=>{
 const values=series25(rows,days);
  const inside=<><span>{label}<Icon/></span><strong>{compactNum(value)}</strong><small>{rows.length?<><ArrowUpRight/>{values.reduce((a,b)=>a+b,0)} <em>in the last {days} days</em></>:<em>Current total</em>}</small><Plot25 color={cardAccents[i]} values={values}/></>;
 return action?<button key={label} onClick={action}>{inside}</button>:<div key={label}>{inside}</div>
 })}</div>
}
function percentages25(rows,get){
 const totals=new globalThis.Map();
 for(const a of rows){const label=get(a)||"Unassigned";totals.set(label,(totals.get(label)||0)+1)}
 return [...totals].sort((a,b)=>b[1]-a[1])
}
function Summary25({role,data,account={},firm,go,view,preview,area="WH001-F01",adminView,locations=base,days=7}:any){
 const [limit,setLimit]=state(7);
 const admin=role==="Super Admin",team=role==="Company Admin",money=role==="Accountant",support=role==="Customer Service",driver=role==="Driver",customer=role==="Customer";
 const wh=["Warehouse Manager","Warehouse Operator","Viewer"].includes(role);
 const operations=account.ops||[],invoice=data.filter(a=>a.d?.charge),requests=operations.filter(o=>["Support","Delivery","Storage","Pickup"].includes(o.kind));
 const rows=admin?account.directory||[]:team?account.members||[]:support?requests:money?invoice:data;
 const travel=["Company","Agent","Manager","Dispatcher","Driver","Customer"].includes(role);
 const stored=data.filter(p=>locations.includes(p.spot)),pending=data.filter(p=>p.status==="Awaiting putaway"),delivered=data.filter(p=>p.status==="Delivered"),moving=data.filter(p=>p.status==="Dispatched");
 const trip=moving[0]||data.find(p=>(p.d||p.detail)?.from),dest=trip?.d||trip?.detail||{};
 const arrival=(a)=>{
 let history=a.history;
 if(typeof history==="string"){try{history=JSON.parse(history)}catch{return}}
 if(!Array.isArray(history))return;
 return history.findLast(e=>/delivered/i.test(e.label))?.t
 };
 const timed=delivered.filter(a=>/^\d{4}-\d{2}-\d{2}$/.test((a.d||a.detail)?.eta)&&arrival(a));
 const onTime=timed.filter(a=>Number(arrival(a))<=Date.parse((a.d||a.detail).eta+"T23:59:59.999+03:00"));
 const m=(k,a,I,i=undefined)=>[k,a.length,I,a,i===undefined?undefined:()=>go(i)];
 const vehicles=operations.filter(o=>o.kind==="Vehicle"&&o.status==="Active"&&o.detail.code!=="TRAILER");
 const capacity=[["Storage bins",locations.length,Boxes,[],()=>go(1)],m("Occupied bins",stored,Warehouse,1),["Empty bins",locations.length-stored.length,Grid2X2,[],()=>go(1)],m("Awaiting putaway",pending,PackageOpen,3)];
 const amount=a=>a.reduce((n,p)=>n+Number(p.d?.charge||0),0),paid=invoice.filter(a=>a.d.paid),unpaid=invoice.filter(a=>!a.d.paid);
 const cards=admin?[m("Businesses",rows,Building2),m("Active subscriptions",rows.filter(a=>a.state==="Active"&&a.until_ms>Date.now()),CreditCard),["Users & seats",rows.reduce((n,a)=>n+a.seats,0),Users],["Revenue · TZS",(account.queue||[]).reduce((n,a)=>n+(a.paid?a.amount:0),0),ReceiptText,(account.queue||[]).filter(a=>a.paid),()=>go(11)]]:
 team?[m("Team members",rows,Users,9),m("Active staff",rows.filter(a=>a.status==="Active"),CheckCircle,9),["Branches",1+operations.filter(x=>x.kind==="Branch").length,Building2,[],()=>go(19)],m("Invitations",rows.filter(a=>a.status==="Invited"),Mail25,9)]:
 money?[["Invoiced · TZS",amount(invoice),ReceiptText,invoice,()=>go(18)],["Received · TZS",amount(paid),CreditCard,paid,()=>go(18)],["Outstanding · TZS",amount(unpaid),Clock3,unpaid,()=>go(18)],m("Unpaid invoices",unpaid,File25,18)]:
 support?[m("Total requests",rows,Headphones25,24),...["Open","Approved","Completed"].map((s,i)=>m(s,rows.filter(o=>o.status===s),[Clock3,CheckCircle,Package][i],24))]:
 role==="Warehouse Manager"?capacity:role==="Warehouse Operator"||role==="Operator"?[m("Packages received",data,Package,2),m("Awaiting putaway",pending,Clock3,3),m("Ready for dispatch",data.filter(a=>a.status==="Ready for dispatch"),Boxes,4),m("In storage",stored,Warehouse,1)]:
 role==="Branch Manager"||role==="Viewer"?[m("Total packages",data,Package,2),m("In storage",stored,Warehouse,1),m("In transit",moving,Truck,2),m("Delivered",delivered,CheckCircle,2)]:
 [m(customer?"My shipments":driver?"Assigned trips":role==="Dispatcher"?"Dispatch queue":"Total shipments",data,Package,2),m("In transit",moving,Truck,customer?2:27),m("Delivered",delivered,CheckCircle,2),role==="Manager"||role==="Dispatcher"?m("Active vehicles",vehicles,Truck,16):role==="Company"?["On-time delivery",timed.length?(100*onTime.length/timed.length).toFixed(1)+"%":"—",Clock3,onTime,()=>go(2)]:m("Pending",data.filter(a=>!["Dispatched","Delivered"].includes(a.status)),Clock3,2)];
 const status=a=>admin?a.state:money?a.d.paid?"Paid":"Due":a.status==="Dispatched"?"In transit":a.status;
 const distribution=wh?[["Occupied",stored.length],["Empty",locations.length-stored.length]]:percentages25(rows,admin?a=>a.plan:status);
 const total=wh?locations.length:rows.length;
 const key=a=>admin?a.kind:team?a.role:support?a.kind:money?a.customer:travel?[(a.d||a.detail)?.from,(a.d||a.detail)?.to].filter(Boolean).join(" → "):a.spot?.split("/").pop().split("-")[0]||"Outside racks";
 const bars=percentages25(rows,key).slice(0,4);
 const colors=admin?["var(--admin-accent)","var(--admin-ink)","var(--admin-soft)","#376ce4","#159a61"]:["#f4742a","#303844","#edb34d","#376ce4","#159a61"];
 const regionName=a=>{const profile=a?.profile||{},address=String(profile.address||"").split(",").map(v=>v.trim()).filter(Boolean),tail=address[address.length-1]||"",fallback=/^(tanzania|united republic of tanzania)$/i.test(tail)?address[address.length-2]:tail;return String(profile.region||profile.city||fallback||"").trim()};
 const firmsById=new globalThis.Map(rows.map(a=>[a.id,a])),regionTotals=new globalThis.Map();
 if(admin)for(const bill of account.queue||[]){if(!bill.paid)continue;const firmRow=firmsById.get(bill.firm),name=firmRow&&regionName(firmRow);if(!name)continue;const id=name.toLocaleLowerCase();const prior=regionTotals.get(id);regionTotals.set(id,{name:prior?.name||name,amount:(prior?.amount||0)+(Number(bill.amount)||0)})}
 const regionRevenue=[...regionTotals.values()].sort((a,b)=>b.amount-a.amount).slice(0,4),regionTotal=regionRevenue.reduce((sum,a)=>sum+a.amount,0);
 let pos=0;
 const segments=distribution.slice(0,4);if(distribution.length>4)segments.push(["Other",distribution.slice(4).reduce((n,a)=>n+a[1],0)]);
 const gradient=segments.filter(a=>a[1]).map((a,i)=>{const start=pos;pos+=a[1]*100/total;return colors[i]+" "+start+"% "+Math.max(start,pos-.55)+"%,white "+Math.max(start,pos-.55)+"% "+pos+"%"}).join(",");
 const recent=customer?"My shipments":role==="Agent"?"Latest shipments":role==="Manager"?"Shipment activity":role==="Operator"?"Receiving queue":role==="Warehouse Operator"?"Package queue":role==="Viewer"?"Package status":admin?"New businesses":team?"Team members":money?"Recent invoices":support?"Latest requests":wh?"Recent packages":driver?"My trips":role==="Dispatcher"?"Dispatch queue":"Recent shipments";
 const more=()=>admin?document.getElementById("directory25")?.scrollIntoView({behavior:"smooth"}):go(team?9:money?18:support?24:2);
 const trendRows=admin?(account.queue||[]).filter(b=>b.paid):team?data:rows;
 const chart=admin?revenueSeries25(trendRows,days):series25(trendRows,days);
 const deliveryTrend=["Company","Manager","Customer"].includes(role);
 const activityRows=admin?rows:deliveryTrend?delivered.map(a=>({created:arrival(a)})).filter(a=>a.created):team?data:rows;
 return <div className="summary25">
 <Cards25 items={cards} days={days} admin={admin}/>
 <div className="mid25">
 <section><div className="heading25"><h3>{travel?<><i/>{driver?"Current trip":customer?"Track "+(trip?.id||"shipment"):role==="Agent"?"Active deliveries":role==="Manager"?"Fleet overview":role==="Dispatcher"?"Dispatch tracking":"Live fleet tracking"}</>:role==="Viewer"?"Inventory overview":role==="Warehouse Operator"?"Picking progress":role==="Branch Manager"?"Branch activity":role==="Operator"?"Receiving activity":wh?"Warehouse occupancy":admin?"Subscription revenue":money?"Invoice activity":support?"Request volume":team?"Shipment activity":"Processing activity"}</h3>
 <button onClick={()=>travel?customer?view(trip):go(27):wh?go(1):admin?go(11):go(support?24:money?18:2)} disabled={customer&&!trip}>{travel&&!customer?"Full map":wh?"View bins":"View details"} <ArrowRight/></button></div>
 {travel?preview?<button className="sampleMap25" onClick={()=>customer?view(trip):go(27)} disabled={!trip}>
 <svg viewBox="0 0 800 316" preserveAspectRatio="none"><path stroke="#f4742a" d="M110 68L142 88 167 97 208 127 240 145 302 174 352 182 408 194 448 197 475 177 510 161 565 156"/><path stroke="#303844" d="M148 286L204 263 252 256 330 233 363 232 395 215 409 194"/><path stroke="#149b60" d="M313 78L353 112 392 127 446 132 475 177"/></svg>
 {[[14,22,1],[44,58,0],[71,49,4],[31,81,1],[55,41,4]].map(([x,y,c])=><i key={x} style={{left:x+"%",top:y+"%",background:colors[c]}}><Truck/></i>)}
 <span><b>{dest.vehicle||trip?.id||"Demo fleet"}</b><small>{dest.from||"Origin"} → {dest.to||"Destination"}</small><small>Simulated route</small></span></button>:trip&&firm?<Geo firm={firm} id={trip.id} from={dest.from} to={dest.to} gps={dest.gps}/>:<div className="empty"><Truck/>{trip?trip.id+" · "+[dest.from,dest.to].filter(Boolean).join(" → "):"No active trips"}</div>
 :wh?<div className="facility25"><button onClick={()=>go(1)} aria-label="Open floor plan">{Array.from({length:8},(_,i)=><span key={i}><b>R0{i+1}</b>{locations.slice(i*12,i*12+12).map(c=><i key={c} style={{background:stored.some(p=>p.spot===c)?"#f5c24f":"#70c694"}}/>)}</span>)}</button><div><h3>{area}</h3><p>{stored.length} occupied</p><p>{locations.length-stored.length} empty</p><p>{pending.length} awaiting putaway</p><button className="primary" onClick={()=>go(1)}>Warehouse map</button></div></div>
  :<div className="hist25">{chart.map((n,i)=><div key={i}><b>{admin?compactNum(n):n}</b><span style={{height:Math.max(1,n/Math.max(...chart,1)*80)+"%"}}/><small>{new Date(Date.now()-(6-i)*days/7*86400000).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</small></div>)}</div>}
 </section>
 <section><div className="heading25"><h3>{recent}</h3><button className="link" onClick={more}>View all →</button></div>
 {rows.slice(0,5).map((a,i)=><button className="event25" key={a.id||a.email} onClick={()=>admin?adminView(a):team||support?more():view(a)}><i style={{color:colors[i%3]}}>{team?<Users/>:admin?<Building2/>:money?<ReceiptText/>:travel?<Truck/>:<Package/>}</i><span><b>{admin?a.name:team?a.email:a.id}</b><small>{admin?a.plan:team?a.role:support?a.kind:travel?key(a)||a.customer:a.product}</small></span><Status25 value={status(a)}/></button>)}
 {!rows.length&&<p className="empty">No records yet</p>}</section></div>
 <div className="low25">
 <section><div className="heading25"><h3>{admin?"Subscription plans":money?"Payment status":wh?"Storage capacity":support?"Request status":team?"Staff status":"Shipment status"}</h3></div>
 <div className="ringrow25"><div className="ring25" style={{background:gradient?"conic-gradient("+gradient+")":"#eee"}}><strong>{compactNum(total)}</strong></div><div>{segments.map(([name,n],i)=><p key={name}><i style={{background:colors[i]}}/>{name}<b>{+(100*n/(total||1)).toFixed(1)}%</b></p>)}</div></div></section>
 <section><div className="heading25"><h3>{deliveryTrend?(customer?"Delivery history":limit===7?"Deliveries this week":"Deliveries"):role==="Agent"?"Shipment volume":role==="Viewer"?"Weekly receipts":admin?"New subscriptions":support?"New requests":money?"Invoices issued":"Shipments received"}</h3><select aria-label="Chart period" value={limit} onChange={e=>setLimit(+e.target.value)}><option value="7">7 days</option><option value="28">28 days</option></select></div>
  <Plot25 large color={admin?"var(--admin-accent)":"#f4742a"} values={series25(activityRows,limit)}/><div className="dates25">{Array.from({length:7},(_,i)=><small key={i}>{new Date(Date.now()-(6-i)*limit/7*86400000).toLocaleDateString("en-GB",limit===7?{weekday:"short"}:{day:"numeric",month:"short"})}</small>)}</div></section>
  <section><div className="heading25"><h3>{admin?"Revenue by region":team?"Team by role":money?"Invoices by customer":support?"Request types":travel?"Top routes":"Stock by rack"}</h3><button className="link" onClick={more}>Details →</button></div>
  {admin?regionRevenue.map(({name,amount},i)=><div key={name} className="progress25" title={name+": "+amount.toLocaleString("en-TZ")}><span>{name} · {compactNum(amount)} TZS</span><b>{Math.round(100*amount/(regionTotal||1))}%</b><div><i style={{background:colors[i],width:100*amount/(regionTotal||1)+"%"}}/></div></div>):bars.map(([s,n],i)=><div key={s} className="progress25"><span>{s}</span><b>{Math.round(100*n/rows.length)}%</b><div><i style={{background:colors[i],width:100*n/rows.length+"%"}}/></div></div>)}{admin&&!regionRevenue.length&&<p className="empty">Add a region or city to business profiles to show paid revenue here.</p>}{!admin&&!bars.length&&<p>No records yet</p>}</section>
 </div></div>
}
function Register25({title,headers,entries,tools=null}){
 const [term,search]=state(""),[filter,setFilter]=state(""),[offset,setOffset]=state(0),[sort,order]=state(-1),[reverse,flip]=state(false);
 const selected=entries.filter(r=>(!filter||filter===r.status)&&r.fields.join(" ").toLowerCase().includes(term.toLowerCase()));
 if(sort>=0)selected.sort((a,b)=>String(a.fields[sort]).localeCompare(String(b.fields[sort]),"en",{numeric:true})*(reverse?-1:1));
 const start=Math.min(offset,Math.max(0,Math.floor((selected.length-1)/8)*8));
 return <section className="register25"><div className="filter25"><div><button aria-pressed={!filter} onClick={()=>{setFilter("");setOffset(0)}}>All records</button>{[...new Set<string>(entries.map(e=>e.status).filter(Boolean))].map(s=><button key={s} aria-pressed={filter===s} onClick={()=>{setFilter(s);setOffset(0)}}>{s}</button>)}</div>
 <label><Search/><input type="search" placeholder={"Search "+title.toLowerCase()+"…"} aria-label={"Search "+title} value={term} onChange={e=>{search(e.target.value);setOffset(0)}}/></label>{tools}</div>
 <div className="scroll"><table><thead><tr>{headers.map((name,i)=><th key={name}><button onClick={()=>{flip(sort===i&&!reverse);order(i)}}>{name}{sort===i?(reverse?" ↓":" ↑"):""}</button></th>)}<th>Actions</th></tr></thead>
 <tbody>{selected.slice(start,start+8).map((r,j)=><tr key={r.key||j}>{r.fields.map((x,i)=><td key={i} data-label={headers[i]}>{x&&x===r.status?<Status25 value={x}/>:i===0?<b>{x}</b>:x||"—"}</td>)}<td>{r.action||"—"}</td></tr>)}</tbody></table></div>
 {!selected.length&&<p className="empty">No matching records</p>}
 <div className="pager25"><small>{selected.length?start+1:0}–{Math.min(selected.length,start+8)} of {selected.length} records</small><button disabled={!start} onClick={()=>setOffset(start-8)}>Previous</button><button disabled={start+8>=selected.length} onClick={()=>setOffset(start+8)}>Next</button></div></section>
}
function Operations25({page,mode,manager,account,data,vehicles,ops,open,manage,tools,visible,go}){
 const [adding,show]=state(false);
 const isFleet=page===16,driver=mode==="Drivers",trailer=mode==="Trailers",route=page===17,team=page===9,bill=page===18,support=page===24;
 const label=team?"Staff & roles":bill?"Invoices":support?"Support":route?"Route planning":isFleet?mode:"Shipments";
 const allowed=manager&&(account.tier??5)>=2&&!account.locked;
 const cols=team?["Team member","Role","Status"]:bill?["Shipment","Customer","Amount (TZS)","Payment status","Received"]:support?["Request","Customer","Category","Details","Status","Updated"]:route?["Route","Origin, destination & stops","Status","Created"]:isFleet?driver?["Driver account","Vehicle","Details","Status","Assigned shipments"]:trailer?["Trailer ID","Registration","Type & capacity","Status","Added"]:["Vehicle","Driver","Details","Status","Added"]:["Shipment ID","Origin → Destination","Status","Vehicle","Driver","ETA"];
 const records=ops.filter(o=>route?o.kind==="Route":support?["Support","Pickup","Delivery","Storage"].includes(o.kind):o.kind==="Vehicle"&&((o.detail.code==="TRAILER")===trailer));
 const entries=team?(account.members||[]).map(m=>({fields:[m.email,m.role,m.status],status:m.status,action:<button onClick={()=>document.getElementById("team25")?.scrollIntoView()}>Manage</button>})):bill||page===2?data.filter(p=>!bill||p.d?.charge).map(p=>{
 const d=p.d||{},status=bill?(d.paid?"Paid":"Due"):p.status==="Dispatched"?"In transit":p.status;
 return {key:p.id,status,fields:bill?[p.id,p.customer,Number(d.charge).toLocaleString(),status,fmt(p.created)]:[p.id,[d.from,d.to].filter(Boolean).join(" → ")||p.customer,status,d.vehicle,d.driver,d.eta],action:<button onClick={()=>open("Package details",p)}>View</button>}
 }):records.map(o=>{
 const d=o.detail,assigned=data.filter(p=>p.d?.vehicle===d.name&&p.status!=="Delivered");
 const status=isFleet&&o.status==="Active"&&!trailer?(assigned.length?"In use":"Available"):o.status;
 return {key:o.id,status,fields:support?[o.id,d.name,o.kind,d.notes||d.info,status,fmt(o.created)]:route?[d.name,d.info,status,fmt(o.created)]:driver?[d.driver,d.name,d.info,status,assigned.length]:trailer?[o.id.slice(0,8),d.name,d.info,status,fmt(o.created)]:[d.name,d.driver,d.info,status,fmt(o.created)],action:support?<button onClick={()=>go({Support:24,Pickup:13,Storage:15,Delivery:14}[o.kind])||document.getElementById("operations25")?.scrollIntoView()}>Review</button>:allowed&&o.status==="Active"?<button onClick={()=>manage("Resolve",{id:o.id,status:"Closed"})}>Close</button>:null}
 });
 const grouped=percentages25(entries,e=>e.status),icon=[Truck,Boxes,CheckCircle,Clock3];
 const metrics=Array.from({length:4},(_,i)=>{
 const bucket=grouped[i-1],subset=i===0?entries:bucket?entries.filter(e=>e.status===bucket[0]):[];
 const fallback=["","Active","Pending","Closed"].filter(x=>x&&!grouped.some(g=>g[0]===x));
 return [i===0?"Total "+(team?"staff":bill?"invoices":support?"requests":route?"routes":isFleet?label.toLowerCase():"shipments"):bucket?.[0]||fallback[i-1-grouped.length]||"Other",subset.length,icon[i],(isFleet||route||support?records:team?[]:data).filter((_,k)=>!i||bucket&&entries[k]?.status===bucket[0])]
 });
 return <><Cards25 items={metrics}/>
 {isFleet&&<div className="switch25">{["Fleet","Drivers","Trailers"].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>go(16,m)}>{m}</button>)}</div>}
 <Register25 key={label} title={label} headers={cols} entries={entries} tools={<>{tools}{(route||isFleet)&&allowed&&<button className="primary" onClick={()=>show(!adding)}>{adding?"Cancel":route?"Add route":driver?"Assign driver":trailer?"Add trailer":"Add vehicle"}</button>}</>}/>
 {adding&&allowed&&<section className="pad"><form className="actions" onSubmit={async e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));if(await manage("Record",{kind:route?"Route":"Vehicle",...fields,code:trailer?"TRAILER":""}))show(false)}}>
 <label>{route?"Route name":trailer?"Trailer registration":"Vehicle registration"}<input required name="name" maxLength={100}/></label>
 {!route&&!trailer&&<label>Driver account email<input required name="driver" type="email"/></label>}
 <label>{route?"Origin, destination and stops":trailer?"Type and capacity":"Driver name and capacity"}<input required name="info" maxLength={500}/></label><button className="primary">Save</button></form></section>}</>
}

function Workspace({ firm, session, load, portal, switchRole, showPicker }) {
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
      await request(target, { action, ...fields }, firm);
      if (action.startsWith("Admin") || action === "State") {
        detail(null);
        await load(action === "AdminDeleteAccount" && target === firm ? "main" : firm);
      }
      if (action === "DeleteAccount") {
        roleSelections.clear();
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
      return true;
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }

  const [snapshot, remember] = state("");
  const [data, set] = state<any[]>([]),
    [currentPage, go] = state<number|null>(null),
    [sel, select] = state(base[0]),
    [q, query] = state(""),
    [modal, show] = state(showPicker?"Dashboard view":""),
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
  const [scanned, setScanned] = state("");
  const [cardDraft, setCardDraft] = state<any>(null);
  const [fleetMode,setFleetMode]=state("Fleet");
  const [receivingDraft, setReceivingDraft] = state<any>(null);

  const refreshSequence=useRef(0);
  async function refresh() {
    const ticket=++refreshSequence.current;
    try {
      let v = await request(firm);
      if(ticket!==refreshSequence.current)return;
      if(v.email!==session.email){window.location.reload();return;}
      if(!roleSelections.has(firm) && v.me!==session.accounts.find(a=>a.id===firm)?.role){
        update(null);set([]);track("");show("");await load(firm);return;
      }

      set(v.parcels);
      update(v);
      block("");
      connect("Live");
    } catch (e) {
      if(ticket!==refreshSequence.current)return;
      block(e.message);
      if(e.status===401 || e.status===403){
        roleSelections.delete(firm);track("");show("");load();
      }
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
      ++refreshSequence.current;clearInterval(timer);
      window.removeEventListener("keydown", key);
    };
  }, []);
  const activeRole=account?.admin?"Super Admin":account?.me;
  const dashboard=account?.admin?12:0;
  const visible=i=>(account?.admin&&i===12) || hasPage(activeRole,i) || (account?.admin && hasPage(account.me,i));
  const page=currentPage!==null && visible(currentPage)?currentPage:dashboard;
  const [intro,links]=workspaces[activeRole]||["",[]];
  const roleHome=page===0 && account?.me!=="Owner";
  const [area, chooseArea] = state("WH001-F01"),

    [zones, zone] = state(true),
    [path, paths] = state(false),
    [racks, rack] = state(true),
    [period, days] = state(7),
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
    let transmitting=false;
    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        if(closed||transmitting)return;
        transmitting=true;
        try {
          await request(firm, {
            action: "GPS",
            id: watch,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          if(!closed)refresh();
        } catch (e) {
          if(!closed){tell(e.message);track("");}
        }finally{transmitting=false;}
      },
      (e) => {
        tell("Location unavailable. Check device permissions.");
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
    vehicles = records("Vehicle").filter((o) => o.status === "Active"&&o.detail.code!=="TRAILER");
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
    if(i===16)setFleetMode("Fleet");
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
    setScanned("");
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
  function assignReceiving(requestRow, item) {
    setReceivingDraft({ request: requestRow, item });
    error("");
    show("Assign verified package");
  }
  async function submitReceiving(payload) {
    if (busy) return;
    wait(true); error("");
    try {
      const result = await request(firm, { action: "SubmitReceivingRequest", ...payload });
      await refresh(); show(""); setScanned("");
      tell("Receiving request " + result.number + " submitted");
      setTimeout(() => tell(""), 3500);
    } catch (e) { error(e.message || "Could not submit the receiving request."); }
    finally { wait(false); }
  }
  async function receivingStep(action, payload) {
    if (busy) return;
    wait(true); error("");
    try {
      const result = await request(firm, { action, ...payload });
      await refresh(); show(""); setReceivingDraft(null);
      tell(result.grn ? "Signed GRN " + result.grn + " created" : "Receiving request updated");
      setTimeout(() => tell(""), 3500);
    } catch (e) { error(e.message || "Could not update this receiving request."); }
    finally { wait(false); }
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
      await request(firm,{
          firm,
          ...form,
          register: modal === "Create shipment",
          id: u?.id || String(form.id).trim().toUpperCase(),
          history: existing ? u?.history : snapshot,
          action,
          spot: destination || null,
      });
      await refresh();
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
    } catch (e) {
      error(e.message || "Could not confirm the change. Check your connection and refresh.");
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
    ...(visible(1)?free.filter((c) => match({ spot: c })).map((spot) => ({ spot })):[]),
  ].slice(0, 8);
  function result(a) {
    a.spot && visible(1) ? locate(a.spot) : open("Package details", a);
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
            <button className="primary" onClick={() => {
              const requestRow=account.receivingRequests?.find(r=>r.items?.some(i=>i.package_id===a.id));
              const item=requestRow?.items?.find(i=>i.package_id===a.id);
              if(requestRow&&item&&["Accepted","Partially accepted"].includes(item.status))assignReceiving(requestRow,item);
              else open("Move package", a);
            }}>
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
          <button disabled={!free.length} onClick={() => {
            const requestRow=account.receivingRequests?.find(r=>r.items?.some(i=>i.package_id===a.id));
            const item=requestRow?.items?.find(i=>i.package_id===a.id);
            if(requestRow&&item&&["Accepted","Partially accepted"].includes(item.status))assignReceiving(requestRow,item);
            else open("Put away", a);
          }}>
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
  if (!problem && !account) return <WarehouseLoader/>;
  if (problem)
    return (
      <section className="welcome pad">
        <h3>{problem}</h3>
        {problem && <button onClick={()=>switchRole("")}>Return to assigned role</button>}
        {problem && <Accounts {...{ session, firm, load }} />}
      </section>
    );
  const logo=account.logo ? "/api/store?firm="+encodeURIComponent(firm)+"&logo="+account.logo : "";
  const logoImage=logo ? <img className="businessLogo" src={logo} alt={account.name}/> : null;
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
  const assigned=session.accounts.find(a=>a.id===firm);

  const ownerAccess=assigned?.role==="Owner";
  const roleChoices=session.admin && ownerAccess ? [...(session.admin && firm==="main"?["Super Admin"]:[]),"Owner",...Object.keys(permissions).filter(r=>r!=="Owner")] : [account.me];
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
  const dashRole=account?.admin?"Super Admin":activeRole==="Owner"?(agent?"Agent":"Company"):activeRole;
  const dashboardMetrics = dashRole==="Super Admin" ? [
    ["Businesses",directory.length,Building2,8],
    ["Active subscriptions",directory.filter(x=>x.state==="Active").length,CreditCard,10],
    ["Total users",directory.reduce((s,a)=>s+a.seats,0),Users,9],
    ["Revenue · TZS",money(account.queue.reduce((s,a)=>s+(a.paid?a.amount:0),0)),ReceiptText,11],
  ] : dashRole==="Company Admin" ? [
    ["Team members",account.members.length+1,Users,9],
    ["Active today",account.members.filter(a=>a.status==="Active").length+1,CheckCircle,9],
    ["Branches",records("Branch").length+1,Building2,19],
    ["Invitations",session.invites.length,Users,9],
  ] : dashRole==="Branch Manager" ? [
    ["Inbound packages",pending.length,ArrowDownToLine,3],
    ["Outbound packages",ready.length,Truck,4],
    ["Active vehicles",vehicles.length,Truck,16],
    ["Storage used",Math.round(inBin.length/96*100)+"%",Boxes,1],
  ] : dashRole==="Warehouse Manager" || dashRole==="Operator" || dashRole==="Warehouse Operator" ? [
    ["Storage bins",96,Boxes,1],
    ["Occupied bins",inBin.length,Box,1,"In storage"],
    ["Available bins",free.length,Grid2X2,1],
    ["Awaiting putaway",pending.length,Clock3,3],
  ] : dashRole==="Dispatcher" ? [
    ["Active dispatches",moving.length,Truck,27],
    ["Available trucks",vehicles.filter(a=>a.status==="Active").length,Truck,16],
    ["On time",Math.max(0,moving.length),CheckCircle,27],
    ["Delayed",data.filter(a=>a.status==="Delayed").length,Clock3,27],
  ] : dashRole==="Driver" ? [
    ["Assigned shipments",data.length,Package,2],
    ["On trip",moving.length,Truck,27],
    ["Available",Math.max(0,vehicles.length-moving.length),CheckCircle,16],
    ["Off duty",0,Clock3,16],
  ] : dashRole==="Accountant" ? [
    ["Invoiced · TZS",money(data.reduce((s,a)=>s+(a.d?.charge||0),0)),ReceiptText,18],
    ["Received · TZS",money(data.filter(a=>a.d?.paid).reduce((s,a)=>s+a.d.charge,0)),CheckCircle,18,"Paid"],
    ["Outstanding · TZS",money(data.filter(a=>a.d?.charge&&!a.d.paid).reduce((s,a)=>s+a.d.charge,0)),CreditCard,18,"Unpaid"],
    ["Overdue invoices",records("Rate").filter(a=>a.status==="Overdue").length,AlertTriangle,18],
  ] : dashRole==="Customer Service" ? [
    ["Total requests",records("Support").length,ReceiptText,24],
    ["Open requests",records("Support").filter(a=>a.status==="Open").length,Clock3,24],
    ["Resolved",records("Support").filter(a=>a.status==="Resolved").length,CheckCircle,24],
    ["In review",records("Support").filter(a=>a.status==="In review").length,Users,24],
  ] : dashRole==="Customer" ? [
    ["My shipments",data.length,Package,2],
    ["In transit",moving.length,Truck,27],
    ["Delivered",delivered.length,CheckCircle,2,"Delivered"],
    ["Pending pickup",pending.length,Clock3,3],
  ] : [
    ["Total shipments",data.length,Package,2],
    ["In transit",moving.length,Truck,27],
    ["Delivered",delivered.length,CheckCircle,2,"Delivered"],
    ["On-time delivery","92.6%",ChartColumn,7],
  ];
  const metrics = page===0 || page===12 ? dashboardMetrics : isMap
    ? [
        ["Storage bins",96,Boxes,1],
        ["Occupied bins",inBin.length,Box,1,"In storage"],
        ["Available bins",free.length,Grid2X2,1],
        ["Awaiting putaway",pending.length,Clock3,3],
      ]
    : [
        ["Total Shipments",data.length,Package,2],
        ["In Transit",moving.length,Truck,4,"Dispatched"],
        ["Delivered",delivered.length,CheckCircle,2,"Delivered"],
        ["Revenue (TZS)",rev.toLocaleString(),CreditCard,18],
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
    "Document Center",
    "Incoming Requests",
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
        <button onClick={()=>open("Workspace logo")}>{logo ? "Change logo" : "Upload logo"}</button>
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
  const title = page===16?fleetMode:page===17?"Route planning":page===9?"Staff & roles":page===18?"Invoices":page===28?"Documents":page===12 ? "Super Admin Dashboard" : roleHome ? activeRole+" Dashboard" :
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
  const line = (i, I, name, sub = false) => visible(i) && (
    <button
      key={name}
      className={(page === i || (account.admin && i === 12) ? "active " : "") + (sub ? "sub " : "") + (account.admin && i === 12 ? "adminNavCurrent25" : "")}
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
  const icons=[LayoutDashboard,Box,Package,ArrowDownToLine,Boxes,Users,History,ChartColumn,Building2,Users,CreditCard,ReceiptText,LayoutDashboard,Truck,Truck,PackageOpen,Truck,Map,CreditCard,Building2,Grid2X2,Grid2X2,Bell,Settings2,Users,ReceiptText,Settings2,LocateFixed,ReceiptText,Inbox];
  const navName=i=>({0:"Workspace overview",1:"Warehouse Map",2:activeRole==="Driver"?"My shipments":"Shipments",3:"Receiving & Putaway",4:"Transfers & Picking",5:"Customers",6:"Stock Movements",7:"Reports & Analytics",8:"Businesses",9:"Users & Permissions",10:"Subscription",11:"Billing Admin",14:activeRole==="Driver"?"My deliveries":"Delivery Management",23:"Settings",24:"Service requests",29:"Incoming Requests"}[i]||specials[i-12]);
  const primary26=activeRole==="Super Admin"?[8,11,9,10,24,7]:[2,1,16,27,5,7,28,26,18,9,24,17];
  const counts={1:inBin.length,2:data.length,3:pending.length,4:ready.length,5:new Set(data.map(a=>a.customer)).size,6:events.length,9:account.members.length,13:data.filter(a=>["Registered","Picked up"].includes(a.status)).length,14:delivered.length,15:records("Storage").length,16:vehicles.length,17:records("Route").length,18:data.filter(a=>a.d?.charge&&!a.d.paid).length,19:floors.length,20:8,21:records("Count").length,24:records("Support").filter(a=>a.status==="Open").length,25:records("Rate").length,27:moving.length,29:(account.receivingRequests||[]).filter(a=>["Pending Warehouse Verification","Arrived at Warehouse","Under Inspection"].includes(a.status)).length};
  const countNames={1:"In storage",2:activeRole==="Driver"?"Assigned shipments":"Shipments",3:"Awaiting putaway",4:"Ready for dispatch",6:"Movements",9:"Staff & invites",13:"Pickup queue",14:"Delivered",16:"Active vehicles",19:"Floors",20:"Racks per floor",24:"Open requests",25:"Rates",27:"In transit"};
  const tiles=links.filter(i=>Object.hasOwn(counts,i)).slice(0,4).map(i=>[countNames[i]||navName(i),counts[i],icons[i],i]);
  if(activeRole==="Accountant")tiles[0]=["Unpaid invoices",counts[18],ReceiptText,18];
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
      {visible(27) && unit.status === "Dispatched" && (
        <>
          <Geo firm={firm} id={unit.id} gps={unit.d?.gps} from={unit.d?.from} to={unit.d?.to} />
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
                <input name="from" placeholder="Full address, country or lat,lng" defaultValue={unit.d?.from} />
              </label>
              <label>
                Destination
                <input name="to" placeholder="Full address, country or lat,lng" defaultValue={unit.d?.to} />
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
      {manager && visible(5) && (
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
      <aside className={"nav25 "+(menu ? "open " : "")+(String(page)==="12"?"adminPage25":"")}>
        <div className="brand">
          {logoImage || <Brand/>}
        </div>


        {session.admin && <button onClick={()=>window.location.assign("/dashboard?demo=1")}><Users/>Demo accounts</button>}
        {line(dashboard,LayoutDashboard,account.admin?"Super Admin Dashboard":"Dashboard")}
        {session.admin&&!account.admin&&session.accounts.some(a=>a.id==="main")&&<button onClick={()=>firm==="main"?switchRole(""):load("main")}><LayoutDashboard/>Super Admin Dashboard</button>}
        <h6>{activeRole==="Super Admin"?"Platform":"Workspace"}</h6>
        {primary26.filter(i=>links.includes(i)&&i!==dashboard && (i!==28 || account.canPaper)).map(i=>i===16?<div key={i} className="fleetNav25">{["Fleet","Drivers","Trailers"].map((m,k)=>{const Icon=[Truck,Users,Container25][k];return <button key={m} className={page===16&&m===fleetMode?"active":""} onClick={()=>{route(16);setFleetMode(m)}}><Icon/>{m}</button>})}</div>:line(i,icons[i],navName(i)))}
        <details className="more26" open={page!==dashboard&&!primary26.includes(page)&&![22,23].includes(page)}>
          <summary>More tools <ChevronDown/></summary>
        {can("Receive")&&!(page<8&&page!==3)&&button("Create Shipment",Plus,()=>open("Create shipment"))}
        {can("Receive")&&!([3,29].includes(page))&&button("Receive packages",Inbox,()=>open("Receive package"))}
        {(account.canScan || visible(1)) && button("QR Labels & Scanner",ScanLine,()=>open("Scan QR"))}
        {links.filter(i=>![dashboard,22,23,...primary26].includes(i)&&(i!==28||account.canPaper)).map(i=>line(i,icons[i],navName(i)))}
        {visible(1) && button("Racks & Bins",Layers,()=>{route(1);expand(true)})}
        </details>
        <h6>Account</h6><DemoReturn session={session}/>
        {!([0,12].includes(page))&&line(22,Bell,"Notifications")}
        {!([0,12].includes(page))&&<button onClick={()=>open("Dashboard view")}><UserRoundCog/>Dashboard view</button>}
        {line(23,Settings2,"Settings")}
        {session.preview?<button onClick={()=>window.location.assign("/login")}><ArrowRight/>Back to sign in</button>:<button onClick={signOut}><ArrowRight/>Sign out</button>}
      </aside>
      {menu && <div className="shade" onClick={() => toggle(false)} />}

      <main className="ui25" data-page={page}>
        <header>
          {[0,12].includes(page)?<Welcome32 session={session} account={account} data={data} role={page===12?"Super Admin":activeRole==="Owner"?(agent?"Agent":"Company"):activeRole}/>:<div className="headingTitle25"><h1>{title}</h1><small>{account.name}　 /　{new Date().toLocaleDateString("en-GB",{dateStyle:"long",timeZone:"Africa/Dar_es_Salaam"})}</small></div>}
          <button className="mobile" aria-label="Open navigation" onClick={() => toggle(true)}>
            <Menu />
          </button>

          <div className="search">
            <Search />
            <input
              id="search"
              placeholder="Search across workspace…" aria-label="Search packages, customers or boxes"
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
          {!([0,12].includes(page))&&<label className="headerPeriod" aria-label="Dashboard date range">
            <select value={period} onChange={e=>days(Number(e.target.value))}>
              {[7,14,30,90].map(n=><option key={n} value={n}>Last {n} days</option>)}
            </select>
          </label>}
          {can("Receive") && ([0,1,2,3,29].includes(page)) && <button className="primary headAction" onClick={()=>open(page===3||page===29?"Receive package":"Create shipment")}>
            <Plus/>{page===3||page===29?"Receive packages":"New shipment"}
          </button>}
          <button
            className="plain"
            title="Notifications"
            onClick={() => route(22)}
          >
            <Bell />
            {ops.filter((o) => o.status === "Open").length || ""}
          </button>
          {[0,12].includes(page)&&<select className="period25" aria-label="Reporting period" value={period} onChange={e=>days(+e.target.value)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select>}
          {can("Receive")&&page<8&&!isMap&&![0,1,2,3].includes(page)&&<button className="primary action25" onClick={()=>open("Create shipment")}><Plus/>Create Shipment</button>}
          <button className="profile" aria-label={"Dashboard view · "+activeRole} title="Dashboard view" onClick={() => open("Dashboard view")}>
            <span className="avatar">
              {activeRole.slice(0, 2).toUpperCase()}
            </span>
            <span>
              {account.name}
              <small>{activeRole}</small>
            </span>
            <ChevronDown />
          </button>
        </header>
        <article>
          {[0,12].includes(page)&&<Summary25 role={activeRole==="Owner"?(agent?"Agent":"Company"):activeRole} data={data} account={account} firm={firm} locations={codes} area={area} days={period} preview={session.preview}
            go={i=>route(visible(i)?i:2)} view={a=>open("Package details",a)} adminView={async a=>{try{detail(await request(firm,{action:"Inspect",id:a.id}))}catch(e){error(e.message)}}}/>}
          {page===2&&filter&&<button className="filterReset26" onClick={()=>change("")}>{filter} · Show all shipments <X/></button>}
          {[2,9,16,17,18,24].includes(page)&&<Operations25 key={page+"-"+fleetMode+"-"+filter} {...{page,manager,account,vehicles,ops,open,manage,visible}} data={page===2?rows:data} mode={fleetMode} go={(i,m)=>{route(i);if(m)setFleetMode(m)}} tools={page===2?<button onClick={csv}><Download/>Export</button>:null}/>}
          {page===1&&<Cards25 items={[["Storage bins",codes.length,Boxes],["Occupied bins",inBin.length,Warehouse,inBin],["Available bins",free.length,Grid2X2],["Awaiting putaway",pending.length,PackageOpen,pending,()=>route(visible(3)?3:2)]]}/>}
          {page===27&&<Cards25 items={[["Total shipments",data.length,Package,data],["In transit",moving.length,Truck,moving],["Delivered",delivered.length,CheckCircle,delivered],["Pending",data.length-moving.length-delivered.length,Clock3,data.filter(a=>!moving.includes(a)&&!delivered.includes(a))]]}/>}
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
          {(page===10 || (page===8 && !account.admin)) && accountBar}
          {page === 8 && (
            account.admin ? <section className="pad manage adminDirectory">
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
                  <thead><tr>{["Company","Type","Owner","Plan","Users","Shipments","Status","Actions"].map(v=><th key={v}>{v}</th>)}</tr></thead>
                  <tbody>
                    {!accountRows.length && <tr><td colSpan={8}>No accounts match these filters.</td></tr>}
                    {accountRows.map(a=><tr key={a.id}>
                      <td>{a.name}</td><td>{a.kind}</td><td>{a.contact}</td><td>{a.plan}</td><td>{a.seats}</td><td>{a.volume}</td>
                      <td><span className={a.state==="Active"?"green":"yellow"}>{a.state}</span></td>
                      <td><button onClick={async()=>{try{detail(await request(firm,{action:"Inspect",id:a.id}))}catch(e){error(e.message)}}}>View dashboard</button>
                        {a.id!=="main"?<button className="primary" aria-label={"Manage "+a.name} onClick={()=>{setAccountDraft({...a,billingEmail:a.contact,...a.profile});open("Manage account")}}>Manage</button>:<small>Platform account</small>}
                      </td>
                    </tr>)}
                  </tbody>
                </table>
              </div>
              {inspect && <section className="pad manage adminInspection">
                <h3>{inspect.target.name} · {inspect.target.plan}</h3>
                <p>{inspect.target.contact} · {inspect.items.length} shipments · {new Set(inspect.items.map(a=>a.customer)).size} customers · {inspect.items.filter(a=>a.spot).length} occupied · {inspect.branches.length+1} locations</p>
                <h3>Users</h3><p>{inspect.target.contact} · Owner</p>
                {inspect.staff.map(a=><p key={a.email}>{a.email} · {a.role}</p>)}
                <h3>Recent shipments</h3>{inspect.items.slice(0,20).map(a=><p key={a.id}>{a.id} · {a.customer} · {a.status}</p>)}
                <h3>Audit log</h3>{inspect.history.map((a,i)=><p key={i}>{fmt(a.stamp)} · {a.detail} · {a.actor}</p>)}
              </section>}
            </section> : <section className="pad manage">
              <button className="primary" onClick={portal}>Customer dashboard</button>
              <Accounts {...{ firm, session, load }} />
            </section>
          )}
          {page === 9 && account.admin && <AccessRequests/>}
          {page === 9 && can("Team") && (
            <section id="team25" className="pad manage">
              <h3>
                {account.members.length + 1} of {account.limit} users ·{" "}
                {account.effective}
              </h3>
              <p>
                The owner and pending invitations each use one seat. Share the site link with staff and ask them to register using their invited email. Existing users can accept invitations under Businesses.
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
                  (["Manager","Company Admin"].includes(m.role) && !can("Billing")) ? (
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
                Drivers see assigned deliveries only. Other staff can search and export workspace shipments.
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
                  {account.effective} · {account.activationUntil?"Annual access":""}
                  {account.activationUntil?date(account.activationUntil):" · "+(account.locked?"Read only":account.renew?"Renews":"Ends")+" "+date(account.until)}
                </h3>
                <p>
                  {account.members.length + 1} / {account.limit} users ·{" "}
                  {account.used} / {account.cap.toLocaleString()} shipments this
                  month
                </p>
                {account.activationUntil?<p>Provider access lasts one year from code activation and does not renew monthly. Free-plan usage resets on the first day of each month in Tanzania. Request another manual activation code when this term ends.</p>:<>
                  <p>Each new package counts once. Usage resets on the first day of each month in Tanzania. Pay invoices separately and give the administrator your payment reference. Unpaid accounts become read-only at the end of the term.</p>
                  <button onClick={() => {
                    if(account.renew?confirm("Stop future renewals? Current invoices remain due."):true)
                      manage(account.renew ? "Cancel" : "Subscribe", {plan: account.effective});
                  }}>{account.renew ? "Cancel renewal" : "Restart subscription"}</button>
                </>}
              </section>
              {!account.activationUntil&&<section className="pad manage">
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
                    if(name==="Free")return null;
                    const order=Object.keys(plans).indexOf(name);
                    if ((planFilter==="Upgrade" && order<=planIndex) || (planFilter==="Downgrade" && order>=planIndex)) return null;
                    const custom = name === "Enterprise",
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
                              : (order > planIndex ? "Upgrade to " : "Downgrade to ") + name}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p>Shipment and seat limits apply to the entire business.</p>
              </section>}
              {!account.activationUntil&&invoices(account.bills, false)}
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
          {[7].includes(page) && (page!==7 || can("Team")) && (
            <div className={"stats " + (roleHome?"roleStats":isMap ? "compact" : "")}>
              {(page===0?dashboardMetrics:metrics).map(([name, n, I, i, f]: any, k) => (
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
                  onClick={() => visible(i??12)?route(i??12,f):route(2,i===3?"Awaiting putaway":"Ready for dispatch")}
                >
                  <span>
                    <I />
                  </span>
                  <div>
                    {name}
                    <strong>{n}</strong>
                  </div>
                  {[0, 1, 2, 7, 12].includes(page) && kline(k)}
                </button>
              ))}
            </div>
          )}
          {page === 12 && account.admin && (
            <>
              <section id="directory25">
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
          {[7].includes(page) && !roleHome && can("Team") && (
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
                <Geo firm={firm} id={activeVehicle?.id}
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
          {group && ![16,17].includes(page) && (
            <section id="operations25" className="pad manage">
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
              {activeRole!=="Driver" && ["Pickup", "Delivery", "Storage", "Support"].includes(group) && (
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
                  {(manager || (finance && group==="Rate")) &&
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
          {page === 28 && account.canPaper && <DocumentCenter {...{firm,account,logo,data,finance}}/>}
          {page === 29 && <ReceivingCenter
            requests={account.receivingRequests||[]} email={account.email} canVerify={can("Verify")} canStore={can("Store")}
            onReceive={()=>{setScanned("");setReceivingDraft(null);open("Receive package");}}
            onArrive={requestRow=>receivingStep("ConfirmReceivingArrival",{requestId:requestRow.id,revision:requestRow.revision})}
            onInspect={requestRow=>receivingStep("StartReceivingInspection",{requestId:requestRow.id,revision:requestRow.revision})}
            onVerify={requestRow=>{setReceivingDraft({request:requestRow});error("");show("Inspect receiving request");}}
            onPutaway={assignReceiving}
          />}
          {page === 23 && (
            <section className="pad manage">
              <h3>{account.name}</h3>
              <p>
                {account.email} · {account.me}
              </p>
              <button onClick={() => route(8)}>Manage accounts</button>
              <button onClick={portal}>Customer dashboard</button>
              {can("Billing") && <button onClick={()=>open("Workspace logo")}>Workspace logo</button>}
              {account.admin && <WebsiteEditor/>}
              {account.admin && <MapboxCheck firm={firm}/>}
              {account.admin && <p>Mapbox · {account.routing?"Configured":"Unavailable"}</p>}
            </section>
          )}
          {page===27&&<DeliveryTracking {...{firm,data,open,watch,track}} canShare={account.tier>=4&&(can("Dispatch")||account.me==="Driver")}/>}
          {[13, 14].includes(page) && (
            <section className="pad">
              <h3>{page === 18 ? "Customer invoices" : "Shipments"}</h3>
              {data
                .filter((a) =>
                  page === 13
                    ? ["Registered", "Picked up"].includes(a.status)
                    : page === 18
                      ? a.d?.charge || finance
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
                          onClick={() => z(Math.min(5, zoom + 0.5))}
                        >
                          <Plus />
                        </button>
                        <button
                          title="Zoom out"
                          onClick={() => z(Math.max(1, zoom - 0.5))}
                        >
                          <Minus />
                        </button>
                        <button onClick={e=>{z(1);e.currentTarget.closest(".map")?.querySelector(".scroll")?.scrollTo(0,0)}}>Fit</button>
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
                      minWidth: 0,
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
            page < 8 && page!==2 && (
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
              {modal==="Dashboard view" ? (
                <div className="rolePicker">
                  <strong>{account.name}</strong>
                  <small>{assigned?.kind} · {session.email}</small>
                  <h4>My dashboards</h4>
                  <div className="roleGrid">
                    {session.accounts.map(a=><button key={a.id} onClick={()=>{if(a.id===firm){if(roleSelections.has(firm))switchRole("");else {show("");route(dashboard)}}else load(a.id)}}>
                      <b>{dashboardName(a,session)}</b><small>{a.name} · {a.role}</small>
                    </button>)}
                    <button onClick={portal}><b>Customer dashboard</b><small>My shipments and settings</small></button>
                  </div>
                  {session.admin && ownerAccess && <>
                  <h4>Switch role</h4>
                  <p>Changes affect real records. Staff assignments stay the same.</p>
                  <div className="roleGrid">
                    {roleChoices.map(r=><button key={r} aria-pressed={activeRole===r} disabled={busy||activeRole===r}
                      onClick={()=>switchRole(r==="Super Admin" || (r==="Owner"&&(!session.admin||firm!=="main"))?"":r)}>
                      <b>{r}</b>
                      <small>{activeRole===r?"Current role":r==="Super Admin"?"All businesses":r==="Owner"?"Workspace and billing":r==="Driver"?"Assigned deliveries":permissions[r].join(" · ")||"View inventory"}</small>
                    </button>)}
                  </div>
                  </>}
                  <button className="link" onClick={()=>route(8)}>Manage businesses and invitations</button>
                </div>
              ) : modal === "Workspace logo" && can("Billing") ? (
                <LogoPicker {...{firm,logo,manage,err,busy}}/>
              ) : modal === "Manage account" && target && account.admin ? (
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
              ) : modal === "Receive package" ? (
                <ReceivingWizard
                  key={scanned||"new"}
                  initialId={scanned}
                  warehouses={floors}
                  busy={busy}
                  error={err}
                  onCancel={()=>show("")}
                  onSubmit={submitReceiving}
                />
              ) : modal === "Inspect receiving request" && receivingDraft?.request ? (
                <ReceivingInspection
                  requestRow={receivingDraft.request}
                  busy={busy}
                  error={err}
                  onCancel={()=>show("")}
                  onSubmit={payload=>receivingStep("VerifyReceivingRequest",{
                    requestId:receivingDraft.request.id,
                    revision:receivingDraft.request.revision,
                    ...payload,
                  })}
                />
              ) : modal === "Assign verified package" && receivingDraft?.request && receivingDraft?.item ? (
                <PutawayForm
                  requestRow={receivingDraft.request}
                  item={receivingDraft.item}
                  available={base.map(c=>receivingDraft.request.warehouse==="WH001-F01"?c:receivingDraft.request.warehouse+"/"+c)
                    .filter(c=>!data.some(p=>p.spot===c))
                    .map(c=>toFullBinCode(c,receivingDraft.request.warehouse))}
                  busy={busy}
                  error={err}
                  onCancel={()=>show("")}
                  onSubmit={spot=>receivingStep("AssignPutaway",{
                    id:receivingDraft.item.package_id,
                    requestId:receivingDraft.request.id,
                    spot,
                  })}
                />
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
                    v = String(v).trim().toUpperCase();
                    const a = data.find((s) => s.id === v);
                    let c = floors
                      .flatMap((f) =>
                        base.map(
                          (x) =>
                            (f.code === "WH001-F01" ? "" : f.code + "/") + x,
                        ),
                      )
                      .find((c) => location(c) === v);
                    show("");
                    if (a) open("Package details",a);
                    else if (c && visible(1)) locate(c);
                    else if(can("Receive") && /^[A-Z0-9_-]{1,40}$/.test(v) && !/^WH[0-9]{3}-F[0-9]{2}-A-/.test(v)){
                      setScanned(v);setReceivingDraft(null);open("Receive package");
                    }
                    else {
                      tell("No matching package or box");
                      setTimeout(() => tell(""), 2800);
                    }
                  }}
                />
              ) : modal === "Customer invoice" && unit ? (
                <>
                  {logoImage}<h2>{account.name}</h2>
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
                  <Brand />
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
                  {account.canScan && <ScanLog key={unit.id} firm={firm} unit={unit} locked={account.locked}/>}
                  {actions(unit)}
                  {addon}
                  {unit.spot && visible(1) && (
                    <button className="link" onClick={() => locate(unit.spot)}>
                      Locate on map
                    </button>
                  )}
                  {activity(events.filter((h) => h.id === unit.id))}
                </>
              ) : modal === "Print label" && unit ? (
                <>
                  <QRCodeSVG className="qr" value={unit.id} />
                  {logoImage}<h2>{account.name} · {unit.id}</h2>
                  {info(unit)}
                  <button onClick={() => window.print()}>Print</button>
                </>
              ) : (
                <form onSubmit={submit}>
                  {scanned && <p>New label · Review the package details before saving.</p>}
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
                            scanned || "PKG-" + String(1001 + data.length).padStart(4, "0")
                          }
                        />
                      </label>
                      <label>
                        Customer portal email (optional)
                        <input name="client" type="email" />
                      </label>
                      <label>
                        Origin
                        <input name="from" placeholder="Full address, country or lat,lng" />
                      </label>
                      <label>
                        Destination
                        <input name="to" placeholder="Full address, country or lat,lng" />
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
function toFullBinCode(code, warehouse) {
  const short=String(code).split("/").pop();
  const match=/^(R0[1-8])-B(0[1-9]|1[012])$/.exec(short);
  if(!match)return "";
  const index=Number(match[2])-1;
  const level=Math.floor(index/3)+1;
  const bin=index%3+1;
  return warehouse+"-A-"+match[1]+"-L0"+level+"-B0"+bin;
}

function ReceivingWizard({initialId="",warehouses=[],busy=false,error="",onCancel,onSubmit}) {
  const [step,setStep]=state(0);
  const [warehouse,setWarehouse]=state(warehouses[0]?.code||"WH001-F01");
  const [customer,setCustomer]=state({name:"",customerId:"",phone:"",email:"",address:"",city:""});
  const [sender,setSender]=state({name:"",phone:"",pickupLocation:""});
  const [receiver,setReceiver]=state({name:"",phone:"",address:"",city:""});
  const [serviceType,setServiceType]=state("Warehouse storage only");
  const [expectedArrival,setExpectedArrival]=state("");
  const [priority,setPriority]=state("Normal");
  const [instructions,setInstructions]=state("");
  const [items,setItems]=state([{id:initialId,contents:"",quantity:1,weight:"",volume:0,category:"General",condition:"Good",notes:""}]);
  const updateItem=(index,key,value)=>setItems(rows=>rows.map((row,i)=>i===index?{...row,[key]:value}:row));
  const addItem=()=>setItems(rows=>rows.length>=50?rows:[...rows,{id:"",contents:"",quantity:1,weight:"",volume:0,category:"General",condition:"Good",notes:""}]);
  const removeItem=index=>setItems(rows=>rows.length===1?rows:rows.filter((_,i)=>i!==index));
  function input(setter,values,key,label,props={}) {
    return <label>{label}<input {...props} value={values[key]} onChange={e=>setter({...values,[key]:e.target.value})}/></label>;
  }
  function submit(e){
    e.preventDefault();
    onSubmit({warehouse,customerInfo:customer,sender,receiver,serviceType,expectedArrival,priority,instructions,
      items:items.map(i=>({...i,name:i.contents,quantity:Number(i.quantity),weight:Number(i.weight),volume:Number(i.volume||0)}))});
  }
  return <form className="receiveWizard" onSubmit={submit}>
    <div className="receiveSteps">{["Request", "Packages", "Handover"].map((label,i)=><button type="button" key={label} aria-current={step===i?"step":undefined} onClick={()=>setStep(i)}><span>{i+1}</span>{label}</button>)}</div>
    {step===0&&<div className="receiveFields">
      <h3>Customer and destination</h3>
      {input(setCustomer,customer,"name","Customer or company",{required:true,maxLength:90,autoFocus:true})}
      <div className="receiveTwo">{input(setCustomer,customer,"customerId","Customer ID",{maxLength:60})}{input(setCustomer,customer,"phone","Customer phone",{type:"tel",maxLength:40})}</div>
      {input(setCustomer,customer,"email","Customer email",{type:"email",maxLength:254})}
      {input(setCustomer,customer,"address","Customer address",{maxLength:180})}
      <div className="receiveTwo"><label>Warehouse and floor<select value={warehouse} onChange={e=>setWarehouse(e.target.value)}>{warehouses.map(w=><option key={w.code} value={w.code}>{w.code} · {w.name}</option>)}</select></label><label>Service<select value={serviceType} onChange={e=>setServiceType(e.target.value)}><option>Warehouse storage only</option><option>Pickup and storage</option><option>Cross-docking</option><option>Storage and delivery</option></select></label></div>
    </div>}
    {step===1&&<div className="receiveFields">
      <div className="bar"><h3>Expected packages</h3><button type="button" onClick={addItem} disabled={items.length>=50}>Add package</button></div>
      {items.map((item,index)=><fieldset className="receiveItem" key={index}><legend>Package {index+1}</legend>
        <div className="receiveTwo">{<label>Package ID<input value={item.id} maxLength={40} placeholder="PKG-1042" onChange={e=>updateItem(index,"id",e.target.value.toUpperCase())}/></label>}{<label>Contents<input required value={item.contents} maxLength={90} placeholder="Office supplies" onChange={e=>updateItem(index,"contents",e.target.value)}/></label>}</div>
        <div className="receiveThree"><label>Quantity<input type="number" min="1" max="100000" required value={item.quantity} onChange={e=>updateItem(index,"quantity",e.target.value)}/></label><label>Weight (kg)<input type="number" min=".001" step=".001" max="100000" required value={item.weight} onChange={e=>updateItem(index,"weight",e.target.value)}/></label><label>Volume (m³)<input type="number" min="0" step=".001" max="1000" value={item.volume} onChange={e=>updateItem(index,"volume",e.target.value)}/></label></div>
        <div className="receiveTwo"><label>Category<input value={item.category} maxLength={60} onChange={e=>updateItem(index,"category",e.target.value)}/></label><label>Condition on arrival<input value={item.condition} maxLength={40} onChange={e=>updateItem(index,"condition",e.target.value)}/></label></div>
        {items.length>1&&<button type="button" className="dangerLink" onClick={()=>removeItem(index)}>Remove package</button>}
      </fieldset>)}
    </div>}
    {step===2&&<div className="receiveFields">
      <h3>Handover details</h3>
      <div className="receiveTwo">{input(setter=>setSender(setter),sender,"name","Sender name",{maxLength:90})}{input(setter=>setSender(setter),sender,"phone","Sender phone",{type:"tel",maxLength:40})}</div>
      {input(setter=>setSender(setter),sender,"pickupLocation","Pickup location or address",{maxLength:180})}
      <div className="receiveTwo">{input(setter=>setReceiver(setter),receiver,"name","Receiving contact",{maxLength:90})}{input(setter=>setReceiver(setter),receiver,"phone","Receiving phone",{type:"tel",maxLength:40})}</div>
      <div className="receiveTwo"><label>Expected arrival<input type="datetime-local" value={expectedArrival} onChange={e=>setExpectedArrival(e.target.value)}/></label><label>Priority<select value={priority} onChange={e=>setPriority(e.target.value)}><option>Normal</option><option>High</option><option>Urgent</option></select></label></div>
      <label>Delivery address or destination<input value={receiver.address} maxLength={180} onChange={e=>setReceiver({...receiver,address:e.target.value})}/></label>
      <label>Instructions<textarea rows={3} maxLength={500} value={instructions} onChange={e=>setInstructions(e.target.value)}/></label>
      <div className="receiveSummary"><b>{customer.name||"Customer"}</b><span>{warehouse} · {serviceType}</span><span>{items.length} package(s) · {items.reduce((sum,item)=>sum+(Number(item.weight)||0),0).toFixed(2)} kg expected</span></div>
    </div>}
    {error&&<p role="alert" className="receiveError">{error}</p>}
    <div className="receiveActions"><button type="button" disabled={busy} onClick={onCancel}>Cancel</button>{step>0&&<button type="button" disabled={busy} onClick={()=>setStep(step-1)}>Back</button>}{step<2?<button type="button" className="primary" disabled={busy||step===0&&!customer.name.trim()} onClick={()=>setStep(step+1)}>Continue</button>:<button className="primary" disabled={busy||!customer.name.trim()||items.some(item=>!item.contents.trim()||!(Number(item.weight)>0))}>{busy?"Submitting…":"Submit receiving request"}</button>}</div>
  </form>;
}

function SignaturePad({onChange}) {
  const canvas=useRef<HTMLCanvasElement|null>(null), drawing=useRef(false), ink=useRef(false);
  const [hasInk,setHasInk]=state(false);
  function point(e){const rect=canvas.current!.getBoundingClientRect();return {x:(e.clientX-rect.left)*canvas.current!.width/rect.width,y:(e.clientY-rect.top)*canvas.current!.height/rect.height};}
  function down(e){e.preventDefault();const c=canvas.current,ctx=c?.getContext("2d");if(!c||!ctx)return;drawing.current=true;c.setPointerCapture(e.pointerId);const p=point(e);ctx.beginPath();ctx.arc(p.x,p.y,1.5,0,Math.PI*2);ctx.fillStyle="#102440";ctx.fill();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineWidth=3;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#102440";ink.current=true;setHasInk(true);onChange(c.toDataURL("image/png"));}
  function move(e){if(!drawing.current)return;const ctx=canvas.current?.getContext("2d");if(!ctx)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();onChange(canvas.current!.toDataURL("image/png"));}
  function clear(){const c=canvas.current,ctx=c?.getContext("2d");if(c&&ctx)ctx.clearRect(0,0,c.width,c.height);ink.current=false;setHasInk(false);onChange("");}
  return <div className="signatureWrap"><canvas ref={canvas} width={680} height={180} aria-label="Draw warehouse verifier signature" onPointerDown={down} onPointerMove={move} onPointerUp={()=>drawing.current=false} onPointerCancel={()=>drawing.current=false}/><div><span>Sign above with a finger or mouse</span><button type="button" onClick={clear} disabled={!hasInk}>Clear signature</button></div></div>;
}

function ReceivingInspection({requestRow,busy=false,error="",onCancel,onSubmit}) {
  const [reports,setReports]=state(requestRow.items.map(item=>({packageId:item.package_id,actualQuantity:item.expected_quantity,acceptedQuantity:item.expected_quantity,actualWeight:item.expected_weight,condition:item.expected.condition||"Good",discrepancy:"",notes:""})));
  const [signature,setSignature]=state("");
  const [confirmed,setConfirmed]=state(false);
  const [comments,setComments]=state("");
  function patch(index,key,value){setReports(rows=>rows.map((row,i)=>i===index?{...row,[key]:value}:row));}
  return <form className="receiveWizard" onSubmit={e=>{e.preventDefault();onSubmit({items:reports,signature,confirmed,comments});}}>
    <div className="receiveSummary"><b>{requestRow.number} · {requestRow.detail.customerInfo.name}</b><span>{requestRow.warehouse} · {requestRow.items.length} expected packages</span></div>
    <div className="inspectionList">{requestRow.items.map((item,index)=><fieldset className="receiveItem" key={item.package_id}><legend>{item.package_id} · {item.expected.contents}</legend>
      <small>Expected {item.expected_quantity} units · {item.expected_weight} kg · {item.expected.condition||"Condition not specified"}</small>
      <div className="receiveThree"><label>Actual quantity<input type="number" min="0" max="100000" value={reports[index].actualQuantity} onChange={e=>patch(index,"actualQuantity",Number(e.target.value))}/></label><label>Accepted quantity<input type="number" min="0" max="100000" value={reports[index].acceptedQuantity} onChange={e=>patch(index,"acceptedQuantity",Number(e.target.value))}/></label><label>Actual weight (kg)<input type="number" min="0" step=".001" value={reports[index].actualWeight} onChange={e=>patch(index,"actualWeight",Number(e.target.value))}/></label></div>
      <div className="receiveTwo"><label>Condition<input maxLength={40} value={reports[index].condition} onChange={e=>patch(index,"condition",e.target.value)}/></label><label>Discrepancy or damage notes<input maxLength={300} value={reports[index].discrepancy} onChange={e=>patch(index,"discrepancy",e.target.value)} placeholder="Required when actuals differ"/></label></div>
    </fieldset>)}</div>
    <label>Inspection notes<textarea rows={3} maxLength={1000} value={comments} onChange={e=>setComments(e.target.value)}/></label>
    <label className="acknowledge"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} required/>I inspected the packages, recorded actuals and confirm the result.</label>
    <label>Warehouse manager signature</label><SignaturePad onChange={setSignature}/>
    {error&&<p role="alert" className="receiveError">{error}</p>}
    <div className="receiveActions"><button type="button" disabled={busy} onClick={onCancel}>Cancel</button><button className="primary" disabled={busy||!signature||!confirmed}>{busy?"Saving signed inspection…":"Sign inspection and generate GRN"}</button></div>
  </form>;
}

function PutawayForm({requestRow,item,available=[],busy=false,error="",onCancel,onSubmit}) {
  const [spot,setSpot]=state(available[0]||"");
  return <form className="receiveWizard" onSubmit={e=>{e.preventDefault();onSubmit(spot);}}>
    <div className="receiveSummary"><b>{item.package_id} · {item.expected.contents}</b><span>{requestRow.number} · accepted {item.accepted_quantity} · {item.actual_weight} kg</span></div>
    <label>Scan or select destination bin<select required value={spot} onChange={e=>setSpot(e.target.value)}><option value="">Select an available bin</option>{available.map(code=><option key={code}>{code}</option>)}</select></label>
    <p>Placement is saved to the warehouse map and inventory history. Bin weight, volume and package limits are checked before saving.</p>
    {error&&<p role="alert" className="receiveError">{error}</p>}
    <div className="receiveActions"><button type="button" disabled={busy} onClick={onCancel}>Cancel</button><button className="primary" disabled={busy||!spot}>{busy?"Saving placement…":"Confirm physical placement"}</button></div>
  </form>;
}

function ReceivingCenter({requests=[],email="",canVerify=false,canStore=false,onReceive,onArrive,onInspect,onVerify,onPutaway}) {
  const [filter,setFilter]=state("Active");
  const visible=requests.filter(row=>filter==="All"?true:filter==="Active"?["Pending Warehouse Verification","Arrived at Warehouse","Under Inspection","Verified","Partially accepted","Awaiting putaway"].includes(row.status):filter===row.status);
  const badge=status=>"requestBadge "+(status==="Verified"||status==="In storage"?"success":status==="Rejected"?"danger":status.includes("Inspection")||status.includes("putaway")?"info":"pending");
  return <section className="receivingCenter">
    <div className="receivingIntro"><div><span className="eyebrow">WAREHOUSE HANDOVER</span><h2>Incoming requests</h2><p>Track each arrival from submission through signed verification and bin placement.</p></div><button className="primary" onClick={onReceive}><Plus/>Receive packages</button></div>
    <div className="receivingStats">{[["Awaiting arrival",requests.filter(r=>r.status==="Pending Warehouse Verification").length],["Under inspection",requests.filter(r=>r.status==="Under Inspection"||r.status==="Arrived at Warehouse").length],["Awaiting putaway",requests.reduce((sum,r)=>sum+r.items.filter(i=>["Accepted","Partially accepted"].includes(i.status)&&!i.bin).length,0)],["Signed GRNs",requests.filter(r=>r.inspection_id).length]].map(([name,count])=><div key={name}><small>{name}</small><strong>{count}</strong></div>)}</div>
    <section className="receiveQueue"><div className="bar"><h3>Receiving queue</h3><select value={filter} onChange={e=>setFilter(e.target.value)}><option>Active</option><option>All</option>{[...new Set(requests.map(r=>r.status))].map(s=><option key={s}>{s}</option>)}</select></div>
      {!visible.length?<div className="receiveEmpty"><Inbox/><b>No receiving requests in this view</b><span>Submitted requests and warehouse updates appear here.</span></div>:visible.map(row=><article className="requestCard" key={row.id}>
        <div className="requestHead"><div><b>{row.number}</b><small>{row.detail.customerInfo.name} · {row.warehouse} · {row.items.length} package(s)</small></div><span className={badge(row.status)}>{row.status}</span></div>
        <div className="requestMeta"><span>Submitted {fmt(row.created)} by {row.submitted_email===email?"you":row.submitted_email}</span>{row.detail.expectedArrival&&<span>Arrival {row.detail.expectedArrival}</span>}{row.inspection_id&&<span>Signed inspection saved</span>}</div>
        <div className="requestPackages">{row.items.map(item=><div className="requestPackage" key={item.package_id}><div><b>{item.package_id}</b><span>{item.expected.contents} · expected {item.expected_quantity} · {item.expected_weight} kg</span></div><span className={badge(item.status)}>{item.status}</span>{canStore&&["Accepted","Partially accepted"].includes(item.status)&&<button onClick={()=>onPutaway(row,item)}>{item.bin?"Move bin":"Put away"}</button>}</div>)}</div>
        {canVerify&&row.submitted_email!==email&&<div className="requestActions">{row.status==="Pending Warehouse Verification"&&<button onClick={()=>onArrive(row)}>Confirm arrival</button>}{["Pending Warehouse Verification","Arrived at Warehouse"].includes(row.status)&&<button className="primary" onClick={()=>onInspect(row)}>{row.status==="Arrived at Warehouse"?"Start inspection":"Inspect now"}</button>}{row.status==="Under Inspection"&&<button className="primary" onClick={()=>onVerify(row)}>Record actuals and sign</button>}{row.inspection_id&&<span>GRN generated · signed record retained</span>}</div>}
        {!canVerify&&row.status==="Pending Warehouse Verification"&&<div className="requestWait">Waiting for warehouse manager to confirm arrival.</div>}
      </article>)}
    </section>
  </section>;
}

function Scanner({ found }) {
  const [err, setErr] = state("");
  const latest=useRef(found);
  latest.current=found;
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
          if (off || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
          const scale=Math.min(1,1440/Math.max(video.videoWidth,video.videoHeight));
          c.width = Math.round(video.videoWidth*scale);
          c.height = Math.round(video.videoHeight*scale);
          ctx.drawImage(video, 0, 0);
          const hit = jsQR(
            ctx.getImageData(0, 0, c.width, c.height).data,
            c.width,
            c.height,
          );
          if (hit && hit.data.trim()) {
            clearInterval(task);
            stream?.getTracks().forEach(x=>x.stop());
            latest.current(hit.data);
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
      <p>Scan a package to review its details or record a check. Scan a bin to open the shelf.</p>
      <video id="scanner" playsInline muted autoPlay style={{ width: "100%",maxHeight:"40vh",display:err.startsWith("Camera unavailable")?"none":"block" }} />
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
              latest.current(code.data);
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
function journeyTime(seconds){
  const min=Math.max(1,Math.ceil(seconds/60));
  return min>=60?Math.floor(min/60)+" h "+min%60+" min":min+" min";
}
function arrival(seconds,stamp){
  return new Date(stamp+seconds*1000).toLocaleString(undefined,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",timeZoneName:"short"});
}
function MapboxCheck({firm}){
  const [status,setStatus]=state(""),[loading,wait]=state(false),[city,change]=state(0),[sample,setSample]=state<any>(null);
  return <div className="mapCheck">
    <select aria-label="Test city" value={city} disabled={loading} onChange={e=>{change(Number(e.target.value));setSample(null);setStatus("")}}>
      {["Dar es Salaam","London","New York","Tokyo","Sydney","São Paulo"].map((c,i)=><option value={i} key={c}>{c}</option>)}
    </select>
    <button disabled={loading} onClick={async()=>{
      wait(true);setSample(null);setStatus("");
      try{const check=await request(firm,{action:"CheckMaps",city});
        setSample({...check,stamp:Date.now()});
        setStatus("Directions · "+check.roadStatus+" / Street tiles · "+check.mapStatus)}
      catch{setStatus("Unable to check routing.")}
      finally{wait(false)}
    }}>{loading?"Checking…":"Test Mapbox"}</button>
    <p role="status">{status}</p>
    {sample&&<>
      {sample.route&&<p>{(sample.route.distance/1000).toFixed(1)} km · {journeyTime(sample.route.duration)} · ETA {arrival(sample.route.duration,sample.stamp)}</p>}
      <div className="routePanel testStreets"><MapboxTrackingMap view={sample}/></div>
    </>}
  </div>
}
function MapboxTrackingMap({view,gps=null,full=false,resize=null}){
  const host=useRef(null),runtime=useRef<any>(null),vehicleMarker=useRef<any>(null),routeKey=useRef("");
  const [failed,fail]=state(false),[ready,init]=state(false);
  const fit=()=>{
    const rt=runtime.current;if(!rt)return;
    const points=[...(view?.route?.geometry?.coordinates||[]),view?.a,view?.b,gps?[gps.lng,gps.lat]:null].filter(Boolean);
    if(points.length>1){const bounds=new rt.gl.LngLatBounds(points[0],points[0]);points.forEach(p=>bounds.extend(p));rt.map.fitBounds(bounds,{padding:55,maxZoom:13,duration:450})}
    else if(points.length)rt.map.easeTo({center:points[0],zoom:12,duration:450});
  };
  useEffect(()=>{
    let gone=false,instance:any;
    import("mapbox-gl").then(module=>{
      if(gone||!host.current)return;
      const gl=module.default||module;
      instance=new gl.Map({container:host.current,style:{version:8,sources:{osm:{type:"raster",tiles:["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],tileSize:256,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'},swahivo:{type:"raster",tiles:["/api/store?tile={z}/{x}/{y}"],tileSize:512,attribution:'© <a href="https://www.mapbox.com/about/maps/">Mapbox</a>'}},layers:[{id:"paper",type:"background",paint:{"background-color":"#f4f7f6"}},{id:"osm-raster",type:"raster",source:"osm","paint":{"raster-opacity":1}},{id:"swahivo-raster",type:"raster",source:"swahivo","paint":{"raster-opacity":1}}]},center:[39.25,-6.8],zoom:10,attributionControl:true,scrollZoom:false,logoPosition:"bottom-left"});
      runtime.current={map:instance,gl};
      instance.addControl(new gl.NavigationControl({showCompass:false}),"top-right");
      instance.on("load",()=>{
        if(gone)return;
        instance.addSource("delivery-route",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
        instance.addLayer({id:"route-shadow",type:"line",source:"delivery-route",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#ffffff","line-width":10,"line-opacity":0.9}});
        instance.addLayer({id:"route-main",type:"line",source:"delivery-route",layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#f97328","line-width":5}});
        instance.addSource("route-points",{type:"geojson",data:{type:"FeatureCollection",features:[]}});
        instance.addLayer({id:"route-points",type:"circle",source:"route-points",paint:{"circle-radius":7,"circle-color":["get","color"],"circle-stroke-color":"#fff","circle-stroke-width":3}});
        init(true);
      });
      let mapboxFailed=false,osmFailed=false;
      instance.on("error",event=>{
        if(!event?.error?.status||event.error.status<400)return;
        if(event.sourceId==="swahivo")mapboxFailed=true;
        if(event.sourceId==="osm")osmFailed=true;
        fail(mapboxFailed&&osmFailed);
      });
      instance.on("sourcedata",event=>{if(event.sourceId==="swahivo"||event.sourceId==="osm")fail(false)});
    }).catch(()=>fail(true));
    return ()=>{gone=true;try{instance?.remove()}catch{}runtime.current=null;vehicleMarker.current=null};
  },[]);
  useEffect(()=>{
    const rt=runtime.current;if(!ready||!rt?.map?.isStyleLoaded())return;
    const coords=view?.route?.geometry?.coordinates||[];
    const feature=coords.length?{type:"Feature",properties:{},geometry:view.route.geometry}:null;
    rt.map.getSource("delivery-route")?.setData({type:"FeatureCollection",features:feature?[feature]:[]});
    const points=[view?.a&&{type:"Feature",properties:{color:"#0b9e62"},geometry:{type:"Point",coordinates:view.a}},view?.b&&{type:"Feature",properties:{color:"#f0b647"},geometry:{type:"Point",coordinates:view.b}}].filter(Boolean);
    rt.map.getSource("route-points")?.setData({type:"FeatureCollection",features:points});
    const place=gps?[gps.lng,gps.lat]:view?.at?[view.at.lng,view.at.lat]:null;
    if(place){
      if(!vehicleMarker.current){const pin=document.createElement("div");pin.className="mapboxVehiclePin";pin.setAttribute("aria-label","Live vehicle location");pin.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7zM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>';vehicleMarker.current=new rt.gl.Marker({element:pin,anchor:"center"}).setLngLat(place).addTo(rt.map)}
      else vehicleMarker.current.setLngLat(place);
      if(gps)rt.map.easeTo({center:place,duration:600,essential:false});
    }
    const nextKey=JSON.stringify([coords,view?.a,view?.b]);
    if(nextKey!==routeKey.current){routeKey.current=nextKey;if(coords.length||view?.a||view?.b)fit()}
  },[ready,view?.route?.geometry,view?.a?.[0],view?.a?.[1],view?.b?.[0],view?.b?.[1],gps?.lat,gps?.lng,gps?.t]);
  return <div className="roadmap streetsFrame mapboxFrame">
    <div ref={host} className="mapboxHost" aria-label="Mapbox live vehicle tracking map"/>
    {failed&&<div className="tileError">Map tiles are unavailable. Check the Mapbox connection.</div>}
    {gps&&<div className="mapboxLiveBadge"><i/> Live vehicle · {new Date(gps.t).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</div>}
    <div className="mapButtons">
      {resize&&<button title={full?"Close enlarged map":"Enlarge route"} onClick={()=>resize(!full)}>{full?<Minimize/>:<Maximize/>}</button>}
      <button title="Zoom in" onClick={()=>runtime.current?.map.zoomIn()}><Plus/></button>
      <button title="Zoom out" onClick={()=>runtime.current?.map.zoomOut()}><Minus/></button>
      <button title="Fit route" onClick={fit}><Grid2X2/></button>
      {gps&&<button title="Center live vehicle" onClick={()=>runtime.current?.map.easeTo({center:[gps.lng,gps.lat],zoom:13})}><LocateFixed/></button>}
      {view?.b&&<button title="Destination" onClick={()=>runtime.current?.map.easeTo({center:view.b,zoom:13})}><MapPin/></button>}
    </div>
  </div>
}
function Streets({view,gps=null,full=false,resize=null}){
  const host=useRef(null),runtime=useRef<any>(null);
  const [ready,init]=state(false),[failed,fail]=state(false);
  useEffect(()=>{
    let gone=false;
    import("leaflet").then(module=>{
      if(gone||!host.current)return;
      const L=module.default||module;
      const map=L.map(host.current,{zoomControl:false,scrollWheelZoom:false,minZoom:1,maxZoom:20}).setView([10,15],2);
      map.attributionControl.setPrefix(false);
      const tiles=L.tileLayer("/api/store?tile={z}/{x}/{y}",{
        tileSize:512,zoomOffset:-1,maxZoom:20,attribution:'<a href="https://www.mapbox.com/about/maps/" target="_blank">© Mapbox</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> · <a href="https://www.mapbox.com/map-feedback/" target="_blank">Improve this map</a>'
      }).on("tileerror",()=>{if(!gone)fail(true)}).on("tileload",()=>{if(!gone)fail(false)}).addTo(map);
      const observer=new ResizeObserver(()=>map.invalidateSize());
      observer.observe(host.current);
      runtime.current={map,L,observer,lines:L.layerGroup().addTo(map),vehicle:L.layerGroup().addTo(map)};
      init(true);
    }).catch(()=>fail(true));
    return ()=>{gone=true;const rt=runtime.current;rt?.observer.disconnect();rt?.map.remove();runtime.current=null};
  },[]);
  const vehicle=gps?[gps.lng,gps.lat]:view?.a;
  function fit(point=null){
    const rt=runtime.current;
    if(!rt)return;
    if(point)return rt.map.setView([point[1],point[0]],15);
    const pts=[vehicle,view?.b].filter(Boolean).map(p=>[p[1],p[0]]);
    if(!pts.length)return rt.map.setView([10,15],2);
    const bounds=rt.L.latLngBounds(pts);
    if(rt.path)bounds.extend(rt.path.getBounds());
    rt.map.fitBounds(bounds,{padding:[36,36],maxZoom:15,animate:false});
  }
  useEffect(()=>{
    const rt=runtime.current;
    if(!ready||!rt)return;
    const {L,lines}=rt;
    lines.clearLayers();rt.path=null;
    if(view?.route?.geometry){
      rt.path=L.geoJSON(view.route.geometry,{style:{color:"#286ba9",weight:5,opacity:.92}}).addTo(lines);
    }
    if(view?.b)L.circleMarker([view.b[1],view.b[0]],{radius:8,color:"white",weight:3,fillColor:"#078336",fillOpacity:1}).addTo(lines).bindTooltip("Destination");
    if(!rt.fitted&&(view?.a||view?.b)){fit();rt.fitted=true}
  },[ready,view]);
  useEffect(()=>{
    const rt=runtime.current;
    if(!ready||!rt)return;
    rt.vehicle.clearLayers();
    if(!vehicle)return;
    const pos=[vehicle[1],vehicle[0]];
    const icon=rt.L.divIcon({className:gps?"vanPin":"pickupPin",iconSize:gps?[20,36]:[16,16]});
    rt.L.marker(pos,{icon}).addTo(rt.vehicle).bindTooltip(gps?"Vehicle · "+fmt(gps.t):"Pickup");
    if(gps&&!rt.map.getBounds().contains(pos))rt.map.panTo(pos);
  },[ready,vehicle?.[0],vehicle?.[1],gps?.t]);
  return <div className="roadmap streetsFrame">
    <div ref={host} className="streets" aria-label="Interactive street map"/>
    {failed&&<div className="tileError">Map unavailable. Check your connection.</div>}
    <div className="mapButtons">
      {resize&&<button title={full?"Close enlarged map":"Enlarge route"} onClick={()=>resize(!full)}>{full?<Minimize/>:<Maximize/>}</button>}
      <button title="Zoom in" onClick={()=>runtime.current?.map.zoomIn()}><Plus/></button>
      <button title="Zoom out" onClick={()=>runtime.current?.map.zoomOut()}><Minus/></button>
      <button title="Fit route" onClick={()=>fit()}><Grid2X2/></button>
      {vehicle&&<button title={gps?"Vehicle":"Pickup"} onClick={()=>fit(vehicle)}><LocateFixed/></button>}
      {view?.b&&<button title="Destination" onClick={()=>fit(view.b)}><MapPin/></button>}
    </div>
  </div>
}
function OnDemandMap(props){
  const [shown,toggle]=state(false);
  return <><button onClick={()=>toggle(!shown)}>{shown?"Hide map":"View on map"}</button>{shown&&<Geo {...props}/>}</>
}
function WorldMap({message,firm}){
  const [view,setView]=state<any>(null),[note,setNote]=state(""),[busy,wait]=state(false);
  return <div className="routePanel globalMap">
    <MapboxTrackingMap key={JSON.stringify(view)} view={view}/>
    <div className="mapReadout"><span>{note||message}</span>
      <form className="mapLinks" onSubmit={async e=>{
        e.preventDefault();
        const place=String(new FormData(e.currentTarget).get("location")).trim();
        if(!place||busy)return;
        wait(true);
        try{const {point}=await request(firm,{action:"FindPlace",place});setView({a:point});setNote("Location preview · "+place)}
        catch(e){setNote(e.message)}finally{wait(false)}
      }}>
        <input aria-label="Explore a location" name="location" required maxLength={240} placeholder="City, address or coordinates"/><button disabled={busy} type="submit">{busy?"Finding…":"Find"}</button>
      </form>
    </div>
  </div>
}
function Geo({firm,id,gps,from,to,large=false,onTime=null}){
  return <RouteView key={JSON.stringify([firm,id,from,to])} {...{firm,id,gps,from,to,large,onTime}}/>;
}
function RouteView({firm,id,gps,from,to,large,onTime}){
  const [full,resize]=state(false);
  const [view,setView]=state<any>(null),[loading,wait]=state(false),[refresh,again]=state(0);
  const last=useRef(0),latest=useRef(gps);latest.current=gps;
  const start=gps?gps.lat+","+gps.lng:from;
  useEffect(()=>{
    if(!id||(!start&&!to))return;
    let off=false;
    const load=async()=>{
      wait(true);
      last.current=Date.now();
      const at=latest.current;
      try{
        const result=await request(firm,{action:"ShipmentMap",id});
        if(!off){setView({...result,at:result.position||at,stamp:Date.now()});onTime?.(result.route?.duration||0)}
      }catch{if(!off){setView({at});onTime?.(0)}}
      finally{if(!off)wait(false)}
    };
    const timer=setTimeout(load,300);
    return ()=>{off=true;clearTimeout(timer)};
  },[refresh,!!gps]);
  useEffect(()=>{
    if(!gps||!view||!view.at || (gps.lat===view.at.lat&&gps.lng===view.at.lng))return;
    const timer=setTimeout(()=>again(x=>x+1),Math.max(0,last.current+60000-Date.now()));
    return ()=>clearTimeout(timer);
  },[gps?.lat,gps?.lng,view]);
  useEffect(()=>{
    if(!full)return;
    const close=e=>{if(e.key==="Escape")resize(false)};
    window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);
  },[full]);
  if(large&&(!start&&!to))return <WorldMap firm={firm} message="No route assigned. Open Details to assign a driver and route."/>;
  if(!id||(!start&&!to))return <div className="mapBlank"><MapPin/><b>{id?"Route not set":"No active journey"}</b><span>{id?"Add an origin or destination to see the map.":"Select a shipment with a route to view its location."}</span></div>;
  const route=view?.route;
  return <div className={"routePanel globalMap"+(full?" fullscreen":"")}>
    <MapboxTrackingMap {...{view,gps,full,resize}}/>
    <div className="mapReadout">
      <div><b>{gps?(Date.now()-gps.t<90000?"Live GPS":"Last GPS")+" · "+fmt(gps.t):"Planned route · No GPS shared"}</b>
      <small>{loading?"Updating route…":route?(route.distance/1000).toFixed(1)+" km · "+journeyTime(route.duration)+" · ETA "+arrival(route.duration,view.stamp):!start||!to?"Both endpoints are required for an ETA.":"No road estimate. Check pickup and delivery addresses."}</small></div>
      <button disabled={loading} onClick={()=>again(n=>n+1)}>Refresh route</button>
    </div>
  </div>
}
function DashboardOverview({role,firm,account,data,moving,delivered,pending,vehicles,directory=[],route,open}){
  const operational=!['Accountant','Company Admin','Super Admin','Viewer','Customer Service'].includes(role);
  const selected=moving[0]||data.find(a=>a.d?.from&&a.d?.to)||data[0];
  const rows=data.slice(0,5);
  const statuses=[
    ['Delivered',delivered.length,'#f97328'],
    ['In transit',moving.length,'#3473f6'],
    ['Pending',pending.length,'#eeb544'],
  ];
  const denom=Math.max(1,statuses.reduce((sum,x)=>sum+x[1],0));
  const statusFill=`conic-gradient(${statuses.map((x,i)=>`${x[2]} ${statuses.slice(0,i).reduce((n,s)=>n+s[1],0)/denom*100}% ${statuses.slice(0,i+1).reduce((n,s)=>n+s[1],0)/denom*100}%`).join(',')})`;
  const groups=new globalThis.Map();
  data.forEach(a=>{const key=a.d?.from&&a.d?.to?`${a.d.from} → ${a.d.to}`:(a.status||'Other');groups.set(key,(groups.get(key)||0)+1)});
  const routes=[...groups.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const members=role==='Company Admin'?(account.members||[]).slice(0,5):[];
  const businesses=role==='Super Admin'?directory.slice(0,5):[];
  const panelTitle=role==='Company Admin'?'Team members':role==='Super Admin'?'New businesses':role==='Accountant'?'Recent invoices':role==='Customer Service'?'Open requests':role==='Customer'?'My shipments':'Recent shipments';
  const targetPage=role==='Accountant'?18:role==='Customer Service'?24:role==='Company Admin'?9:role==='Super Admin'?8:2;
  return <section className="roleOverview">
    <div className="roleOverviewTop">
      <section className="rolePanel roleMapPanel">
        <div className="rolePanelHead"><div><h3>{operational?'Live fleet tracking':role==='Super Admin'?'Subscription revenue':role==='Company Admin'?'Staff activity':role==='Accountant'?'Invoice activity':role==='Customer Service'?'Request activity':'Shipment status'}</h3><small>{operational?'Current routes and vehicle locations':'Workspace activity for the selected period'}</small></div>
          <button onClick={()=>route(operational?27:targetPage)}>{operational?'Full map':'View all'} <ArrowRight/></button>
        </div>
        {operational ? selected ? <Geo firm={firm} id={selected.id} gps={selected.d?.gps} from={selected.d?.from} to={selected.d?.to} large/> : <div className="roleMapEmpty"><Map/><b>No active route yet</b><span>Create or select a shipment to see live tracking.</span><button className="primary" onClick={()=>route(2)}>Open shipments</button></div> :
          <div className="roleBars" aria-label="Shipment status summary">{statuses.map(([name,value,color])=><div className="roleBarCol" key={name}><b>{value}</b><i style={{height:`${Math.max(8,Number(value)/denom*100)}%`,background:String(color)}}/><small>{name}</small></div>)}</div>}
      </section>
      <section className="rolePanel roleRecentPanel">
        <div className="rolePanelHead"><h3>{panelTitle}</h3><button onClick={()=>route(targetPage)}>View all <ArrowRight/></button></div>
        {members.length ? <div className="roleRecentList">{members.map((member,i)=><div className="roleRecentItem" key={member.email||i}><span className="roleRowIcon"><Users/></span><span><b>{member.name||member.email}</b><small>{member.role||'Team member'}</small></span><em className="statusGood">{member.status||'Active'}</em></div>)}</div> : businesses.length ? <div className="roleRecentList">{businesses.map((business,i)=><div className="roleRecentItem" key={business.id||i}><span className="roleRowIcon"><Building2/></span><span><b>{business.name}</b><small>{business.kind||business.plan||'Workspace'}</small></span><em className="statusGood">{business.state||'Active'}</em></div>)}</div> : <div className="roleRecentList">{rows.map((item,i)=><button className="roleRecentItem" key={item.id||i} onClick={()=>open('Package details',item)}><span className="roleRowIcon"><Package/></span><span><b>{item.id||'Shipment'}</b><small>{item.customer||item.product||'Workspace package'} · {item.d?.from||item.status}</small></span><em className={item.status==='Delivered'?'statusGood':item.status==='Dispatched'?'statusBlue':'statusWarm'}>{item.status||'Registered'}</em></button>)}{!rows.length&&<p className="empty">No recent activity to show.</p>}</div>}
      </section>
    </div>
    <div className="roleOverviewBottom">
      <section className="rolePanel roleStatusPanel"><div className="rolePanelHead"><h3>{role==='Branch Manager'||role.includes('Warehouse')?'Storage capacity':'Shipment status'}</h3><button onClick={()=>route(role.includes('Warehouse')||role==='Branch Manager'?1:2)}>Details <ArrowRight/></button></div>
        <div className="roleStatusBody"><div className="roleDonut" style={{background:statusFill}}><b>{data.length}<small>Shipments</small></b></div><div className="roleLegend">{statuses.map(([name,value,color])=><div key={name}><i style={{background:String(color)}}/><span>{name}</span><b>{Math.round(Number(value)/denom*100)}%</b></div>)}</div></div>
      </section>
      <section className="rolePanel roleTrendPanel"><div className="rolePanelHead"><h3>{role==='Company Admin'?'Daily sign-ins':role==='Accountant'?'Payments this week':'Deliveries this week'}</h3><span className="periodPill">Last 7 days</span></div>
        <div className="roleTrendBars">{['Thu','Fri','Sat','Sun','Mon','Tue','Wed'].map((day,i)=>{const value=data.filter(a=>new Date(a.created||Date.now()).getDay()===((i+4)%7)).length;return <div key={day}><i style={{height:`${Math.max(5,Math.min(100,value*19+10))}%`}}/><small>{day}</small></div>})}</div>
      </section>
      <section className="rolePanel roleRoutesPanel"><div className="rolePanelHead"><h3>{role==='Company Admin'?'Staff distribution':role==='Super Admin'?'Revenue by region':'Top routes'}</h3><button onClick={()=>route(targetPage)}>Details <ArrowRight/></button></div>
        {routes.length?routes.map(([name,value],i)=><div className="roleRoute" key={name}><span><label>{name}</label><b>{Math.round(value/Math.max(1,data.length)*100)}%</b></span><i><s style={{width:`${Math.max(12,value/Math.max(...routes.map(r=>r[1]))*100)}%`}}/></i></div>):<p className="empty">Route totals appear as shipments are created.</p>}
      </section>
    </div>
  </section>;
}
function DeliveryTracking({firm,data,open,watch,track,canShare}){
  const groups=["Pending","Transit","Delivered"];
  const stage=p=>p.status==="Delivered"?2:p.status==="Dispatched"?1:0;
  const [tab,choose]=state(data.some(a=>stage(a)===1)?1:data.some(a=>stage(a)===0)?0:2);
  const [term,search]=state(""),[selected,select]=state(""),[panel,show]=state(0),[eta,time]=state<any>({});
  const rows=data.filter(a=>[a.id,a.customer,a.d?.from,a.d?.to,a.d?.vehicle,a.d?.driver].join(" ").toLowerCase().includes(term.trim().toLowerCase()));
  const filtered=rows.filter(a=>stage(a)===tab);
  const active=filtered.find(a=>a.id===selected)||filtered[0];
  const d=active?.d||{};
  const upcoming=data.filter(a=>a.id!==active?.id&&stage(a)===0&&d.driver&&a.d?.driver===d.driver);
  return <section className="deliveryBoard">
    <div className="dispatchList">
      <h2>Tracking Delivery</h2>
      <div className="tripTabs">{groups.map((name,i)=><button key={i} aria-pressed={i===tab} onClick={()=>{choose(i);select("");show(0)}}>{name} <small>{rows.filter(a=>stage(a)===i).length}</small></button>)}</div>
      <label className="tripSearch"><Search/><input type="search" aria-label="Find a delivery" value={term} onChange={e=>search(e.target.value)} placeholder="Search name, ID, address or vehicle"/></label>
      <div className="tripScroll">
        {filtered.map(a=><button className="tripCard" aria-pressed={active===a} key={a.id} onClick={()=>{select(a.id);show(0)}}>
          <span className="tripTop"><b><Package/> #{a.id}</b><span><Clock3/>{tab===1&&eta[a.id]?journeyTime(eta[a.id])+" away":tab!==2&&a.d?.eta?a.d.eta:a.status}</span></span>
          <span className={"tripPath step"+tab}><i/><s/><Truck/><s/><i/></span>
          <span className="tripEnds"><span><small>Pickup address</small>{a.d?.from||"Not set"}</span><span><small>Delivery address</small>{a.d?.to||"Not set"}</span></span>
          <span className="tripCustomer"><i>{a.customer?.[0]?.toUpperCase()}</i><span>{a.customer}<small>Customer</small></span><ArrowRight/></span>
        </button>)}
        {!filtered.length&&<p className="empty">No matching {tab===1?"in-transit":groups[tab].toLowerCase()} deliveries.</p>}
      </div>
    </div>
    <div className="dispatchMap">
      {active?<><Geo firm={firm} id={active.id} gps={d.gps} from={d.from} to={d.to} large onTime={seconds=>time(prev=>({...prev,[active.id]:seconds}))}/>
        <section className="tripInfo">
          <div className="tripTop"><b><Truck/>{d.vehicle||"Vehicle unassigned"}</b><button className="link" onClick={()=>open("Package details",active)}>Details</button></div>
          <small>{active.id} · {active.customer}</small>
          {tab===1&&canShare&&<button className="tripShare" disabled={!!watch&&watch!==active.id} onClick={()=>track(watch?"":active.id)}><LocateFixed/>{watch===active.id?"Stop sharing GPS":watch?"Sharing on another trip":"Share this device’s GPS"}</button>}
          {d.driver&&<a href={"mailto:"+encodeURIComponent(d.driver)}>{d.driver}</a>}
          <div className="tripTabs">{["Activity","Upcoming trips"].map((s,i)=><button key={s} aria-pressed={panel===i} onClick={()=>show(panel===i?-1:i)}>{s}</button>)}</div>
          <div className="tripEvents" hidden={panel===-1}>{panel===0?JSON.parse(active.history).slice().reverse().map((h,i)=><div key={i}>{h.label}<small>{fmt(h.t)}</small></div>):upcoming.length?upcoming.map(a=><button className="link" key={a.id} onClick={()=>{search("");choose(0);select(a.id);show(0)}}>{a.id} · {a.d?.to||a.customer}</button>):<small>No upcoming trips assigned.</small>}</div>
        </section></>:<WorldMap firm={firm} message="Select a delivery to view its route."/>}
    </div>
  </section>
}
function dashboardName(a,session){
  return (session.admin && a.id==="main"?"Super Admin":a.role==="Owner"?a.kind:a.role)+" dashboard";
}
function dashboardGreeting(email,fallback="Customer"){
  const hour=Number(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hourCycle:"h23",timeZone:"Africa/Dar_es_Salaam"}).format(new Date()));
  const time=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
  const name=String(email||"").split("@")[0].replace(/[._-]+/g," ").replace(/\b\w/g,letter=>letter.toUpperCase()).trim()||fallback;
  return time+", "+name;
}
function ProviderAccess({session,load}){
  const [kind,setKind]=state("Agent"),[name,setName]=state(""),[plan,setPlan]=state("Free");
  const [code,setCode]=state(""),[problem,warn]=state(""),[message,say]=state(""),[busy,wait]=state(false);
  const application=session.providerApplication;
  const licenses=session.providerAccounts||[];
  const active=licenses.find(item=>item.active);
  const expired=licenses.find(item=>!item.active);
  useEffect(()=>{
    if(expired){setKind(expired.kind);setName(expired.name);setPlan(expired.plan);}
  },[expired?.id]);
  async function apply(e){
    e.preventDefault();wait(true);warn("");say("");
    try{
      await request("",{auth:"provider_request",kind,name,plan,providerFirm:expired?.id||""});
      await load();say("Request sent. The administrator will issue your code manually after payment or Free plan approval.");
    }catch(e){warn(e.message)}finally{wait(false)}
  }
  async function activate(e){
    e.preventDefault();wait(true);warn("");say("");
    try{await request("",{auth:"provider_activate",code});setCode("");await load();}
    catch(e){warn(e.message)}finally{wait(false)}
  }
  async function replaceCode(){
    wait(true);warn("");say("");
    try{await request("",{auth:"provider_request",kind:application.kind,name:application.name,plan:application.plan,providerFirm:application.providerFirm||""});await load();}
    catch(e){warn(e.message)}finally{wait(false)}
  }
  return <section className="pad manage providerAccess">
    <h3>Company or Agent access</h3>
    {active?<>
      <p>{active.name} · {active.kind} · {active.plan} plan</p>
      <p>Annual access is active until {date(active.activationUntil)}. Plan shipment limits still reset monthly.</p>
    </>:application?<>
      <p>{application.kind} · {application.plan} plan · {application.name}</p>
      {application.status==="pending"&&<p>Your request is waiting for manual code issuance after payment or Free plan approval.</p>}
      {application.status==="issued"&&<form className="providerCodeForm" onSubmit={activate}>
        <p>Your activation code is ready. Access starts for one year when the code is redeemed.</p>
        <label>Activation code<input required autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} maxLength={100}/></label>
        <button className="primary" disabled={busy}>{busy?"Activating…":"Activate provider access"}</button>
      </form>}
      {application.status==="expired"&&<><p>This code expired before activation. Request a replacement code from the administrator.</p><button disabled={busy} onClick={replaceCode}>{busy?"Sending…":"Request replacement code"}</button></>}
    </>:<>
      {expired&&<p>Your {expired.kind} access ended on {date(expired.activationUntil)}. Request a renewal code for this workspace.</p>}
      {!expired&&<p>Choose Agent for the Free plan, which allows 3 shipments each month. Company access requires a paid plan. Provider access lasts one year from activation; paid plans need payment confirmation and all activation codes are issued manually.</p>}
      <form onSubmit={apply}>
        <label>Provider type<select value={kind} disabled={!!expired} onChange={e=>setKind(e.target.value)}>
          <option value="Agent">Agent</option>
          <option value="Company" disabled={plan==="Free"}>Company{plan==="Free"?" · 🔒 Paid plan required":""}</option>
        </select>{plan==="Free"&&<small className="providerAccessLock"><LockKeyhole aria-hidden="true"/> Company access unlocks with a paid plan.</small>}</label>
        <label>{kind==="Company"?"Company name":"Agent name"}<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>Plan<select value={plan} onChange={e=>{const next=e.target.value;setPlan(next);if(next==="Free"&&kind==="Company")setKind("Agent")}}>
          {Object.entries(plans).map(([name,terms])=><option key={name} value={name} disabled={kind==="Company"&&name==="Free"}>{name==="Enterprise"?"Enterprise · custom annual quote":name==="Free"?"Free · 3 shipments / month · Agent only":money(terms.price*12)+" / year · "+terms.cap+" shipments / month"}</option>)}
        </select></label>
        <button className="primary" disabled={busy}>{busy?"Sending…":expired?"Request annual renewal code":"Apply for provider access"}</button>
      </form>
    </>}
    {message&&<p role="status">{message}</p>}{problem&&<p role="alert">{problem}</p>}
  </section>
}
function portalStatus(status){
  const value=String(status||"").toLowerCase();
  if(value.includes("deliver"))return "delivered";
  if(value.includes("transit")||value.includes("dispatch")||value.includes("route"))return "transit";
  if(value.includes("exception")||value.includes("fail")||value.includes("issue"))return "exception";
  if(value.includes("pending")||value.includes("pickup")||value.includes("awaiting")||value.includes("putaway"))return "pending";
  return "other";
}
function portalPendingPickup(status){
  return /pending pickup|awaiting pickup|awaiting collection|pickup pending|ready for pickup/i.test(String(status||""));
}
function PortalStatus({status}){
  return <span className={"portalStatus portalStatus-"+portalStatus(status)}><i/>{status||"Awaiting update"}</span>;
}
function PortalSparkline({values,color,label}){
  const peak=Math.max(1,...values),step=180/Math.max(1,values.length-1);
  const points=values.map((value,index)=>(index*step)+","+(32-(value/peak)*23)).join(" ");
  return <svg className="portalSparkline" viewBox="0 0 180 38" role="img" aria-label={label}>
    <polygon points={"0,36 "+points+" 180,36"} fill={color} opacity=".1"/>
    <polyline points={points} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
    {values.map((value,index)=><circle key={index} cx={index*step} cy={32-(value/peak)*23} r="2.5" fill={color}/>)}
  </svg>;
}
function PortalLineChart({values,days}){
  const peak=Math.max(1,...values),step=390/Math.max(1,values.length-1);
  const points=values.map((value,index)=>(36+index*step)+","+(137-(value/peak)*94)).join(" ");
  const area="36,137 "+points+" 426,137";
  return <svg className="portalLineChart" viewBox="0 0 460 180" preserveAspectRatio="none" role="img" aria-label={"Delivered shipments over the last "+days+" days"}>
    {[0,1,2,3].map(index=><g key={index}>
      <path d={"M36 "+(34+index*34)+" H426"} stroke="#e6e9ed" strokeWidth="1"/>
      <text x="0" y={38+index*34}>{Math.round(peak*(3-index)/3)}</text>
    </g>)}
    <polygon points={area} fill="#f97328" opacity=".1"/>
    <polyline points={points} fill="none" stroke="#f97328" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    {values.map((value,index)=><circle key={index} cx={36+index*step} cy={137-(value/peak)*94} r="3.2" fill="#fff" stroke="#f97328" strokeWidth="2.5"/>)}
    {values.map((value,index)=>{
      const pointDate=new Date(Date.now()-((values.length-1-index)*days/7)*86400000);
      return <text className="portalXAxisLabel" key={index} x={36+index*step} y="168" textAnchor="middle">{pointDate.toLocaleDateString("en-GB",{weekday:"short"})}</text>;
    })}
  </svg>;
}
function Portal({ session, back, load, enter }) {
  const [panel,selectPanel]=state(0),[drawer,showDrawer]=state(false);
  const [msg,say]=state(""),[term,search]=state(""),[joinBusy,setJoinBusy]=state(false);
  const [rangeDays,setRangeDays]=state(7),[trackingId,setTrackingId]=state("");
  const searchRef=useRef(null);
  const shipments=Array.isArray(session.mine)?session.mine:[];
  const providers=Array.isArray(session.providers)?session.providers:[];
  const requests=Array.isArray(session.requests)?session.requests:[];
  const dayMs=86400000,now=Date.now();
  const historyEvents=shipments.flatMap(item=>(Array.isArray(item.history)?item.history:[]).map((event,index)=>({
    event,item,index,t:Number(event.t||item.created||0)
  })));
  const metricMatches=(key,entry)=>{
    const label=String(entry.event?.label||"").toLowerCase();
    if(key==="total")return entry.index===0;
    if(key==="transit")return /dispatch|transit|route|out for delivery/.test(label);
    if(key==="delivered")return /deliver/.test(label);
    if(key==="pending")return entry.index===0&&portalPendingPickup(entry.item.status)||/pending pickup|awaiting pickup|awaiting collection|pickup pending|ready for pickup/.test(label);
    return false;
  };
  const countPeriod=(key,offsetDays,periodDays)=>{
    const end=now-offsetDays*dayMs,start=end-periodDays*dayMs;
    if(key==="total")return shipments.filter(item=>Number(item.created||0)>=start&&Number(item.created||0)<end).length;
    return historyEvents.filter(entry=>entry.t>=start&&entry.t<end&&metricMatches(key,entry)).length;
  };
  const metricSeries=key=>Array.from({length:7},(_,index)=>countPeriod(key,(6-index)*(rangeDays/7),rangeDays/7));
  const metricSummary=key=>{
    const current=countPeriod(key,0,rangeDays),previous=countPeriod(key,rangeDays,rangeDays);
    if(!current&&!previous)return "No recent activity";
    if(!previous)return current+" update"+(current===1?"":"s")+" in this period";
    const change=Math.round(((current-previous)/previous)*100);
    return (change>0?"↑ ":change<0?"↓ ":"")+Math.abs(change)+"% vs prior "+rangeDays+" days";
  };
  const matchShipment=item=>{
    const query=term.trim().toLowerCase();
    return !query||[item.id,item.product,item.status,item.detail?.from,item.detail?.to].some(value=>String(value||"").toLowerCase().includes(query));
  };
  const visibleShipments=shipments.filter(matchShipment);
  const delivered=shipments.filter(item=>portalStatus(item.status)==="delivered");
  const inTransit=shipments.filter(item=>portalStatus(item.status)==="transit");
  const pending=shipments.filter(item=>portalStatus(item.status)==="pending");
  const pendingPickup=shipments.filter(item=>portalPendingPickup(item.status));
  const activeShipment=shipments.find(item=>portalStatus(item.status)!=="delivered")||shipments[0];
  const trackKey=item=>item?item.firm+"|"+item.id:"";
  const trackedShipment=shipments.find(item=>trackKey(item)===trackingId)||activeShipment;
  const userName=String(session.email||"Customer").split("@")[0].replace(/[._-]+/g," ").replace(/\b\w/g,letter=>letter.toUpperCase());
  const initials=userName.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"CU";
  const providerLabel=providers.length===1?providers[0].name:providers.length?providers.length+" providers":"Your shipments";
  const todayLabel=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const shipmentSummary=`${inTransit.length} shipment${inTransit.length===1?"":"s"} on the way · ${pendingPickup.length} awaiting pickup`;
  const activity=[...historyEvents].sort((a,b)=>b.t-a.t).slice(0,30);
  const destinations=new globalThis.Map();
  shipments.forEach(item=>{const name=String(item.detail?.to||"").trim();if(name)destinations.set(name,(destinations.get(name)||0)+1)});
  const destinationRows=[...destinations.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const donutSegments=[
    ["Delivered",delivered.length,"#f97328"],
    ["In transit",inTransit.length,"#356df3"],
    ["Pending",pending.length,"#eeb544"],
    ["Other",Math.max(0,shipments.length-delivered.length-inTransit.length-pending.length),"#343b46"],
  ];
  let donutPosition=0;
  const donutStops=donutSegments.map(([name,count,color])=>{
    const start=donutPosition;donutPosition+=count/Math.max(1,shipments.length)*100;
    return color+" "+start+"% "+donutPosition+"%";
  }).join(",");
  const dateLabel=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
  const navItems=[
    ["My shipments",1,Package],
    ["Live tracking",5,Map],
    ["Service requests",3,Truck],
    ["Documents",6,ReceiptText],
  ];
  const headings=["Customer Dashboard","My shipments","Settings","Service requests","Dashboard view","Live tracking","Documents","Notifications"];
  const select=(next)=>{selectPanel(next);showDrawer(false)};
  useEffect(()=>{
    const handleKey=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();searchRef.current?.focus()}};
    window.addEventListener("keydown",handleKey);
    const timer=setInterval(()=>load(),9000);
    return ()=>{window.removeEventListener("keydown",handleKey);clearInterval(timer)};
  },[]);
  async function join(invite){
    if(joinBusy)return;
    setJoinBusy(true);say("");
    try{await request(invite.id,{action:"Join",id:invite.id});await load()}
    catch(e){say(e.message)}finally{setJoinBusy(false)}
  }
  const metrics=[
    ["My shipments",shipments.length,Package,"total","#f97328","All shipments linked to your account"],
    ["In transit",inTransit.length,Truck,"transit","#356df3","Currently on the move"],
    ["Delivered",delivered.length,CheckCircle,"delivered","#109c61","Marked as delivered"],
    ["Pending pickup",pendingPickup.length,Clock3,"pending","#f97328","Awaiting collection"],
  ];
  return <div className="customerPortal">
    <aside className={"customerPortalSidebar"+(drawer?" isOpen":"")} aria-label="Customer navigation">
      <div className="portalBrand"><Brand/></div>
      <button className={"portalNavLink"+(panel===0?" isActive":"")} onClick={()=>select(0)}><LayoutDashboard/><span>Dashboard</span></button>
      <div className="portalNavLabel">Workspace</div>
      {navItems.map(([name,target,Icon])=><button key={name} className={"portalNavLink"+(panel===target?" isActive":"")} onClick={()=>select(target)}><Icon/><span>{name}</span>{name==="My shipments"&&shipments.length>0&&<small>{shipments.length}</small>}</button>)}
      <div className="portalSidebarSpacer"/>
      <button className={"portalNavLink portalSidebarAction"+(panel===7?" isActive":"")} onClick={()=>select(7)}><Bell/><span>Notifications</span>{activity.length>0&&<small>{Math.min(activity.length,99)}</small>}</button>
      <button className={"portalNavLink portalSidebarAction"+(panel===2?" isActive":"")} onClick={()=>select(2)}><Settings2/><span>Settings</span></button>
      <button className="portalSidebarAction" onClick={signOut}><ArrowRight/><span>Sign out</span></button>
    </aside>
    {drawer&&<button aria-label="Close navigation" className="customerPortalShade" onClick={()=>showDrawer(false)}/>}
    <main className="customerPortalMain">
      <div className="portalTopbar">
        <div className="portalTitleGroup">
          <button className="portalMobileMenu" aria-label="Open navigation" onClick={()=>showDrawer(true)}><Menu/></button>
          <div><h1>{panel===0?dashboardGreeting(session.email,"Customer"):headings[panel]||"Customer dashboard"}</h1><p>{panel===0?shipmentSummary:<>{providerLabel}<span>/</span>{todayLabel}</>}</p></div>
        </div>
        <div className="portalToolbar">
          <label className="portalSearch"><Search/><input ref={searchRef} type="search" aria-label="Search shipments" placeholder="Search across workspace..." value={term} onChange={event=>search(event.target.value)}/><kbd>⌘ K</kbd></label>
          <button className="portalIconButton" aria-label="Notifications" onClick={()=>select(7)}><Bell/>{activity.length>0&&<i/>}</button>
          {panel===0&&<label className="portalPeriod"><Clock3/><select aria-label="Dashboard date range" value={rangeDays} onChange={event=>setRangeDays(Number(event.target.value))}><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={30}>Last 30 days</option></select><ChevronDown/></label>}
          <button className="portalRequestButton" onClick={()=>select(3)}><Plus/>Request service</button>
        </div>
      </div>
      {panel===0&&<div className="portalDashboard">
        <div className="portalMetricGrid">
          {metrics.map(([label,value,Icon,key,color,note])=><button className="portalMetricCard" key={label} onClick={()=>select(key==="total"?1:key==="pending"?3:1)}>
            <span className="portalMetricTop"><span>{label}</span><Icon/></span>
            <strong>{value}</strong>
            <span className="portalMetricNote">{metricSummary(key)}</span>
            <PortalSparkline values={metricSeries(key)} color={color} label={label+" activity trend"}/>
            <span className="portalMetricCaption">{note}</span>
          </button>)}
        </div>
        <div className="portalOverviewGrid">
          <section className="portalCard portalMapCard">
            <div className="portalCardHeader">
              <div className="portalCardHeading"><i className="portalLiveDot"/><div><h2>{activeShipment?"Track "+activeShipment.id:"Live shipment tracking"}</h2><p>{activeShipment?[activeShipment.detail?.from,activeShipment.detail?.to].filter(Boolean).join(" → ")||activeShipment.product:"Your active shipment route"}</p></div></div>
              <button className="portalOutlineButton" onClick={()=>select(5)}>Full map<ArrowRight/></button>
            </div>
            <div className="portalMapFrame">
              {activeShipment?<Geo firm={activeShipment.firm} id={activeShipment.id} gps={activeShipment.detail?.gps} from={activeShipment.detail?.from} to={activeShipment.detail?.to}/>:<div className="portalMapEmpty"><MapPin/><b>No shipments to track yet</b><span>Shipment routes will appear here when they are linked to your account.</span><button onClick={()=>select(1)}>View my shipments<ArrowRight/></button></div>}
            </div>
          </section>
          <section className="portalCard portalRecentCard">
            <div className="portalCardHeader"><h2>My shipments</h2><button className="portalTextButton" onClick={()=>select(1)}>View all<ArrowRight/></button></div>
            <div className="portalRecentList">
              {visibleShipments.slice(0,5).map(item=><button className="portalRecentShipment" key={item.firm+"|"+item.id} onClick={()=>{search(item.id);select(1)}}>
                <span className={"portalShipmentIcon portalShipmentIcon-"+portalStatus(item.status)}><Package/></span>
                <span className="portalShipmentCopy"><b>{item.id}</b><small>{item.product||"Shipment"}</small></span>
                <PortalStatus status={item.status}/>
              </button>)}
              {!visibleShipments.length&&<div className="portalEmptyState"><Package/><b>{shipments.length?"No matching shipments":"No shipments yet"}</b><span>{shipments.length?"Try another ID or destination.":"Shipments linked to your account will appear here."}</span></div>}
            </div>
          </section>
        </div>
        <div className="portalAnalyticsGrid">
          <section className="portalCard portalAnalyticsCard">
            <div className="portalCardHeader"><div><h2>My shipments</h2><p>Status breakdown</p></div><select className="portalCompactSelect" value={rangeDays} onChange={event=>setRangeDays(Number(event.target.value))} aria-label="Shipment status date range"><option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option></select></div>
            <div className="portalDonutLayout">
              <div className="portalDonut" role="img" aria-label={shipments.length+" shipments by status"} style={{background:shipments.length?"conic-gradient("+donutStops+")":"#e8ebef"}}><div><b>{shipments.length}</b><span>Shipments</span></div></div>
              <div className="portalLegend">{donutSegments.filter(segment=>segment[0]!=="Other"||segment[1]>0).map(([name,count,color])=><div key={name}><i style={{background:color}}/><span>{name}</span><b>{shipments.length?((count/shipments.length)*100).toFixed(1):"0.0"}%</b></div>)}</div>
            </div>
          </section>
          <section className="portalCard portalAnalyticsCard">
            <div className="portalCardHeader"><div><h2>Delivery history</h2><p>Completed deliveries over time</p></div><select className="portalCompactSelect" value={rangeDays} onChange={event=>setRangeDays(Number(event.target.value))} aria-label="Delivery history date range"><option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option></select></div>
            <div className="portalLineWrap"><PortalLineChart values={metricSeries("delivered")} days={rangeDays}/></div>
            {!metricSeries("delivered").some(Boolean)&&<p className="portalChartEmpty">No completed delivery updates in this period.</p>}
          </section>
          <section className="portalCard portalAnalyticsCard portalDestinationsCard">
            <div className="portalCardHeader"><h2>Shipment destinations</h2><button className="portalTextButton" onClick={()=>select(1)}>Details<ArrowRight/></button></div>
            {destinationRows.length?<div className="portalDestinationList">{destinationRows.map(([name,count],index)=><div className="portalDestination" key={name}><div><span>{name}</span><b>{Math.round(count/Math.max(1,shipments.length)*100)}%</b></div><i><s style={{width:(count/Math.max(...destinationRows.map(row=>row[1]))*100)+"%"}}/></i></div>)}</div>:<div className="portalEmptyState"><MapPin/><b>No destination data yet</b><span>Destination summaries appear when shipment routes are available.</span></div>}
          </section>
        </div>
        <div className="portalFooter"><span>Swahivo Logistics <i>/</i> {providerLabel}</span><span>Updated {new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Africa/Dar_es_Salaam"})} EAT <i>·</i> {dateLabel}</span></div>
      </div>}
      {panel===1&&<section className="portalCard portalPagePanel">
        <div className="portalPageHeading"><div><h2>My shipments</h2><p>Track shipment status and open a record for its route and history.</p></div><span>{visibleShipments.length} of {shipments.length}</span></div>
        <div className="portalFullShipmentList">
          {visibleShipments.map(item=><details className="portalShipmentDetails" key={item.firm+"|"+item.id}>
            <summary><span className={"portalShipmentIcon portalShipmentIcon-"+portalStatus(item.status)}><Package/></span><span className="portalShipmentCopy"><b>{item.id}</b><small>{item.product||"Shipment"}</small></span><PortalStatus status={item.status}/><ChevronDown/></summary>
            <div className="portalShipmentMeta"><span><small>Route</small><b>{item.detail?.from||"Pickup pending"} → {item.detail?.to||"Destination pending"}</b></span><span><small>Weight</small><b>{item.weight?item.weight+" kg":"Not recorded"}</b></span>{item.detail?.charge&&<span><small>Invoice</small><b>{money(item.detail.charge)} · {item.detail.paid?"Paid":"Due"}</b></span>}</div>
            {!!item.history?.length&&<div className="portalTimeline">{item.history.map((event,index)=><div key={event.t||index}><i/><span><b>{event.label}</b><small>{fmt(event.t)}</small></span></div>)}</div>}
            {item.detail?.proof&&<p className="portalProof">Delivery proof · {item.detail.proof}</p>}
            {(item.detail?.gps||item.detail?.from||item.detail?.to)&&<div className="portalDetailMap"><Geo firm={item.firm} id={item.id} gps={item.detail?.gps} from={item.detail?.from} to={item.detail?.to}/></div>}
          </details>)}
          {!visibleShipments.length&&<div className="portalEmptyState"><Package/><b>{shipments.length?"No matching shipments":"No shipments yet"}</b><span>{shipments.length?"Try another ID, product or destination.":"Shipments linked to your account will appear here."}</span></div>}
        </div>
      </section>}
      {panel===2&&<section className="portalCard portalPagePanel portalSettingsPage">
        <div className="portalPageHeading"><div><h2>Settings</h2><p>Customer profile, account access and provider invitations.</p></div></div>
        <div className="portalSettingsContent">
          <section className="portalSettingsCard" aria-label="Customer profile">
            <div className="portalSettingsIdentity">
              <span className="portalAvatar">{initials}</span>
              <div><h3>{userName}</h3><p>Customer</p></div>
            </div>
            <div className="portalSettingsDetails">
              <div><small>Email address</small><b>{session.email||"Not available"}</b></div>
              <div><small>Account type</small><b>Customer</b></div>
              <div><small>Workspace</small><b>{providerLabel}</b></div>
            </div>
          </section>
          <ProviderAccess session={session} load={load}/>
        </div>
        {!!session.invites?.length&&<div className="manage">
          <h3>Company invitations</h3>
          {session.invites.map(invite=><div className="staff" key={invite.id}><span>{invite.name} · {invite.role}</span><button className="primary" disabled={joinBusy} onClick={()=>join(invite)}>{joinBusy?"Joining…":"Join workspace"}</button></div>)}
        </div>}
        <button onClick={()=>back(false)}>Manage accounts and invitations</button>
      </section>}
      {panel===3&&<section className="portalCard portalPagePanel manage">
        <div className="portalPageHeading"><div><h2>Service requests</h2><p>Request a pickup, delivery, storage or support from a linked provider.</p></div></div>
        {!providers.length?<div className="portalEmptyState"><Truck/><b>No provider is linked yet</b><span>Your provider will appear here once a shipment is linked to your sign-in email.</span></div>:<form className="portalServiceForm" onSubmit={async event=>{
          event.preventDefault();
          const data=Object.fromEntries(new FormData(event.currentTarget));
          try{await request(data.provider,{action:"Service",...data});say("Request sent");await load()}
          catch(error){say(error.message)}
        }}>
          <label>Provider<select required name="provider">{providers.map(provider=><option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></label>
          <label>Service<select name="type">{["Pickup","Delivery","Storage","Support"].map(type=><option key={type}>{type}</option>)}</select></label>
          <label>Name<input name="name" required autoComplete="name"/></label>
          <label>Details, package ID or address<input name="notes" required maxLength={600}/></label>
          <button className="portalRequestButton">Request service<ArrowRight/></button>
          {msg&&<p className="portalFormStatus" role="status">{msg}</p>}
        </form>}
        <div className="portalRequestList">{requests.map(requestItem=><div className="portalRequestRow" key={requestItem.id}><span><b>{requestItem.kind}</b><small>{JSON.parse(requestItem.detail).notes}</small></span><PortalStatus status={requestItem.status}/></div>)}</div>
      </section>}
      {panel===4&&<section className="portalCard portalPagePanel rolePicker">
        <div className="portalPageHeading"><div><h2>My dashboards</h2><p>Choose an account workspace to continue.</p></div></div>
        <div className="roleGrid"><button onClick={()=>select(0)}><b>Customer dashboard</b><small>Shipments and service requests</small></button>
          {session.accounts.map(account=><button key={account.id} onClick={()=>enter(account.id)}><b>{dashboardName(account,session)}</b><small>{account.name} · {account.role}</small></button>)}
        </div>
        {!session.accounts.length&&<p>Company, agent and staff dashboards appear here when access is granted.</p>}
        {session.admin&&<button onClick={()=>back(true)}>Switch role</button>}
        <button onClick={()=>back(false)}>Accounts and invitations</button>
      </section>}
      {panel===5&&<section className="portalCard portalPagePanel portalLivePage">
        <div className="portalPageHeading"><div><h2>Live tracking</h2><p>View the latest route and available vehicle location.</p></div>
          {!!shipments.length&&<select aria-label="Choose shipment to track" value={trackKey(trackedShipment)} onChange={event=>setTrackingId(event.target.value)}>{shipments.map(item=><option key={trackKey(item)} value={trackKey(item)}>{item.id} · {item.product||"Shipment"}</option>)}</select>}
        </div>
        {trackedShipment?<div className="portalLargeMap"><Geo firm={trackedShipment.firm} id={trackedShipment.id} gps={trackedShipment.detail?.gps} from={trackedShipment.detail?.from} to={trackedShipment.detail?.to}/></div>:<div className="portalEmptyState"><MapPin/><b>No active shipment to track</b><span>Shipment locations will appear here when a route is assigned.</span></div>}
      </section>}
      {panel===6&&<section className="portalCard portalPagePanel">
        <div className="portalPageHeading"><div><h2>Documents</h2><p>Shipment invoices and payment details shared with your account.</p></div></div>
        <div className="portalDocumentList">{shipments.filter(item=>Number(item.detail?.charge||0)>0).map(item=><div className="portalDocumentRow" key={item.firm+"|"+item.id}><span className="portalShipmentIcon"><ReceiptText/></span><span><b>Invoice · {item.id}</b><small>{item.product||"Shipment"} · {item.detail?.paid?"Paid":"Payment due"}</small></span><strong>{money(Number(item.detail.charge))}</strong></div>)}
          {!shipments.some(item=>Number(item.detail?.charge||0)>0)&&<div className="portalEmptyState"><ReceiptText/><b>No documents linked yet</b><span>Invoices shared by your provider will appear here.</span></div>}
        </div>
      </section>}
      {panel===7&&<section className="portalCard portalPagePanel">
        <div className="portalPageHeading"><div><h2>Notifications</h2><p>Recent shipment updates from your providers.</p></div><span>{activity.length} updates</span></div>
        <div className="portalNotificationList">{activity.map((entry,index)=><div className="portalNotification" key={entry.item.firm+"|"+entry.item.id+"|"+entry.t+"|"+index}><span className="portalNotificationIcon"><Package/></span><span><b>{entry.item.id} · {entry.event.label}</b><small>{entry.item.product||"Shipment"} · {entry.event.actor||providerLabel}</small></span><time>{fmt(entry.t)}</time></div>)}
          {!activity.length&&<div className="portalEmptyState"><Bell/><b>No notifications yet</b><span>Shipment updates will appear here as they happen.</span></div>}
        </div>
      </section>}
    </main>
  </div>;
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

function LogoPicker({firm,logo,manage,err,busy}) {
  const [image,setImage]=state(""),[problem,warn]=state(""),[working,setWorking]=state(false);
  const [result,report]=state("");
  return <div className="logoPicker">
    {(image||logo) && <img className="businessLogo" alt="Logo preview" src={image||logo}/>}
    <p>Use a PNG, JPEG or WebP up to 5 MB. Your logo appears in this workspace and on customer documents.</p>
    <input aria-label="Choose logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||working} onChange={async e=>{
      const file=e.currentTarget.files?.[0];setImage("");warn("");report("");
      if(!file)return;
      if(file.size>5242880 || !["image/png","image/jpeg","image/webp"].includes(file.type))return warn("Choose a supported image under 5 MB.");
      setWorking(true);
      try{
        const pic=await createImageBitmap(file);
        const canvas=document.createElement("canvas");
        let scale=Math.min(1,720/pic.width,360/pic.height),url="";
        do{
          canvas.width=Math.max(1,Math.floor(pic.width*scale));canvas.height=Math.max(1,Math.floor(pic.height*scale));
          canvas.getContext("2d").drawImage(pic,0,0,canvas.width,canvas.height);
          url=canvas.toDataURL("image/png");scale*=0.8;
        }while(url.length>470000);
        pic.close();setImage(url);
      }catch{warn("This image could not be opened.");}finally{setWorking(false);}
    }}/>
    {result&&<p role="status">{result}</p>}
    {(problem||err)&&<p role="alert">{problem||err}</p>}
    <div className="actions">
      <button className="primary" disabled={!image||busy||working} onClick={()=>manage("Logo",{image:image.split(",")[1]})}>Save logo</button>
      <button disabled={busy||working||!image} onClick={async()=>{
        setWorking(true);warn("");report("");
        try{await request(firm,{action:"Logo",previewOnly:true,image:image.split(",")[1]});report("Upload verified. Your current logo is unchanged.");}
        catch{warn("Upload failed. Please try again.");}finally{setWorking(false);}
      }}>Test upload</button>
      {logo && <button disabled={busy||working} onClick={()=>{if(confirm("Remove this workspace logo?"))manage("Logo",{image:""})}}>Remove logo</button>}
    </div>
  </div>
}
function ScanLog({firm,unit,locked}) {
  const [entries,setEntries]=state([]),[message,say]=state(""),[busy,wait]=state(false);
  async function reload(){
    setEntries(await request(firm,{action:"ScanHistory",id:unit.id}));
  }
  useEffect(()=>{reload().catch(()=>say("Could not load scan history."));},[firm,unit.id]);
  return <div className="scanLog">
    <h3>Package checks</h3>
    {!locked && <form onSubmit={async e=>{
      e.preventDefault();const form=e.currentTarget;
      const fields=new FormData(form);
      wait(true);say("");
      try{
        await request(firm,{action:"ScanNote",id:unit.id,history:unit.history,note:fields.get("condition")+" · "+String(fields.get("note")).trim()});
        form.reset();say("Check saved");await reload();
      }catch(e){say(e.message);}finally{wait(false);}
    }}>
      <select name="condition" aria-label="Check type"><option>Verified</option><option>Condition</option><option>Damage</option><option>Count</option><option>Handover</option></select>
      <input name="note" aria-label="Check notes" placeholder="Record quantity, condition or location" required pattern=".*\S.*" maxLength={460}/>
      <button className="primary" disabled={busy}>Record check</button>
    </form>}
    {message && <p role="status">{message}</p>}
    {entries.length>0 && <details open><summary>Recent checks ({entries.length})</summary>
      {entries.map((entry,i)=><p key={i}>{entry.note}<small>{fmt(entry.stamp)} · {entry.actor}</small></p>)}
    </details>}
  </div>
}

function DocumentCenter({firm,account,logo,data,finance}){
  const [doc,edit]=state<any>(null),[list,store]=state<any[]>([]),[busy,wait]=state(false),[err,warn]=state("");
  async function exportDoc(print=false){
    wait(true);warn("");
    try{await outputPages(doc.number,logo,print);}
    catch{warn("Export could not finish. Check your logo and connection, then try again.");}
    finally{wait(false);}
  }
  const catalog=papers.filter(x=>finance||x.cargo);
  const paper=catalog.find(x=>x.name===doc?.kind);
  const tier=account.tier||1;
  const eligible=x=>x.tier<=tier && !account.locked;
  const plan=x=>Object.keys(plans)[x.tier-1];
  const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
  const line=()=>({text:"",rate:0,qty:1});
  const patch=values=>edit({...doc,...values});
  const updateLine=(i,values)=>patch({lines:doc.lines.map((l,j)=>i===j?{...l,...values}:l)});
  const brand={company:account.name,contact:account.documentContact};
  async function reload(){store(await request(firm,{action:"DocumentList"}));}
  useEffect(()=>{reload().catch(()=>warn("Document history unavailable."));},[firm]);
  function create(x){
    warn("");edit({...brand,kind:x.name,style:"Minimal",title:"",client:"",address:"",date:today(),due:"",reference:"",
      notes:x.name.includes("proposal")?"Objectives\n\nScope of work\n\nDeliverables and timeline\n\nNext steps\n":"",
      terms:"",signer:"",lines:[line()],shipping:0,tax:0});
  }
  async function run(body){
    wait(true);warn("");
    try{const saved=await request(firm,body);edit(saved);if(body.action==="SaveDocument")await reload();}
    catch(e){warn(e.message);}finally{wait(false);}
  }
  const field=(key,label,limit=120,type="text",required=false)=><label>{label}
    <input type={type} maxLength={limit} required={required} value={doc[key]} min={type==="number"?0:key==="due"?doc.date:undefined} max={key==="tax"?100:undefined} step={key==="tax"?"0.01":undefined}
      onChange={e=>patch({[key]:type==="number"?+e.target.value:e.target.value})}/></label>;
  return <div className="docHub">
    {err&&<p role="alert" className="notice">{err}</p>}
    {!doc ? <>
      <Cards25 items={[["Saved documents",list.length,File25,list],["Document types",catalog.length,ReceiptText],["Available templates",catalog.filter(eligible).length,CheckCircle],["Designs",designs.filter(eligible).length,Layers]]}/>
      <section className="pad">
        <div className="plansHead"><h3>New document</h3><span className="blue">{account.effective} · {catalog.filter(eligible).length} available</span></div>
        <div className="paperChoices">
          {catalog.map(x=><button key={x.code} disabled={busy||!eligible(x)} onClick={()=>create(x)}>
            <span className={"miniPage mini"+x.tier}>{x.code}</span>
            <span>{x.name}<small>{eligible(x)?"Create document":account.locked?"Read only":plan(x)+" plan"}</small></span>
          </button>)}
        </div>
      </section>
      <Register25 title="Documents" headers={["Reference","Document","Template","Created"]} entries={list.map(d=>({fields:[d.number,d.kind,d.style,fmt(d.created)],action:<button disabled={busy} onClick={()=>run({action:"Document",number:d.number})}>View</button>}))}/>
    </> : <>
      <div className="docActions">
        <button disabled={busy} onClick={()=>{if(doc.number||confirm("Discard this unsaved document?")){edit(null);warn("");}}}>All documents</button>
        {doc.number && <>
          {paper && eligible(paper) && <button onClick={()=>edit({...doc,...brand,number:"",date:today(),due:"",style:designs.find(x=>x.name===doc.style)?.tier<=tier?doc.style:"Minimal"})}>Edit a copy</button>}
          <button disabled={busy} onClick={()=>exportDoc(true)}><Printer/>Print</button>
          <button disabled={busy} className="primary" onClick={()=>exportDoc()}><Download/>Download PDF</button>
        </>}
      </div>
      <div className={"docDesk"+(doc.number?" issued":"")}>
        {!doc.number && paper && <form className="paperEditor" onSubmit={e=>{e.preventDefault();run({action:"SaveDocument",doc});}}>
          <h3>{doc.kind}</h3>
          <label>Design<select value={doc.style} onChange={e=>patch({style:e.target.value})}>
            {designs.map(x=><option key={x.name} value={x.name} disabled={!eligible(x)}>{x.name}{eligible(x)?"":" · "+plan(x)}</option>)}
          </select></label>
          <label>Fill from shipment<select defaultValue="" onChange={e=>{
            const a=data.find(x=>x.id===e.target.value);
            if(a)patch({client:a.customer,address:a.d?.to||"",reference:paper.code==="RC"?a.d?.paid||"":a.id,lines:[{text:a.product+" · "+a.id,qty:paper.cargo?a.d?.qty||1:1,rate:paper.cargo?0:a.d?.charge||0}]});
          }}><option value="">Manual entry</option>{data.map(a=><option key={a.id} value={a.id}>{a.id} · {a.customer}</option>)}</select></label>
          {field("client","Customer / recipient",120,"text",true)}
          {field("address","Customer address",240)}
          <div className="paperPair">{field("date","Issue date",10,"date",true)}{!paper.cargo&&paper.code!=="RC"&&field("due",paper.code==="INV"?"Due date":"Valid until",10,"date")}</div>
          {field("reference",paper.code==="RC"?"Payment reference":"Reference / shipment",120,"text",paper.code==="RC")}
          {field("title","Subject",100)}
          <label>{doc.kind.includes("proposal")?"Proposal details":"Instructions / notes"}
            <textarea rows={4} placeholder={paper.hint} maxLength={4000} value={doc.notes} onChange={e=>patch({notes:e.target.value})}/></label>
          {doc.lines.map((l,i)=><div className="editorLine" key={i}>
            <label>Item {i+1}<input required value={l.text} maxLength={200} placeholder="Description" onChange={e=>updateLine(i,{text:e.target.value})}/></label>
            <div className="paperPair">
              <label>Quantity<input type="number" required min="0.001" max="1000000" step="0.001" value={l.qty||""} onChange={e=>updateLine(i,{qty:+e.target.value})}/></label>
              {!paper.cargo&&<label>Rate (TZS)<input required type="number" min="0" max="1000000000000" value={l.rate} onChange={e=>updateLine(i,{rate:+e.target.value})}/></label>}
              {doc.lines.length>1&&<button type="button" aria-label={"Remove item "+(i+1)} onClick={()=>patch({lines:doc.lines.filter((_,j)=>i!==j)})}><X/></button>}
            </div>
          </div>)}
          <button type="button" disabled={doc.lines.length>=40} onClick={()=>patch({lines:[...doc.lines,line()]})}><Plus/> Add item</button>
          {!paper.cargo&&<div className="paperPair">{field("tax","Tax (%)",10,"number")}{field("shipping","Shipping (TZS)",10,"number")}</div>}
          <label>Terms / payment details<textarea rows={3} maxLength={1000} value={doc.terms} onChange={e=>patch({terms:e.target.value})}/></label>
          {field("signer","Authorized by",100)}
          {paper.code==="RC"&&<label className="acknowledge"><input type="checkbox" required/> I confirm payment was received. This receipt does not settle an invoice automatically.</label>}
          {err&&<p role="alert">{err}</p>}
          <button className="primary wide" disabled={busy||!eligible(paper)}>Save {doc.kind.toLowerCase()}</button>
        </form>}
        <Paper doc={doc} logo={logo}/>
      </div>
    </>}
  </div>
}
// A single A4 coordinate system for the interactive preview, printing and PDF.
function Paper({doc:d,logo}){
  const k=designs.findIndex(x=>x.name===d.style), wave=k===3, teal=k===4, navy=k===5;
  const ink=wave?"#112f61":teal?"#007f91":navy?"#1e305a":"#25282c";
  const font=wave?"Georgia,serif":"Arial,sans-serif";
  const cargo=papers.find(x=>x.name===d.kind)?.cargo;
  const cash=n=>n.toLocaleString("en-US");
  const sum=totals(d), pages=[], margin=wave?44:navy?60:65, right=595-margin;
  const width=right-margin, limit=wave?763:navy?786:786;
  let nodes=[], y=0;
  function put(el){nodes.push(<g key={nodes.length}>{el}</g>);}
  function text(value,x,y,size=11,bold=false,align="start",color="#31343b",spacing=0,max=width){
    if(!value)return;
    const estimated=Array.from(String(value)).reduce((w,c)=>w+(/[MW@%]/.test(c)?.92:/[il I.,]/.test(c)?.32:/[A-Z]/.test(c)?.74:/[^\x00-\x7F]/.test(c)?1:.59)*size+spacing,0);
    put(<text x={x} y={y} fill={color} textAnchor={align as "start"|"end"|"middle"} fontWeight={bold?700:400} fontSize={size} fontFamily={font} letterSpacing={spacing}
      {...(estimated>max?{textLength:max,lengthAdjust:"spacingAndGlyphs"}:{})}>{value}</text>);
  }
  function rect(x,y,w,h,fill,rx=0){put(<rect x={x} y={y} width={w} height={h} rx={rx} fill={fill}/>);}
  function rule(x,end,y,color="#bbc1c7"){put(<path d={"M"+x+" "+y+"H"+end} stroke={color} strokeWidth=".8"/>);}
  function wrap(value,n){
    if(!value)return [];
    return String(value).split(/\r?\n/).flatMap(p=>{
      const rows=[];let row="";
      for(const word of p.split(/\s+/)){
        if(row && row.length+1+word.length>n){rows.push(row);row="";}
        let chars=Array.from(word);
        while(chars.length>n)rows.push(chars.splice(0,n).join(""));
        row+=(row?" ":"")+chars.join("");
      }
      return [...rows,row];
    });
  }
  function mark(x,top,w=102,h=50){
    if(!logo)return;
    if(teal||navy)rect(x-4,top-4,w+8,h+8,"white",5);
    put(<image href={logo} x={x} y={top} width={w} height={h} preserveAspectRatio="xMidYMid meet"/>);
  }
  function start(first=false){
    nodes=[];pages.push(nodes);
    rect(0,0,595,842,navy?ink:"white");
    if(wave)put(<>
      <defs><linearGradient id={"tide"+pages.length}><stop stopColor="#102653"/><stop offset=".52" stopColor="#045ca9"/><stop offset="1" stopColor="#102653"/></linearGradient></defs>
      <path fill={"url(#tide"+pages.length+")"} d="M0 0H595V50C372 93 181 -40 0 108ZM0 802C254 738 420 906 595 743V842H0Z"/>
    </>);
    if(teal||navy){
      rect(0,0,595,first?(navy?310:182):94,ink);
      rect(0,813,595,29,ink);
      put(<g fill="none" stroke="#fff" opacity=".11" strokeWidth="18"><circle cx="32" cy="160" r="52"/><circle cx="556" cy="-9" r="87"/><circle cx="452" cy="855" r="48"/><circle cx="72" cy="852" r="30"/></g>);
      if(navy)rect(33,first?294:93,529,first?503:704,"#fff",24);
    }
    if(!first){
      y=wave?125:teal||navy?60:65;
      text(d.kind,margin,y,17,true,"start",teal||navy?"white":ink,0,270);
      text(d.number||"Draft",right,y,11,true,"end",teal||navy?"white":ink,0,150);
      y+=teal||navy?69:32;
    }
  }
  start(true);
  const label=d.kind.toUpperCase(), short=label.length<=10;
  const caption=d.kind.includes("proposal")?"PREPARED FOR":d.kind==="Receipt"?"RECEIVED FROM":"ISSUED TO";
  const number=d.number||"Draft";
  if(navy){
    mark(251,19,93,43);
    text(d.company,297,84,13,true,"middle","white");
    rule(94,short?185:121,120,"white");rule(short?410:474,501,120,"white");
    text(label,297,131,short?34:24,true,"middle","white",1,short?205:339);
    text(number+"   /   "+(d.date||""),297,155,10,false,"middle","white");
    y=186;
  }else if(teal){
    text(d.company,margin,62,15,true,"start","white",0,208);
    wrap(d.contact,33).slice(0,5).forEach((v,i)=>text(v,margin,84+i*14,10,false,"start","white",0,210));
    mark(right-100,24,100,55);
    text(label,right,139,short?36:23,true,"end","white",0,246);
    y=220;
  }else if(wave){
    mark(right-110,86,110,54);
    text(d.company,right,157,13,true,"end",ink,0,210);
    text(label,margin,152,short?25:19,false,"start","#111",0,263);
    text(number+"    /    "+(d.date||""),margin,174,11,false,"start",ink,0,250);
    y=224;
  }else{
    if(k===0||k===2){
      const left=k===0;
      text(label,left?margin:right,149,short?32:22,false,left?"start":"end",ink,5,short?224:360);
      rule(left?margin+(short?235:370):margin,left?right:right-(short?235:370),138,"#777");
      mark(left?right-105:margin,44,105,55);
    }else{
      text(label,margin,143,short?32:24,true,"start",ink,3,330);
      mark(right-111,67,111,94);
    }
    y=205;
  }
  const customer=[d.client||"Customer",...wrap(d.address,33)];
  const seller=[d.company,...wrap(d.contact,33)];
  const dates=[number,d.date&&"Issued    "+d.date,d.due&&(d.kind==="Invoice"?"Due    ":"Valid until    ")+d.due,...wrap(d.reference&&"Ref. "+d.reference,30)].filter(Boolean);
  const block=(lines,left,top,white=false)=>{
    lines.forEach((v,i)=>text(v,left?margin:right,top+i*15,10.7,i===0,left?"start":"end",white?"white":"#31343b",0,width/2-10));
  };
  if(navy){
    block(["SELLER",d.company,...wrap(d.contact,33).slice(0,4)],true,y,true);
    block(["BUYER",...customer.slice(0,5)],false,y,true);
    y=314;
    const extra=[...wrap(d.contact,33).slice(4),...customer.slice(5),...dates.slice(2)];
    extra.forEach(v=>{text(v,margin,y,10);y+=14;});
    text(cargo?"Shipment details":"Goods and price details",297,y+9,11,true,"middle",ink);
    y+=24;
  }else{
    const left=teal?dates:[wave?"BILL TO":caption,...customer,...(!wave?["","ISSUED BY",...seller]:[])];
    const other=teal?["BUYER",...customer,...wrap(d.contact,33).slice(5)]:wave?["CONTACT INFORMATION",...seller.slice(1),...dates.slice(2)]:dates;
    block(left,true,y);block(other,false,y);
    y+=Math.max(left.length,other.length)*15+23;
    if(teal){text(cargo?"Shipment details":"Goods and price details",margin,y,12,true,"start",ink);rule(230,right,y-4,ink);y+=18;}
  }
  function space(h){if(y+h>limit)start();}
  function paragraph(v,bold=false){
    const lines=wrap(v,bold?45:69);
    lines.forEach(row=>{space(19);text(row,margin,y+13,bold?14:11,bold,"start",bold?ink:"#303641");y+=17;});
    if(lines.length)y+=12;
  }
  paragraph(d.title,true);paragraph(d.notes);
  function head(){
    if(wave||navy)rect(margin,y,width,29,ink);
    const color=wave||navy?"white":ink;
    const column=(v,x,w)=>text(v,x,y+19,10,true,"end",color,wave?1:0,w);
    text(wave?"ITEM     DESCRIPTION":"DESCRIPTION",margin+7,y+19,10,true,"start",color,wave?1:.5,185);
    column("QTY",right-(cargo?8:202),56);
    if(!cargo){column("RATE",right-114,82);column("AMOUNT",right-8,100);}
    y+=29;rule(margin,right,y,ink);
  }
  const totalHeight=cargo?0:d.shipping?113:93;
  d.lines.forEach((l,i)=>{
    const lines=wrap(l.text||"Item "+(i+1),cargo?56:wave?29:30),h=Math.max(28,lines.length*14+13);
    const reserve=h+(i===d.lines.length-1?totalHeight:0);
    if(i===0||y+reserve>limit){space(reserve+29);head();}
    if(wave)text(String(i+1),margin+9,y+20,10);
    const dx=wave?41:7;
    lines.forEach((v,j)=>text(v,margin+dx,y+19+14*j,10.8,false,"start","#2d3239",0,width-dx-(cargo?88:265)));
    text(cash(l.qty),right-(cargo?8:202),y+20,10.5,false,"end",ink,0,58);
    if(!cargo){
      text(cash(l.rate),right-114,y+20,10.5,false,"end",ink,0,82);
      text(cash(Math.round(l.rate*l.qty)),right-8,y+20,10.5,false,"end",ink,0,100);
    }
    y+=h;rule(margin,right,y);
  });
  if(!cargo){
    y+=8;
    const pairs=[["Subtotal",cash(sum.subtotal)],["Tax ("+d.tax+"%)",cash(sum.tax)]];
    if(d.shipping)pairs.push(["Shipping",cash(d.shipping)]);
    pairs.forEach(([a,b])=>{text(a,right-195,y+15,10);text(b,right-8,y+15,10,false,"end",ink,0,111);y+=20;});
    if(wave||navy||teal)rect(right-207,y+4,207,30,teal?"#d4f7fa":ink);
    else rule(right-205,right,y+4,ink);
    const color=wave||navy?"white":ink;
    text(d.kind==="Receipt"?"RECEIVED":d.kind.includes("proposal")?"BUDGET":"TOTAL",right-196,y+24,10,true,"start",color);
    text(money(sum.total),right-8,y+24,12,true,"end",color,0,132);
    y+=42;
  }
  const terms=wrap(d.terms,37);
  if(terms.length>8){paragraph("Terms & details",true);paragraph(d.terms);}
  const endHeight=Math.max(79,terms.length<=8?terms.length*14+34:70)+(cargo?30:0);
  space(endHeight);
  y=Math.max(y,limit-endHeight-16);
  if(terms.length&&terms.length<=8){
    text("TERMS & DETAILS",margin,y+19,10,true,"start",ink,1);
    terms.forEach((v,i)=>text(v,margin,y+37+14*i,10,false,"start",ink,0,235));
  }
  if(!wave||d.signer||cargo){
    text(d.signer,right-85,y+38,14,false,"middle",ink,0,160);
    rule(right-170,right,y+46,ink);text("AUTHORIZED SIGNATURE",right-85,y+61,9,false,"middle",ink);
  }
  if(cargo)text("Received by __________________________      Date __________________",margin,y+endHeight-5,10);
  return <div className="sheetDesign">{pages.map((page,i)=><svg key={i} className="printPage" xmlns="http://www.w3.org/2000/svg" width="595" height="842" viewBox="0 0 595 842" role="img" aria-label={d.kind+" · "+(i+1)}>
    <title>{d.kind+" · "+d.client}</title>{page}
    {pages.length>1&&<text x="297" y="824" textAnchor="middle" fontSize="10" fill={navy||teal||wave?"white":ink}>{i+1} / {pages.length}</text>}
  </svg>)}</div>;
}

// Package high-resolution JPEG pages without sending customer data to a converter.
function pdfBytes(images:Uint8Array[]){
  const parts:Uint8Array[]=[], offsets=[0], encoder=new TextEncoder();
  let cursor=0;
  const push=(b:Uint8Array)=>{parts.push(b);cursor+=b.length;};
  const emit=(s:string)=>push(encoder.encode(s));
  function obj(n,contents){offsets[n]=cursor;emit(n+" 0 obj\n"+contents+"\n");}
  emit("%PDF-1.4\n");
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  obj(2,"<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>\nendobj");
  images.forEach((jpeg,i)=>{
    const n=3+i*3;
    obj(n,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /P "+(n+1)+" 0 R >> >> /Contents "+(n+2)+" 0 R >>\nendobj");
    obj(n+1,"<< /Type /XObject /Subtype /Image /Width 1785 /Height 2526 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>\nstream");
    push(jpeg);emit("\nendstream\nendobj\n");
    const instructions="q 595 0 0 842 0 0 cm /P Do Q\n";
    obj(n+2,"<< /Length "+instructions.length+" >>\nstream\n"+instructions+"endstream\nendobj");
  });
  const xref=cursor;
  emit("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(const pos of offsets.slice(1))emit(String(pos).padStart(10,"0")+" 00000 n \n");
  emit("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  return new Blob(parts.map(part=>new Uint8Array(part)),{type:"application/pdf"});
}
async function outputPages(name,logo,print){
  const pages=Array.from(document.querySelectorAll<SVGSVGElement>(".sheetDesign .printPage"));
  if(!pages.length)throw Error();
  let encoded="";
  if(logo){
    const response=await fetch(logo,{cache:"no-store"});
    if(!response.ok || !response.headers.get("content-type")?.startsWith("image/png"))throw Error();
    const blob=await response.blob();
    encoded=await new Promise<string>((resolve,reject)=>{
      const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(blob);
    });
    const test=new Image();test.src=encoded;await test.decode();
  }
  if(print){await document.fonts.ready;window.print();return;}
  const images=[];
  for(const page of pages){
    const clone=page.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width","1785");clone.setAttribute("height","2526");
    clone.querySelectorAll("image").forEach(el=>el.setAttribute("href",encoded));
    const svg=new XMLSerializer().serializeToString(clone);
    const source=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
    try{
      const img=new Image();img.src=source;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=1785;canvas.height=2526;
      canvas.getContext("2d").drawImage(img,0,0);
      const jpeg=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(),"image/jpeg",.96));
      images.push(new Uint8Array(await jpeg.arrayBuffer()));canvas.width=0;
    }finally{URL.revokeObjectURL(source);}
  }
  const a=document.createElement("a");a.href=URL.createObjectURL(pdfBytes(images));
  a.download=name+".pdf";document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

const siteNav=[["Home","/"],["Product","/product"],["Pricing","/pricing"],["Help center","/help"]];
const services=[
  [Warehouse,"Warehouse map","Find an open bin, store a package and see the location turn from green to yellow."],
  [ScanLine,"QR labels","Print a label at receiving and scan it at each handoff to update the package record."],
  [Truck,"Live tracking","Assign a driver, follow the road route and check the estimated arrival time on Professional."],
  [Users,"Team access","Give drivers their assigned trips and customers their own package history."],
  [ReceiptText,"Documents","Create branded receipts, delivery notes and invoices using your workspace details."],
  [ChartColumn,"Reports","Review warehouse capacity, shipment activity and pending work before the next shift."]
] as const;
const landingBenefits=[
  ["01","Know where each package belongs","Use a floor map, racks and bins to assign storage and spot available space."],
  ["02","Keep each handoff in the record","Scan QR labels and follow package history from receiving through pickup and delivery proof."],
  ["03","Give each person the right view","Invite staff by role and let customers see shipments linked to their account."],
  ["04","Connect dispatch to delivery","Assign a driver, review the route and record delivery proof. Live GPS tracking is available on Professional and Enterprise."]
];
const landingSteps=[
  ["01","Receive","Create the shipment record, capture its details and print a QR label."],
  ["02","Store and prepare","Assign a rack or bin, record checks and move the package through its next step."],
  ["03","Dispatch and confirm","Assign a driver, follow the route and record delivery proof when the package arrives."]
];
const landingFaq=[
  ["Can I use Swahivo as a customer?","Yes. Customer accounts are free. Sign in with the email linked to your shipment to see your package history."],
  ["What can a warehouse team manage?","Teams can set up floors, racks and bins, receive packages, record inspections, scan labels, pick orders and prepare dispatch."],
  ["How does customer tracking work?","Customers sign in with the email linked to a package. A route or device location appears when the business has shared it."],
  ["Can I invite staff and control access?","Owners and managers can invite staff by email and assign roles for warehouse, dispatch, finance and other work."],
  ["Which plans include live GPS tracking?","Live GPS tracking is available on Professional and Enterprise. The tracking page must stay open on the device sharing its location."],
  ["What is included in the Free plan?","The Free plan is for Agents. It includes one user and up to three shipments each month. Customer accounts are free as well."]
];
function TaglineReveal(){
  const text="Your warehouse and delivery team, working from the same record.";
  useEffect(()=>{
    const words=Array.from(document.querySelectorAll<HTMLElement>(".landingWord"));
    if(!words.length)return;
    const reveal=()=>words.forEach(word=>word.classList.add("isVisible"));
    if(!("IntersectionObserver" in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches){reveal();return}
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add("isVisible");observer.unobserve(entry.target)}
    },{threshold:.55,rootMargin:"0px 0px -12% 0px"});
    words.forEach(word=>observer.observe(word));
    return ()=>observer.disconnect();
  },[]);
  return <section className="landingTagline" aria-labelledby="landingTaglineTitle">
    <p className="landingEyebrow">A clearer handoff</p>
    <h2 id="landingTaglineTitle"><span aria-hidden="true">{text.split(" ").map((word,index)=><span className="landingWord" data-word={word} style={{transitionDelay:`${index*42}ms`}} key={index}>{word}</span>)}</span><span className="siteSrOnly">{text}</span></h2>
  </section>
}
function HomeLanding(){
  useEffect(()=>{
    const sections=Array.from(document.querySelectorAll<HTMLElement>(".landingReveal"));
    if(!sections.length)return;
    if(!("IntersectionObserver" in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches){sections.forEach(section=>section.classList.add("isVisible"));return}
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add("isVisible");observer.unobserve(entry.target)}
    },{threshold:.14,rootMargin:"0px 0px -8% 0px"});
    sections.forEach(section=>observer.observe(section));
    return ()=>observer.disconnect();
  },[]);
  return <div className="landingHome">
    <section className="landingProof" aria-label="Swahivo workflow">
      {["Receive","Store","Dispatch","Deliver"].map((step,index)=><div key={step}><span>0{index+1}</span><strong>{step}</strong></div>)}
      <p>One shared record from the warehouse floor to the customer portal.</p>
    </section>
    <TaglineReveal/>
    <section className="landingSection landingBenefits landingReveal" aria-labelledby="landingBenefitsTitle">
      <div className="landingSectionHead"><p className="landingEyebrow">The workspace</p><h2 id="landingBenefitsTitle">Keep the whole operation in view.</h2><p>Bring package records, storage, team access and delivery updates into one working space.</p></div>
      <div className="landingBenefitGrid">{landingBenefits.map(([number,title,detail])=><article className="landingBenefit" key={number}><span className="landingNumber">{number}</span><h3>{title}</h3><p>{detail}</p></article>)}</div>
    </section>
    <section className="landingShowcase landingReveal" aria-labelledby="landingShowcaseTitle">
      <div className="landingShowcaseCopy"><p className="landingEyebrow">A connected warehouse</p><h2 id="landingShowcaseTitle">Make the next step clear.</h2><p>Give staff a shared view of receiving, storage and loading areas. Keep package status and location together as work moves through the warehouse.</p><a className="webTextLink" href="/product">Explore the workspace <ArrowRight aria-hidden="true"/></a></div>
      <figure className="landingWarehouseFigure"><img src="/floor.webp" alt="Overhead view of a warehouse with package storage, work areas and a loading bay."/><figcaption><span>Warehouse map</span><span>Storage locations and loading areas</span></figcaption></figure>
    </section>
    <section className="landingSection landingStepsSection landingReveal" aria-labelledby="landingStepsTitle">
      <div className="landingSectionHead"><p className="landingEyebrow">How it works</p><h2 id="landingStepsTitle">From receiving to proof of delivery.</h2><p>Each step adds to the same package record.</p></div>
      <ol className="landingSteps">{landingSteps.map(([number,title,detail])=><li key={number}><span className="landingNumber">{number}</span><h3>{title}</h3><p>{detail}</p></li>)}</ol>
    </section>
    <section className="landingFreePlan landingReveal" aria-labelledby="landingFreeTitle"><div><p className="landingEyebrow">Start with the basics</p><h2 id="landingFreeTitle">Try the Free plan as an Agent.</h2><p>It includes one user and up to three shipments each month. Customer accounts are free.</p></div><a className="webTextLink" href="/pricing">Compare plans <ArrowRight aria-hidden="true"/></a></section>
    <section className="landingSection landingFaqSection landingReveal" aria-labelledby="landingFaqTitle">
      <div className="landingSectionHead"><p className="landingEyebrow">Questions</p><h2 id="landingFaqTitle">A few useful details.</h2></div>
      <div className="landingFaq">{landingFaq.map(([question,answer])=><details key={question}><summary>{question}<span aria-hidden="true"/></summary><p>{answer}</p></details>)}</div>
    </section>
    <section className="landingCta landingReveal" aria-labelledby="landingCtaTitle"><p className="landingEyebrow">One place for the next handoff</p><h2 id="landingCtaTitle">Bring your operation together.</h2><a className="webBtn" href="/signup">Create your account</a><p>Customer accounts are free. Agent and Company access can be requested from your dashboard.</p></section>
  </div>
}
function SitePrices(){
  const [tier,set]=state(0);
  return <>
    <div className="webTiers">{Object.keys(plans).map((name,i)=><button key={name} aria-pressed={tier===i} onClick={()=>set(i)}>{name}</button>)}</div>
    <div className="webPrices">{Object.entries(plans).map(([name,plan],i)=><div key={name} className={tier===i?"picked":""}>
      <h3>{name}</h3><strong>{name==="Enterprise"?"Custom quote":plan.price?"TZS "+(plan.price*12).toLocaleString("en-US")+" / year":"Free"}</strong>
      <p>{name==="Enterprise"?"Annual custom service terms":plan.seats+(plan.seats===1?" user":" users")+" · one year"}<br/>{plan.cap?plan.cap.toLocaleString("en-US")+" shipments / month":"Custom shipment volume"}</p>
      <a className="webBtn" href="/signup">{name==="Free"?"Start free":"Start as customer"}</a>
      {i>0&&<b>Everything in {Object.keys(plans)[i-1]}, plus</b>}
      {plan.features.map(f=><div key={f}><Check/>{f}</div>)}
    </div>)}</div>
    <p className="priceNote">Customers can create an account and apply for Agent or Company access from their dashboard. The Free plan is available to Agents and allows 3 shipments per month. Company access requires a paid plan. Provider activation lasts one year from code redemption; paid plans are manually confirmed.</p>
  </>
}
function SiteHelp({site}){
  const [term,update]=state("");
  const answers=[
    ["How do I get a customer account?","Create a customer account with the email used on your shipment. You can also join a company invitation using that email."],
    ["How do I apply as a Company or Agent?","Open your Customer dashboard and apply for Agent or Company access. Agents can choose the Free plan; Company access requires a paid plan. The administrator manually sends an activation code after payment or Free plan approval. Access lasts one year from activation."],
    ["How do I join as staff?","Ask your manager to invite your email under Users & Permissions. Sign in with that email and join the invited workspace."],
    ["How can I track my shipment?","Sign in as a customer using the email attached to the package. Open My shipments and select View on map when a route or location is available."],
    ["How do I share a vehicle location?","Open Live Tracking on a Professional or Enterprise workspace. Choose your assigned shipment and select Share this device’s GPS. Allow location access and keep the page open."],
    ["How do I change plans?","Owners can open Subscription to see available plans and monthly limits. Review your usage before downgrading."],
    ["What if I forgot my password?","Open /forgot-password to request a secure password reset link."]
  ].filter(a=>a.join(" ").toLowerCase().includes(term.toLowerCase().trim()));
  return <div className="webHelp">
    <input aria-label="Search help" type="search" placeholder="Search help articles" value={term} onChange={e=>update(e.target.value)}/>
    {!answers.length&&<p>No matches. Try “shipment” or “password”.</p>}
    {answers.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    {site.contact&&<p>Still need help? <a href={"mailto:"+site.contact}>{site.contact}</a></p>}
  </div>
}
export function Website({page="home"}){
  const site=useWebsite(),[menu,toggle]=state(false);
  const home=page==="home",product=page==="product";
  const current=home?"/":"/"+page;
  return <div className={"webSite "+(home?"homeWeb":"subWeb")}>
    <a className="siteSkip" href="#site-main">Skip to content</a>
    <header className="webTop">
      <nav className="webNav" aria-label="Main navigation">
        <a href="/" aria-label="Swahivo home"><img src={mark(site,"darkLogo")} className="siteMark" alt="Swahivo"/></a>
        <div className={menu?"webMenu opened":"webMenu"} id="webNavigation">{siteNav.map(([name,url])=><a key={url} aria-current={current===url?"page":undefined} href={url} onClick={()=>toggle(false)}>{name}</a>)}</div>
        <div className="webActions"><a className="webLogin" href="/login">Log in</a><a className="webBtn webNavCta" href="/signup">Create your account</a>
          <button className={menu?"webMenuToggle opened":"webMenuToggle"} aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} aria-controls="webNavigation" onClick={()=>toggle(!menu)}><span/><span/></button>
        </div>
      </nav>
      {home?<section className="webHero" aria-labelledby="siteHeroTitle">
        <div className="webHeroCopy"><p className="webPill">{site.announcement||"Warehouse and delivery management"}</p>
          <h1 id="siteHeroTitle">{copy(site,"heading")}</h1><p className="webHeroIntro">{copy(site,"intro")}</p>
          <div className="webActions"><a className="webBtn" href="/signup">Create your account</a></div>
          <p className="webHeroNote">Customer accounts are free. Agents can request the Free plan.</p>
        </div>
        <figure className="landingHeroVisual"><img src="/harbor.webp" alt="A freight truck travelling beside port cranes and a cargo ship."/><figcaption className="landingJourney" aria-label="Illustration of a package workflow">
          <div className="landingJourneyHead"><span>Package journey</span><b>One shared record</b></div>
          {["Receiving","Storage","Dispatch","Delivery proof"].map((step,index)=><div className="landingJourneyStep" key={step}><span>0{index+1}</span><strong>{step}</strong><i aria-hidden="true"/></div>)}
        </figcaption></figure>
      </section>:<div className="webTitle"><small>{product?"Platform":page==="pricing"?"Annual provider plans":"Help center"}</small><h1>{copy(site,product?"features":page==="pricing"?"pricing":"support")}</h1></div>}
    </header>
    <main className="webBody" id="site-main" tabIndex={-1}>
      {home&&<HomeLanding/>}
      {product&&<>
        <div className="webFeatures">{services.map(([Icon,title,detail])=><div key={title}><Icon aria-hidden="true"/><h2>{title}</h2><p>{detail}</p></div>)}</div>
        <div className="webEnd"><h2>Find a plan for your operation.</h2><a href="/pricing" className="webBtn">Compare plans</a></div>
      </>}
      {page==="pricing"&&<SitePrices/>}
      {page==="help"&&<SiteHelp site={site}/>}
    </main>
    <footer className="webFoot"><div className="webFootMain"><a href="/" aria-label="Swahivo home"><img src={mark(site,"lightLogo")} className="siteMark" alt="Swahivo"/></a>
      <nav aria-label="Footer navigation">{siteNav.map(([name,url])=><a key={url} href={url}>{name}</a>)}<a href="/dashboard">Dashboard</a></nav></div>
      <div className="webFootFine"><span className="webSignature"><img src={mark(site,"lightIcon")} alt=""/>© {new Date().getFullYear()} Swahivo</span><span>Warehouse and delivery management</span></div>
    </footer>
  </div>
}
export function SignPage({initial}){
  const [selected,select]=state("");
  useEffect(()=>{const name=new URLSearchParams(location.search).get("plan");if(name&&Object.hasOwn(plans,name))select(name)},[]);
  return <AccessForm initial={initial} selected={selected}/>;
}
export default function App(){
  const [legacy,redirect]=state(false);
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    if(params.has("login")||params.has("gateway")){redirect(true);location.replace(params.has("gateway")?"/dashboard?gateway=1":"/login")}
  },[]);
  return legacy?<WarehouseLoader/>:<Website/>;
}
