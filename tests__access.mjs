import {Miniflare} from 'miniflare'
import {readFileSync,readdirSync} from 'node:fs'
import {stripTypeScriptTypes,createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const code=['app/plans.ts','app/api/store/auth.ts','app/api/store/route.ts'].map((path,i)=>{
 let source=readFileSync(path,'utf8');
 if(i===2)source=source.replace(/import\s*\{\s*authenticate\s*\}\s*from\s*["']\.\/auth["'];?\r?\n/g,'');
 return source.split('\n').slice(i===2?3:0).join('\n')
}).join('\n')
const source=stripTypeScriptTypes("import {env} from 'cloudflare:workers';\n"+code+"\nexport default {fetch:run}")
const {build}=createRequire(import.meta.url)('wrangler/node_modules/esbuild')
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd(),sourcefile:'tests/access-worker.js',loader:'js'},bundle:true,format:'esm',platform:'browser',external:['cloudflare:workers','node:crypto'],write:false})
const script=bundle.outputFiles[0].text
const mf=new Miniflare({compatibilityFlags:['nodejs_compat'],compatibilityDate:'2026-05-15',modules:true,script,scriptPath:fileURLToPath(import.meta.url),d1Databases:['DB'],bindings:{WAREHOUSE_OWNER:'admin@test.invalid'}})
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
await send({auth:'customer_register'},'',401)
await send({auth:'provider_request',kind:'Company',name:'Test company',plan:'Business'},'',401)
const email='company@test.invalid'
await send({auth:'request',purpose:'register',kind:'Company',name:'Test company',email})
const queue=await send({auth:'queue'},'',200,true)
const pending=queue.items.find(i=>i.email===email)
assert(pending?.nonce)
const issued=await send({auth:'issue',nonce:pending.nonce},'',200,true)
assert.equal(issued.purpose,'register')
await send({auth:'activate',email,code:issued.code,password:crypto.randomUUID()},'',401)
await send({auth:'request',purpose:'reset',email},'',400)
await send({auth:'legacy_verify',email,password:crypto.randomUUID()},'',401)
const demo=await send({auth:'demo',role:'Company'},'',200,true)
const home=await send(null,demo.cookie,200,true)
assert.equal(home.loginKind,'Company')
await send({auth:'queue'},demo.cookie,403)
const logout=await send({auth:'logout'},demo.cookie)
await send(null,logout.cookie,401)
await send({auth:'gateway'},'',401)
console.log(count+' worker runtime checks passed')
}finally{await mf.dispose()}
