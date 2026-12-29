import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const ttl=12*3600000;
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
const random=()=>randomBytes(32).toString('hex');
const derive=(password:string,salt:string)=>scryptSync(password,salt,32,{N:16384,r:8,p:5,maxmem:33554432});
const sessionName="__Host-swahivo";
const send=(data,status=200,cookie="")=>Response.json(data,{status,headers:{
  "Cache-Control":"private, no-store",
  ...(cookie?{"Set-Cookie":sessionName+"="+cookie+"; Path=/; Max-Age="+ttl/1000+"; Secure; HttpOnly; SameSite=Lax"}:{})
}});
const error=(message,status=400)=>send({error:message},status);
const invalid=()=>error("The code is invalid or expired. Request a new code.",403);

export async function authenticate(req,db,body,ownerEmail,nextMonth,config,roles){
  const now=Date.now();
  const sql=(query,...args)=>args.length?db.prepare(query).bind(...args):db.prepare(query);
  const one=(query,...args)=>sql(query,...args).first();
  const cookie=(req.headers.get("cookie")||"").split(/;\s*/).find(c=>c.startsWith(sessionName+"="))?.slice(sessionName.length+1);
  const sid=cookie?hash(cookie):"";
  const hostId=req.headers.get("oai-authenticated-user-id");
  const hostMail=req.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  const demoRoles=["Company","Agent","Customer",...Object.keys(roles).filter(r=>r!=="Owner")];
  const demoKey=(role)=>role.toLowerCase().replaceAll(" ","-");
  const scope="demo-"+hash(hostId||"").slice(0,20);
  const demoUser=(role)=>{
    const uid=scope+"-"+demoKey(role);
    return {uid,email:uid+"@example.invalid",kind:["Company","Agent","Customer"].includes(role)?role:"Staff",demo:role};
  };
  const demoRole=demoRoles.find(r=>cookie==="demo."+demoKey(r));
  const hostAdmin=async()=>hostId && hostMail && await one("SELECT id FROM firms WHERE id='main' AND owner=?",hostId);
  if(!body.auth && demoRole)return await hostAdmin()?demoUser(demoRole):error("Administrator sign-in required.",403);
  const current=cookie && cookie!=="restore"?await one("SELECT u.uid,u.email,u.kind FROM login_sessions s JOIN login_users u ON u.email=s.email AND u.version=s.version WHERE s.digest=? AND s.expires>?",sid,now):
    hostId && hostMail ? {uid:hostId,email:hostMail,kind:"Gateway"}:null;
  if(!body.auth)return current||error("Sign in to continue.",401);
  if(req.method!=="POST" || (req.headers.has("origin") && req.headers.get("origin")!==new URL(req.url).origin))return error("Request rejected.",403);
  const {auth,password}=body;
  if(auth==="demo"){
    if(current?.kind!=="Gateway" || !await hostAdmin() || !demoRoles.includes(body.role))return error("Administrator access required.",403);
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
    if(!hostId||!hostMail)return error("Sign in first.",401);
    return send({ok:true},200,"restore");
  }
  if(["queue","issue","dismiss"].includes(auth)){
    if(!current || current.kind!=="Gateway" || !(await one("SELECT id FROM firms WHERE id='main' AND owner=?",current.uid)))return error("Access denied.",403);
    if(auth==="queue")return send({items:(await sql("SELECT email,purpose,kind,name,created,expires,nonce FROM login_requests WHERE created>? ORDER BY created DESC LIMIT 100",now-86400000).all()).results});
    const item=await one("SELECT email,purpose FROM login_requests WHERE nonce=? AND created>?",body.nonce,now-86400000);
    if(!item)return error("Request expired. Refresh the list.");
    if(auth==="dismiss"){
      await sql("DELETE FROM login_requests WHERE nonce=?",body.nonce).run();
      return send({ok:true});
    }
    const code=randomBytes(12).toString("hex");
    const result=await db.batch([
      sql("UPDATE login_requests SET code=?,expires=? WHERE nonce=?",hash(code),now+900000,body.nonce),
      sql("INSERT INTO audit VALUES('main',?,?,?)",current.email,"Issued "+item.purpose+" code for "+item.email,now)
    ]);
    return result[0].meta.changes?send({code}):invalid();
  }
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(email.length>200||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.split("@").length!==2)return error("Enter a valid email address.");
  const ip=req.headers.get("cf-connecting-ip");
  const throttle=async(key,max)=>{
    const row=await one("INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits",hash(key),now+600000,now,now);
    return row.hits>max;
  };
  const stage=auth==="request"?"request":auth==="login"?"login":"verify";
  if((ip && await throttle(stage+":"+ip,60))||await throttle(stage+":"+email,stage==="request"?5:10))return error("Too many attempts. Try again in 10 minutes.",429);
  const user=await one("SELECT * FROM login_users WHERE email=?",email);
  if(auth==="request"){
    const purpose=body.purpose==="reset"?"reset":"register";
    const kind=["Staff","Company","Agent","Customer"].includes(body.kind)?body.kind:"Customer";
    const name=typeof body.name==="string"?body.name.trim().slice(0,60):"";
    if(purpose==="register" && ["Company","Agent"].includes(kind) && !name)return error("Enter your business name.");
    await db.batch([sql("DELETE FROM login_limits WHERE expires<=?",now),sql("DELETE FROM login_sessions WHERE expires<=?",now),sql("DELETE FROM login_requests WHERE created<?",now-86400000)]);
    const automatic=!!(config.RESEND_API_KEY && config.AUTH_FROM_EMAIL);
    if(email!==ownerEmail && (purpose==="reset"?!!user:!user)){
      const nonce=random();
      const pending=await sql("INSERT INTO login_requests(email,purpose,kind,name,created,nonce) VALUES(?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET kind=excluded.kind,name=excluded.name,purpose=excluded.purpose,created=excluded.created,nonce=excluded.nonce,code=NULL,expires=NULL WHERE COALESCE(expires,0)<=?",email,purpose,kind,name,now,nonce,now).run();
      if(automatic && pending.meta.changes){
        const code=randomBytes(12).toString("hex");
        const label=purpose==="register"?"activation":"password reset";
        await sql("UPDATE login_requests SET code=?,expires=? WHERE nonce=?",hash(code),now+900000,nonce).run();
        try{
          const response=await fetch("https://api.resend.com/emails",{
            method:"POST",headers:{Authorization:"Bearer "+config.RESEND_API_KEY,"Content-Type":"application/json"},
            body:JSON.stringify({from:config.AUTH_FROM_EMAIL,to:[email],subject:"Swahivo Warehouse "+label,
              text:"Your "+label+" code is "+code+". It expires in 15 minutes. Do not share it. If you did not request this, ignore this message."})
          });
          if(!response.ok)throw Error();
        }catch{
          await sql("UPDATE login_requests SET code=NULL,expires=NULL WHERE nonce=? AND code=?",nonce,hash(code)).run();
        }
      }
    }
    return send({ok:true,automatic});
  }
  if(typeof password!=="string" || password.length>256 || password.length<15)return error("Use a password of 15 to 256 characters.");
  const login=async account=>{
    const token=random();
    await sql("INSERT INTO login_sessions VALUES(?,?,?,?)",hash(token),email,account.version,now+ttl).run();
    return send({ok:true},200,token);
  };
  if(auth==="login"){
    const actual=derive(password,user?.salt||random());
    if(!user || !timingSafeEqual(actual,Buffer.from(user.digest,"hex")))return error("Email or password is incorrect.",401);
    return login(user);
  }
  if(auth!=="activate" && auth!=="reset")return invalid();
  const code=hash(String(body.code||"").trim().toLowerCase());
  const request=await one("SELECT * FROM login_requests WHERE email=? AND purpose=? AND code=? AND expires>?",email,auth==="reset"?"reset":"register",code,now);
  if(!request || email===ownerEmail || (auth==="reset"?!user:!!user))return invalid();
  const salt=random(), digest=derive(password,salt).toString('hex');
  const consume=sql("DELETE FROM login_requests WHERE nonce=? AND code=? AND expires>?",request.nonce,code,Date.now());
  if(auth==="reset"){
    const result=await db.batch([consume,
      sql("UPDATE login_users SET digest=?,salt=?,version=version+1 WHERE email=? AND version=? AND changes()=1",digest,salt,email,user.version),
      sql("DELETE FROM login_sessions WHERE email=? AND changes()=1",email)]);
    if(!result[1].meta.changes)return invalid();
    return send({ok:true},200,"signedout");
  }
  const ids=(await sql("SELECT owner AS uid FROM firms WHERE lower(contact)=? UNION SELECT uid FROM staff WHERE lower(email)=? AND uid IS NOT NULL",email,email).all()).results;
  if(ids.length>1 || (ids.length && await one("SELECT id FROM firms WHERE id='main' AND owner=?",ids[0].uid)))return error("Contact the platform administrator to review account links.",409);
  const uid=ids[0]?.uid||"local:"+random();
  const owned=await one("SELECT id FROM firms WHERE owner=?",uid);
  const invited=await one("SELECT firm FROM staff WHERE email=?",email);
  if(request.kind==="Staff"&&!invited)return error("Ask your company to invite this email first.",409);
  const commands=[consume,
    sql("INSERT INTO login_users(email,uid,kind,salt,digest) SELECT ?,?,?,?,? WHERE changes()=1",email,uid,request.kind,salt,digest)];
  if(!owned && ["Company","Agent"].includes(request.kind)){
    commands.push(sql("INSERT INTO firms(id,name,kind,owner,contact,created,plan,until_ms) SELECT ?,?,?,?,?,?,'Agent',? WHERE changes()=1",crypto.randomUUID(),request.name,request.kind,uid,email,now,nextMonth(now)));
  }
  if(request.kind==="Staff")commands.push(sql("UPDATE staff SET uid=? WHERE email=? AND uid IS NULL AND changes()=1 AND firm IN (SELECT id FROM firms WHERE state='Active')",uid,email));
  const result=await db.batch(commands);
  if(!result[1].meta.changes)return invalid();
  return login({version:1});
}
