import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const random=()=>randomBytes(32).toString("hex");
const derive=(password:string,salt:string)=>scryptSync(password,salt,32,{N:16384,r:8,p:5,maxmem:33554432});
const sessionName="__Host-swahivo";
const jwksByUrl=new Map<string,ReturnType<typeof createRemoteJWKSet>>();
const send=(data:any,status=200,cookie="")=>Response.json(data,{status,headers:{
  "Cache-Control":"private, no-store",
  ...(cookie?{"Set-Cookie":sessionName+"="+cookie+"; Path=/; Max-Age=43200; Secure; HttpOnly; SameSite=Lax"}:{}),
}});
const error=(message:string,status=400)=>send({error:message},status);
const invalid=()=>error("The activation code is invalid or expired. Request a new code.",403);
const yearLater=(value:number)=>{
  const d=new Date(value),month=d.getUTCMonth(),date=d.getUTCDate();
  d.setUTCDate(1);d.setUTCFullYear(d.getUTCFullYear()+1);d.setUTCMonth(month);
  d.setUTCDate(Math.min(date,new Date(Date.UTC(d.getUTCFullYear(),month+1,0)).getUTCDate()));
  return d.getTime();
};
const providerPlans=["Free","Agent","Starter","Business","Professional","Enterprise"];

async function neonIdentity(req:Request,config:any){
  const token=req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!token)return null;
  const base=String(config.NEON_AUTH_BASE_URL||"").replace(/\/$/,"");
  const jwksUrl=String(config.NEON_AUTH_JWKS_URL||`${base}/.well-known/jwks.json`);
  if(!jwksUrl||jwksUrl==="/.well-known/jwks.json")throw new Error("Neon Auth is not configured.");
  let jwks=jwksByUrl.get(jwksUrl);
  if(!jwks){jwks=createRemoteJWKSet(new URL(jwksUrl));jwksByUrl.set(jwksUrl,jwks);}
  const {payload}=await jwtVerify(token,jwks);
  const id=typeof payload.sub==="string"?payload.sub:"";
  const email=typeof payload.email==="string"?payload.email.trim().toLowerCase():"";
  if(!id||!email||email.length>200)return null;
  return {id,email};
}

async function mappedUser(identity:any,one:any){
  if(!identity)return null;
  const platformAdmin=!!(await one("SELECT auth_subject FROM platform_admins WHERE auth_subject=?",identity.id));
  const bySubject=await one("SELECT uid,email,kind,auth_subject FROM login_users WHERE auth_subject=?",identity.id);
  if(bySubject){
    if(bySubject.email.toLowerCase()!==identity.email)return null;
    return {uid:bySubject.uid,email:bySubject.email,kind:bySubject.kind,authSubject:identity.id,platformAdmin};
  }
  return platformAdmin?{uid:identity.id,email:identity.email,kind:"PlatformAdmin",authSubject:identity.id,platformAdmin:true}:null;
}

export async function authenticate(req:Request,db:any,body:any,ownerEmail:string,nextMonth:(t:number)=>number,config:any,roles:Record<string,any>){
  const now=Date.now();
  const sql=(query:string,...args:any[])=>args.length?db.prepare(query).bind(...args):db.prepare(query);
  const one=(query:string,...args:any[])=>sql(query,...args).first();
  const cookie=(req.headers.get("cookie")||"").split(/;\s*/).find(c=>c.startsWith(sessionName+"="))?.slice(sessionName.length+1);
  const hostId=req.headers.get("oai-authenticated-user-id");
  const hostMail=req.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  const sid=cookie&&cookie!=="restore"&&!cookie.startsWith("demo.")?hash(cookie):"";
  const demoRoles=["Company","Agent","Customer",...Object.keys(roles).filter(r=>r!=="Owner")];
  const demoKey=(role:string)=>role.toLowerCase().replaceAll(" ","-");
  const scope="demo-"+hash(hostId||"").slice(0,20);
  const demoUser=(role:string)=>{
    const uid=scope+"-"+demoKey(role);
    return {uid,email:uid+"@example.invalid",kind:["Company","Agent","Customer"].includes(role)?role:"Staff",demo:role};
  };
  const demoRole=demoRoles.find(r=>cookie==="demo."+demoKey(r));
  const hostAdmin=async()=>!!(hostId&&hostMail&&await one("SELECT id FROM firms WHERE id='main' AND owner=?",hostId));
  if(!body.auth&&demoRole)return await hostAdmin()?demoUser(demoRole):error("Administrator sign-in required.",403);
  const legacySession=sid?await one("SELECT u.uid,u.email,u.kind FROM login_sessions s JOIN login_users u ON u.email=s.email AND u.version=s.version WHERE s.digest=? AND s.expires>?",sid,now):null;
  let neon=null;
  try{neon=await neonIdentity(req,config);}catch{return error("Neon Auth session is invalid or expired.",401);}
  const neonUser=await mappedUser(neon,one);
  const gateway=hostId&&hostMail?{uid:hostId,email:hostMail,kind:"Gateway"}:null;
  const current=neonUser||legacySession||(cookie==="restore"?gateway:null)||gateway;

  if(!body.auth)return current||error("Sign in to continue.",401);
  if(req.method!=="POST" || (req.headers.has("origin") && req.headers.get("origin")!==new URL(req.url).origin))return error("Request rejected.",403);
  const {auth,password}=body;

  if(auth==="adminAccess")return send({allowed:current?.platformAdmin===true});
  if(auth==="demo"){
    if(gateway?.kind!=="Gateway"||!await hostAdmin()||!demoRoles.includes(body.role))return error("Administrator access required.",403);
    const company=scope+"-office";
    if(!await one("SELECT id FROM firms WHERE id=?",company)){
      const batch=["Company","Agent"].map(kind=>{
        const person=demoUser(kind);
        return sql("INSERT INTO firms(id,name,kind,owner,contact,created,plan,until_ms,renew) VALUES(?,?,?,?,?,?,'Professional',?,0)",kind==="Company"?company:scope+"-agency","Demo "+kind,kind,person.uid,person.email,now,now+365*86400000);
      });
      for(const role of demoRoles){
        const person=demoUser(role);
        if(person.kind==="Staff")batch.push(sql("INSERT INTO staff(firm,email,uid,role) VALUES(?,?,?,?)",company,person.email,person.uid,role));
      }
      batch.push(sql("INSERT INTO stock(firm,id,customer,product,weight,status,created,history,detail) VALUES(?,?,?,?,?,?,?,?,?)",company,"DEMO-1001","Demo Customer","Office supplies",12,"Awaiting putaway",now,JSON.stringify([{t:now,label:"Received",actor:"Demo Company"}]),JSON.stringify({from:"Dar es Salaam",to:"Arusha",driver:demoUser("Driver").email,client:demoUser("Customer").email,charge:45000,paid:false})));
      await db.batch(batch);
    }
    return send({ok:true},200,"demo."+demoKey(body.role));
  }
  if(auth==="logout"){
    if(sid)await sql("DELETE FROM login_sessions WHERE digest=?",sid).run();
    return send({ok:true},200,"signedout");
  }
  if(auth==="gateway"){
    if(!gateway)return error("Sign in first.",401);
    return send({ok:true},200,"restore");
  }

  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  const validEmail=email.length<=200&&/^\S+@[^@\s]+\.[^@\s]+$/.test(email)&&email.split("@").length===2;

  if(auth==="customer_register"){
    if(!neon)return error("Create or sign in to your Neon Auth account first.",401);
    if(neon.email===ownerEmail||await one("SELECT auth_subject FROM platform_admins WHERE auth_subject=?",neon.id))return error("This email is already configured for administrator access.",409);
    const existing=await one("SELECT uid,auth_subject FROM login_users WHERE email=?",neon.email);
    if(existing?.auth_subject&&existing.auth_subject!==neon.id)return error("This email is linked to a different sign-in. Contact the administrator.",409);
    if(existing?.auth_subject===neon.id)return send({ok:true});
    const result=existing
      ? await sql("UPDATE login_users SET auth_subject=? WHERE email=? AND auth_subject IS NULL",neon.id,neon.email).run()
      : await sql("INSERT INTO login_users(email,uid,kind,salt,digest,auth_subject) VALUES(?,?,'Customer','','',?)",neon.email,neon.id,neon.id).run();
    return result.meta.changes?send({ok:true}):error("Your customer account changed. Sign in and try again.",409);
  }

  if(auth==="provider_request"){
    if(!neon||!current||current.platformAdmin||current.email!==neon.email)return error("Sign in to your customer account first.",401);
    const kind=body.kind==="Agent"?"Agent":body.kind==="Company"?"Company":"";
    const name=typeof body.name==="string"?body.name.trim().slice(0,60):"";
    const plan=String(body.plan||"");
    const providerFirm=typeof body.providerFirm==="string"?body.providerFirm:"";
    if(!kind||!name||!providerPlans.includes(plan))return error("Choose a provider type, business name, and plan.");
    const mapped=await one("SELECT uid FROM login_users WHERE email=? AND auth_subject=?",neon.email,neon.id);
    if(!mapped)return error("Finish customer sign-up before applying for provider access.",403);
    let existingFirm=null;
    if(providerFirm){
      existingFirm=await one("SELECT id,name,kind,activation_until_ms FROM firms WHERE id=? AND owner=? AND state='Active'",providerFirm,current.uid);
      if(!existingFirm||!existingFirm.activation_until_ms||existingFirm.activation_until_ms>now)return error("This provider access is already active or unavailable.",409);
      if(existingFirm.kind!==kind)return error("Choose the same provider type as the workspace you are renewing.");
    }else{
      const active=await one("SELECT id FROM firms WHERE owner=? AND kind IN ('Company','Agent') AND activation_until_ms>?",current.uid,now);
      if(active)return error("A provider workspace is already active on this account.",409);
    }
    const throttle=async(key:string,max:number)=>{
      const row=await one("INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",hash(key),now+600000,now,now);
      return row.hits>max;
    };
    const ip=req.headers.get("cf-connecting-ip");
    if((ip&&await throttle("provider:"+ip,40))||await throttle("provider:"+neon.email,4))return error("Too many requests. Try again in 10 minutes.",429);
    const existing=await one("SELECT nonce,purpose,code,expires,created FROM login_requests WHERE email=?",neon.email);
    if(existing&&existing.purpose!=="provider")return error("A different account request already exists for this email. Contact the administrator.",409);
    if(existing&&existing.expires>now)return error("A provider request is already waiting for the administrator.",409);
    if(existing&&!existing.code&&existing.created>now-2592000000)return error("A provider request is already waiting for the administrator.",409);
    const nonce=random();
    const result=existing
      ? await sql("UPDATE login_requests SET kind=?,name=?,plan=?,provider_firm=?,created=?,nonce=?,code=NULL,expires=NULL WHERE email=? AND purpose='provider' AND (expires<=? OR (code IS NULL AND created<=?))",kind,name,plan,providerFirm||null,now,nonce,neon.email,now,now-2592000000).run()
      : await sql("INSERT INTO login_requests(email,purpose,kind,name,created,nonce,plan,provider_firm) VALUES(?,'provider',?,?,?,?,?,?)",neon.email,kind,name,now,nonce,plan,providerFirm||null).run();
    return result.meta.changes?send({ok:true}):error("Refresh your dashboard and try again.",409);
  }

  if(auth==="provider_activate"){
    if(!neon||!current||current.platformAdmin||current.email!==neon.email)return error("Sign in to your customer account first.",401);
    const code=hash(String(body.code||"").trim().toLowerCase());
    const request=await one("SELECT * FROM login_requests WHERE email=? AND purpose='provider' AND code=? AND expires>?",neon.email,code,now);
    if(!request||!providerPlans.includes(request.plan))return invalid();
    const yearEnd=yearLater(now);
    let result;
    if(request.provider_firm){
      result=await db.batch([
        sql("UPDATE firms SET name=?,kind=?,plan=?,until_ms=?,renew=0,activation_until_ms=?,revision=revision+1 WHERE id=? AND owner=? AND activation_until_ms<=? AND EXISTS (SELECT 1 FROM login_requests WHERE nonce=? AND code=? AND expires>?)",request.name,request.kind,request.plan,yearEnd,yearEnd,request.provider_firm,current.uid,now,request.nonce,code,now),
        sql("DELETE FROM login_requests WHERE nonce=? AND code=? AND expires>? AND changes()=1",request.nonce,code,now),
        sql("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",request.provider_firm,neon.email,"Provider access renewed · 1 year",now),
      ]);
    }else{
      const id=crypto.randomUUID();
      result=await db.batch([
        sql("INSERT INTO firms(id,name,kind,owner,contact,created,plan,until_ms,renew,revision,activation_until_ms) SELECT ?,?,?,?,?,?,?,?,0,1,? WHERE EXISTS (SELECT 1 FROM login_requests WHERE nonce=? AND code=? AND expires>?)",id,request.name,request.kind,current.uid,neon.email,now,request.plan,yearEnd,yearEnd,request.nonce,code,now),
        sql("DELETE FROM login_requests WHERE nonce=? AND code=? AND expires>? AND changes()=1",request.nonce,code,now),
        sql("INSERT INTO audit SELECT ?,?,?,? WHERE changes()=1",id,neon.email,"Provider access activated · 1 year",now),
      ]);
    }
    if(!result[0].meta.changes||!result[1].meta.changes)return invalid();
    return send({ok:true});
  }

  if(auth==="legacy_verify"){
    if(!validEmail)return error("Enter a valid email address.");
    if(typeof password!=="string"||password.length>256||password.length<15)return error("Use a password of 15 to 256 characters.");
    const ip=req.headers.get("cf-connecting-ip");
    const throttle=async(key:string,max:number)=>{
      const row=await one("INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",hash(key),now+600000,now,now);
      return row.hits>max;
    };
    if((ip&&await throttle("legacy:"+ip,60))||await throttle("legacy:"+email,10))return error("Too many attempts. Try again in 10 minutes.",429);
    const user=await one("SELECT salt,digest,auth_subject FROM login_users WHERE email=?",email);
    if(!user||user.auth_subject||!user.digest)return error("Email or password is incorrect.",401);
    const actual=derive(password,user.salt);
    if(!timingSafeEqual(actual,Buffer.from(user.digest,"hex")))return error("Email or password is incorrect.",401);
    return send({ok:true});
  }

  if(auth==="migrate"){
    if(!neon)return error("Sign in to continue.",401);
    const user=await one("SELECT uid,email,kind,salt,digest,auth_subject FROM login_users WHERE email=?",neon.email);
    if(!user)return error("No legacy warehouse account was found for this email.",404);
    if(user.auth_subject===neon.id)return send({ok:true});
    if(user.auth_subject)return error("This warehouse account is linked to a different Neon identity. Contact the administrator.",409);
    if(typeof password!=="string"||password.length>256||password.length<15||!user.digest)return error("Sign in with your previous warehouse password to migrate this account.",401);
    const actual=derive(password,user.salt);
    if(!timingSafeEqual(actual,Buffer.from(user.digest,"hex")))return error("Email or password is incorrect.",401);
    const result=await sql("UPDATE login_users SET auth_subject=? WHERE email=? AND auth_subject IS NULL",neon.id,user.email).run();
    return result.meta.changes?send({ok:true}):error("This warehouse account changed during migration. Sign in again.",409);
  }

  if(auth==="request"){
    if(!validEmail)return error("Enter a valid email address.");
    if(body.purpose==="reset")return error("Use the password reset link on the sign-in page.",400);
    const kind=["Staff","Company","Agent","Customer"].includes(body.kind)?body.kind:"Customer";
    const name=typeof body.name==="string"?body.name.trim().slice(0,60):"";
    if(["Company","Agent"].includes(kind)&&!name)return error("Enter your business name.");
    const ip=req.headers.get("cf-connecting-ip");
    const throttle=async(key:string,max:number)=>{
      const row=await one("INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",hash(key),now+600000,now,now);
      return row.hits>max;
    };
    if((ip&&await throttle("request:"+ip,60))||await throttle("request:"+email,5))return error("Too many attempts. Try again in 10 minutes.",429);
    const user=await one("SELECT email FROM login_users WHERE email=?",email);
    await db.batch([sql("DELETE FROM login_limits WHERE expires<=?",now),sql("DELETE FROM login_requests WHERE purpose='register' AND created<?",now-86400000)]);
    const automatic=false;
    if(email!==ownerEmail&&!user){
      const nonce=random();
      const pending=await sql("INSERT INTO login_requests(email,purpose,kind,name,created,nonce) VALUES(?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET kind=excluded.kind,name=excluded.name,purpose=excluded.purpose,created=excluded.created,nonce=excluded.nonce,code=NULL,expires=NULL WHERE COALESCE(expires,0)<=?",email,"register",kind,name,now,nonce,now).run();
    }
    return send({ok:true,automatic});
  }

  if(["queue","issue","dismiss"].includes(auth)){
    if(!current||(!current.platformAdmin&&(current.kind!=="Gateway"||!(await one("SELECT id FROM firms WHERE id='main' AND owner=?",current.uid)))))return error("Access denied.",403);
    if(auth==="queue")return send({items:(await sql("SELECT email,purpose,kind,name,plan,provider_firm,created,expires,nonce FROM login_requests WHERE purpose='provider' OR (purpose='register' AND created>?) ORDER BY created DESC LIMIT 100",now-7776000000).all()).results});
    const item=await one("SELECT email,purpose,kind,plan FROM login_requests WHERE nonce=? AND (purpose='provider' OR (purpose='register' AND created>?))",body.nonce,now-7776000000);
    if(!item)return error("Request expired. Refresh the list.");
    if(auth==="dismiss"){
      await sql("DELETE FROM login_requests WHERE nonce=?",body.nonce).run();
      return send({ok:true});
    }
    const code=randomBytes(12).toString("hex");
    const expires=item.purpose==="provider"?yearLater(now):now+900000;
    const result=await db.batch([
      sql("UPDATE login_requests SET code=?,expires=? WHERE nonce=?",hash(code),expires,body.nonce),
      sql("INSERT INTO audit VALUES('main',?,?,?)",current.email,"Issued "+(item.purpose==="provider"?"annual provider activation code for "+item.email:"activation code for "+item.email),now)
    ]);
    return result[0].meta.changes?send({code,expires,purpose:item.purpose,kind:item.kind,plan:item.plan}):invalid();
  }

  if(auth==="activate"){
    if(!neon)return error("Create or sign in to your Neon Auth account first.",401);
    const code=hash(String(body.code||"").trim().toLowerCase());
    const request=await one("SELECT * FROM login_requests WHERE email=? AND purpose='register' AND code=? AND expires>?",neon.email,code,now);
    if(!request||neon.email===ownerEmail)return invalid();
    const existing=await one("SELECT auth_subject FROM login_users WHERE email=?",neon.email);
    if(existing)return error("A warehouse account already exists for this email. Sign in with its previous password to migrate it.",409);
    const ids=(await sql("SELECT owner AS uid FROM firms WHERE lower(contact)=? UNION SELECT uid FROM staff WHERE lower(email)=? AND uid IS NOT NULL",neon.email,neon.email).all()).results;
    if(ids.length>1||(ids.length&&await one("SELECT id FROM firms WHERE id='main' AND owner=?",ids[0].uid)))return error("Contact the platform administrator to review account links.",409);
    const uid=ids[0]?.uid||neon.id;
    const owned=await one("SELECT id FROM firms WHERE owner=?",uid);
    const invited=await one("SELECT firm FROM staff WHERE email=?",neon.email);
    if(request.kind==="Staff"&&(!invited||!await one("SELECT id FROM firms WHERE id=? AND state='Active'",invited.firm)))return error("Ask your company to invite this email first.",409);
    const provider= ["Company","Agent"].includes(request.kind);
    const activatedUntil=provider?yearLater(now):null;
    const commands=[
      sql("DELETE FROM login_requests WHERE nonce=? AND code=? AND expires>?",request.nonce,code,now),
      sql("INSERT INTO login_users(email,uid,kind,salt,digest,auth_subject) SELECT ?,?,?, '', '', ? WHERE changes()=1",neon.email,uid,request.kind,neon.id),
    ];
    if(!owned&&provider)commands.push(sql("INSERT INTO firms(id,name,kind,owner,contact,created,plan,until_ms,renew,revision,activation_until_ms) SELECT ?,?,?,?,?,?,'Agent',?,0,1,? WHERE changes()=1",crypto.randomUUID(),request.name,request.kind,uid,neon.email,now,activatedUntil,activatedUntil));
    if(request.kind==="Staff")commands.push(sql("UPDATE staff SET uid=? WHERE email=? AND uid IS NULL AND changes()=1 AND firm IN (SELECT id FROM firms WHERE state='Active')",uid,neon.email));
    const result=await db.batch(commands);
    if(!result[0].meta.changes||!result[1].meta.changes)return invalid();
    return send({ok:true});
  }

  if(!current)return error("Sign in to continue.",401);
  if(auth)return error("Invalid authentication action.");
  return current;
}
