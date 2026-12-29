import {Miniflare} from 'miniflare'
import {readFileSync,readdirSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const code=['app/plans.ts','app/api/store/auth.ts','app/api/store/route.ts'].map((path,i)=>readFileSync(path,'utf8').split('\n').slice(i===2?3:0).join('\n')).join('\n')
const script=stripTypeScriptTypes("import {env} from 'cloudflare:workers';\n"+code+"\nexport default {fetch:run}")
const mf=new Miniflare({compatibilityFlags:['nodejs_compat'],compatibilityDate:'2026-05-15',modules:true,script,d1Databases:['DB'],bindings:{WAREHOUSE_OWNER:'admin@test.invalid'}})
try{
const db=await mf.getD1Database("DB")
for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort()){
 for(const part of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))if(part.trim())await db.prepare(part.trim()).run()
}
let count=0
const send=async(data,cookie='',status=200,admin=false)=>{
 const r=await mf.dispatchFetch('https://test.invalid/api/store',{method:data?'POST':'GET',headers:{'content-type':'application/json',origin:'https://test.invalid',cookie,...admin?{'oai-authenticated-user-id':'site-owner','oai-authenticated-user-email':'admin@test.invalid'}:{}},body:data?JSON.stringify(data):undefined})
 const result=await r.json()
 assert.equal(r.status,status,JSON.stringify([data?.auth,result.error,r.status]))
 const set=r.headers.get('set-cookie')
 if(set)assert(/HttpOnly/.test(set)&&/Secure/.test(set))
 count++
 return {...result,cookie:set?.split(';')[0]}
}
await send(null,'',401)
await send(null,'',200,true)
const pass=crypto.randomUUID()
let owner
for(const kind of ['Company','Agent','Customer','Staff']){
 const email=kind.toLowerCase()+'@test.invalid'
 if(kind==='Staff')await send({firm:owner.firm,action:'Invite',email,role:'Warehouse Manager'},owner.cookie)
 const issue=async purpose=>{
  await send({auth:'request',purpose,kind,name:'Test company',email})
  const queue=await send({auth:'queue'},'',200,true)
  const {nonce}=queue.items.find(i=>i.email===email)
  return (await send({auth:'issue',nonce},'',200,true)).code
 }
 const code=await issue('register')
 const registration={auth:'activate',email,code,password:pass}
 const {cookie}=await send(registration)
 await send(registration,'',403)
 const home=await send(null,cookie)
 assert.equal(home.loginKind,kind)
 if(kind==='Company')owner={cookie,firm:home.accounts[0].id}
 if(kind==='Staff')assert.equal(home.accounts[0].role,'Warehouse Manager')
 if(kind==='Customer')assert.equal(home.accounts.length,0)
 await send({auth:'queue'},cookie,403)
 const login=await send({auth:'login',email,password:pass})
 const logout=await send({auth:'logout'},login.cookie)
 await send(null,login.cookie,401)
 await send(null,logout.cookie,401,true)
 const password=crypto.randomUUID()
 await send({auth:'reset',email,code:await issue('reset'),password})
 await send(null,cookie,401)
 await send({auth:'login',email,password:pass},'',401)
 const restored=await send({auth:'login',email,password})
 assert.equal((await send(null,restored.cookie)).email,email)
 if(kind==='Company')owner.cookie=restored.cookie
}
console.log(count+' worker runtime checks passed')
}finally{await mf.dispose()}
