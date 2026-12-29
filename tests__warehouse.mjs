import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const sql=new DatabaseSync(':memory:')
for(let f of ['0000_storage','0001_business','0002_operations','0003_rack_positions','0004_bin_cards','0005_account_profile','0006_documents','0007_login'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
function stmt(s,v=[]){return {bind:(...args)=>stmt(s,args),run:()=>({meta:sql.prepare(s).run(...v)}),first:()=>sql.prepare(s).get(...v),all:()=>({results:sql.prepare(s).all(...v)})}}
globalThis.env={WAREHOUSE_OWNER:'admin@test.example',DB:{prepare:stmt,batch:x=>x.map(i=>i.run())}}
const code=readFileSync('app/api/store/auth.ts','utf8')+'\n'+readFileSync('app/plans.ts','utf8')+'\n'+readFileSync('app/api/store/route.ts','utf8').split('\n').slice(3).join('\n')
const api=await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(code)))
let n=0
async function call(u,firm,body,status=200,active=''){
let r=await api.GET(new Request('https://site.test/api/store'+(firm?'?firm='+firm:''),{method:body?'POST':'GET',headers:{...active?{'X-Workspace-Role':active}:{},'content-type':'application/json',...u?{'oai-authenticated-user-id':u,'oai-authenticated-user-email':u==='a'?'admin@test.example':u+'@test.com'}:{}},body:body?JSON.stringify({...body,firm}):undefined}))
let j=await r.json();assert.equal(r.status,status,JSON.stringify([u,body,j.error]));n++;return j}
await call('',null,null,401)
await call('a')
let f=(await call('b',null,{action:'Create',name:'B'})).firm
let get=()=>call('b',f),owner=(act,status)=>call('b',f,act,status)
await call('b','main',null,403)
const rec={action:'Receive',id:'A',spot:'R01-B01',customer:'L',product:'J',weight:3}
await call('a','main',rec);await owner(rec);await owner({...rec,id:'B'},409)
assert.equal((await get()).bills[0].amount,49000)
for(let [u,role] of [['c','Viewer'],['d','Operator']]){
await owner({action:'Invite',role,email:u+'@test.com'})
await call(u,f,null,403)
await call(u,f,{action:'Join'})
await call(u,f,{action:'Subscribe',plan:'Business'},403)
}
await owner({action:'Invite',role:'Viewer',email:'e@test.com'},409)
for (const r of ['Owner','Manager','Viewer','Driver','Warehouse Manager','Branch Manager','Dispatcher','Company Admin','Customer Service','Warehouse Operator','Operator','Accountant']){
  const view=await call('a','main',null,200,r)
  assert.equal(view.me,r)
  assert.equal(view.admin,false)
  if(r!=='Owner')assert.equal(view.bills.length,0)
}
await call('a','main',rec,403,'Viewer')
await call('a','main',{action:'Subscribe',plan:'Business'},403,'Manager')
await call('a','main',null,403,'Super Admin')
await call('c',f,null,403,'Owner')
await call('c',f,null,403,'Manager')
await call('b','main',null,403,'Owner')
assert.equal((await call('a','main')).admin,true)
assert.equal((await call('c',f)).me,'Viewer')
await call('c',f,{...rec,id:'C',spot:null},403)
await call('d',f,{...rec,id:'D',spot:null})
const card={action:'BinCard',bin:'R01-B01',label:'Fragile',storage:'Dry',notes:'Keep upright',revision:0}
await call('c',f,card,403);await call('d',f,card);await owner(card,409);await owner({...card,bin:'R01-B13'},409);await owner({...card,bin:'WH099-F01/R01-B01'},409);await owner({...card,revision:1,notes:'Updated'});assert.equal((await get()).binCards[0].notes,'Updated');assert.equal((await call('a','main')).binCards.length,0)
let hist=(await get()).parcels.find(x=>x.id==='A').history
await call('d',f,{action:'Dispatch',spot:null,id:'A',history:hist},403)
await call('d',f,{action:'Store',spot:'R08-B12',id:'A',history:hist})
assert.equal((await get()).binCards[0].bin,'R01-B01')
await owner({action:'Role',role:'Dispatcher',email:'c@test.com'})
await call('c',f,{action:'Dispatch',spot:null,id:'A',history:(await get()).parcels.find(x=>x.id==='A').history})
await owner({action:'Remove',email:'c@test.com'});await call('c',f,null,403)
for(let i=2;i<=30;i++)await owner({...rec,id:'T'+i,spot:null},i===30?409:200)
for(let [plan,price] of [['Starter',149000],['Business',399000],['Professional',999000]]){
await owner({action:'Subscribe',plan})
let b=(await get()).bills.find(x=>x.status==='Open');assert.equal(b.amount,price)
let pay={action:'Confirm',reference:'TRX-'+plan,id:b.id}
await owner(pay,403);await call('a','main',pay);await call('a','main',pay,409)
assert.equal((await get()).bills.find(x=>x.id===b.id).status,'Paid')
}
await owner({action:'Request'})
await call('a','main',{action:'Quote',id:f,seats:200,price:1234000,cap:3000})
await owner({action:'Subscribe',plan:'Enterprise'})
assert.equal((await get()).limit,200)
await owner({action:'Cancel'})
Date.now=()=>new Date().getTime()+35*86400000
assert((await get()).locked)
await owner(rec,409)
console.log(n,'checks passed')
Date.now=()=>new Date().getTime()
const g=(await call('g',null,{action:'Create',name:'G'})).firm
const gme=()=>call('g',g)
await call("g",g,null,403,"Viewer")
await call('g',g,{action:'Invite',email:'m@test.com',role:'Manager'})
await call('m',g,{action:'Join'})
await call('m',g,{action:'Invite',email:'n@test.com',role:'Manager'},403)
await call('m',g,{action:'Invite',email:'n@test.com',role:'Viewer'})
await call('m',g,{action:'Cancel'},403)
await call('m',g,{action:'Remove',email:'n@test.com'})
let base=(await gme()).bills[0]
await call('a','main',{action:'Confirm',id:base.id,reference:'TRX-Starter'},409)
await call('a','main',{action:'Confirm',id:base.id,reference:'TRX-RENEW'})
Date.now=()=>new Date().getTime()+35*86400000
let renewed=await gme();assert.equal(renewed.bills.length,2);assert(!renewed.locked)
let later=await gme();assert.equal(later.bills.length,2)
Date.now=()=>new Date().getTime()+68*86400000
assert((await gme()).locked)
await call('a','main',{action:'Confirm',id:renewed.bills[0].id,reference:'TX-LATE'})
assert(!(await gme()).locked)
console.log(n,'requests passed')
Date.now=()=>new Date().getTime()
let opsFirm=(await call('log',null,{action:'Create',name:'Warehouse test',kind:'Agent'})).firm
let post=(action,d={},status=200)=>call('log',opsFirm,{action,...d},status)
let read=()=>call('log',opsFirm)
assert.equal((await read()).kind,'Agent')
await post('Subscribe',{plan:'Professional'})
await post('Record',{kind:'Branch',name:'Arusha',info:'First',code:'WH002-F01'})
await post('Record',{kind:'Layout',name:'R03-B02',code:'WH002-F01',info:'Blocked'})
await post('Receive',{...rec,spot:'WH002-F01/R03-B02'},409)
await post('Receive',{...rec,client:'buyer@test.com',register:true,spot:null})
await post('Stage',{id:'A'});await post('Stage',{id:'A'})
let parcel=async()=>(await read()).parcels.find(p=>p.id==='A')
let move=async(action,spot=null)=>post(action,{id:'A',spot,history:(await parcel()).history})
await move('Store','WH002-F01/R03-B01')
await move('Pick')
await post('Stage',{id:'A'})
await post('Record',{kind:'Vehicle',name:'T123 ABC',driver:'driver@test.com'})
await post('Invite',{email:'driver@test.com',role:'Driver'})
await call('driver',opsFirm,{action:'Join'})
await post('Allocate',{vehicle:(await read()).ops.find(x=>x.kind==='Vehicle').id,id:'A',from:'Dar es Salaam',to:'Arusha'})
await move('Dispatch')
await call('driver',opsFirm,{action:'GPS',id:'A',lat:-6,lng:37})
assert.equal((await call('buyer')).mine[0].detail.gps.lat,-6)
for(const [lat,lng] of [[51.5034,-0.1276],[40.758,-73.9855],[35.6812,139.7671],[-33.8688,151.2093],[-23.5614,-46.6559],[0,0]]){
  await call('driver',opsFirm,{action:'GPS',id:'A',lat,lng})
  const position=(await call('buyer')).mine[0].detail.gps
  assert.equal(position.lat,lat)
  assert.equal(position.lng,lng)
}
await call('driver',opsFirm,{action:'GPS',id:'A',lat:91,lng:1},409)
await call('outsider',opsFirm,{action:'GPS',id:'A',lat:1,lng:1},403)
assert.equal((await call('outsider')).mine.length,0)
await call('buyer',opsFirm,{action:'Service',type:'Storage',notes:'Test'})
await post('Resolve',{status:'Approved',id:(await read()).ops.find(o=>o.kind==='Storage').id})
await call('driver',opsFirm,{action:'Deliver',id:'A',proof:'Received by test user'})
assert.equal((await parcel()).status,'Delivered')
assert.equal((await call('buyer')).mine[0].detail.gps,undefined)
await call('driver',opsFirm,{action:'GPS',id:'A',lat:1,lng:1},403)
await post('Charge',{id:'A',amount:'10000'})
await post('Settle',{id:'A',reference:'TEST-001'})
assert.equal((await call('buyer')).mine[0].detail.paid,true)
await call('a','main',{action:'Inspect',id:opsFirm})
await call('a','main',{action:'State',id:opsFirm,revision:(await call('a','main')).directory.find(x=>x.id===opsFirm).revision,state:'Suspended'})
await call('log',opsFirm,null,403)
await call('a','main',{action:'State',id:opsFirm,revision:(await call('a','main')).directory.find(x=>x.id===opsFirm).revision,state:'Active'})
console.log(n,'requests passed including operations')
const slots=Array.from({length:8},(_,i)=>[22+(i%4)*15.8,i<4?14:55])
let params={floor:'WH001-F01',positions:slots,revision:0}
await post('Position',params)
await post('Position',params,409)
await call('driver',opsFirm,{action:'Position',...params,revision:1},403)
params.revision=1
slots[0]=[22,16]
await post('Position',params)
assert.equal((await read()).layouts[0].positions[0][1],16)
await post('Position',{...params,floor:'WH002-F01',revision:0})
assert.equal((await read()).layouts.length,2)
assert.equal((await call('a','main')).layouts.length,0)
slots[0]=slots[1]
await post('Position',{...params,revision:2},409)
slots[0]=[1,65]
await post('Position',{...params,revision:2},409)
assert.equal((await read()).layouts[0].revision,2)
console.log(n,'API requests verified')
for (const kind of ['Agent','Company']) {
  const key=(await call('acct',null,{action:'Create',name:'Test '+kind,kind})).firm
  const send=(data,status=200)=>call('acct',key,data,status)
  const first=await send()
  const edit={action:'EditAccount',name:'New '+kind,billingEmail:'billing@test.com',address:'Dar',phone:'+255 123',revision:first.accountRevision}
  await send({...edit,billingEmail:'bad'},409)
  await send(edit)
  await send(edit,409)
  const changed=await send()
  assert.equal(changed.profile.phone,edit.phone)
  assert.equal(changed.name,edit.name)
  assert.equal(changed.contact,'acct@test.com')
  await send({action:'Subscribe',plan:'Starter',revision:first.accountRevision},409)
  await send({action:'Subscribe',plan:'Starter',revision:changed.accountRevision})
  const upgraded=await send()
  assert.equal(upgraded.effective,'Starter')
  assert.equal(upgraded.bills.find(x=>x.status==='Open').contact,'billing@test.com')
  for (const name of ['manager1','viewer2','viewer3'])
    await send({action:'Invite',email:name+'@test.com',role:name==='manager1'?'Manager':'Viewer'})
  await call('manager1',key,{action:'Join'})
  await call('manager1',key,edit,403)
  await send({action:'Subscribe',plan:'Agent'},409)
  await send({action:'Remove',email:'viewer3@test.com'})
  await send({action:'Subscribe',plan:'Agent'})
  await send(rec)
  await send(card)
  const down=await send()
  assert.equal(down.effective,'Agent')
  assert.equal(down.bills.filter(x=>x.status==='Open').length,1)
  assert.equal(down.bills.find(x=>x.status==='Open').amount,49000)
  const del={action:'DeleteAccount',confirmName:edit.name,acknowledged:true,revision:down.accountRevision}
  await call('manager1',key,del,403)
  await call('a','main',del,403)
  await send({...del,acknowledged:false},409)
  await send({...del,confirmName:'wrong'},409)
  await send({...del,revision:1},409)
  assert.equal((await send()).parcels.length,1)
  await send(del)
  await send(undefined,403)
  assert.equal((await call('acct')).accounts.length,0)
  for (const table of ['staff','stock','operations','bin_cards','rack_positions','quotes'])
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM '+table+' WHERE firm=?').get(key).n,0)
  assert(sql.prepare('SELECT id FROM bills WHERE firm=?').get(key))
  assert(sql.prepare('SELECT detail FROM audit WHERE firm=?').get(key))
  assert.equal((await read()).layouts.length,2)
}
console.log(n,'requests passed including both account types')
for (const kind of ['Company','Agent']) {
 const key=(await call('customer',null,{action:'Create',name:'Initial',kind})).firm
 const target=async()=> (await call('a','main')).directory.find(row=>row.id===key)
 const act=async(action,payload={},status=200)=>call('a',key,{action,revision:(await target()).revision,...payload},status)
 const login=()=>call('customer',key)
 const profile={name:'Test '+kind,phone:'555',address:'Dodoma',billingEmail:'billing@test.com'}
 for (const action of ['AdminSubscribe','AdminRequest','AdminDeleteAccount','AdminEditAccount','State']) {
   await call('customer',key,{action,id:key,state:'Suspended',revision:0},403)
   await call('a','main',{action,id:'main',state:'Suspended',revision:0},403)
 }
 await act('AdminEditAccount',profile)
 assert.equal((await login()).bills[0].contact,profile.billingEmail)
 assert.equal((await target()).profile.address,profile.address)
 assert.equal((await target()).contact,'customer@test.com')
 await act('AdminEditAccount',{...profile,revision:0},409)
 await act('AdminSubscribe',{plan:'Business'})
 assert.equal((await login()).effective,'Business')
 await call('customer',key,rec)
 assert.equal((await target()).monthly,1)
 await act('State',{id:key,state:'Suspended'})
 await call('customer',key,undefined,403)
 assert.equal((await target()).state,'Suspended')
 await act('AdminEditAccount',{...profile,address:'Tanga'})
 await act('AdminSubscribe',{plan:'Starter'})
 assert.equal((await target()).state,'Suspended')
 await act('State',{id:key,state:'Active'})
 assert.equal((await login()).profile.address,'Tanga')
 assert.equal((await login()).bills.find(b=>b.status==='Open').amount,149000)
 assert.equal((await login()).parcels.length,1)
 await act('AdminSubscribe',{plan:'Enterprise'},409)
 await act('AdminRequest')
 await call('a','main',{action:'Quote',id:key,price:1100000,seats:150,cap:5000})
 await act('AdminSubscribe',{plan:'Enterprise'})
 assert.equal((await login()).limit,150)
 for(const user of ['alex','tim','jack'])await call('customer',key,{action:'Invite',role:'Viewer',email:user+'@test.com'})
 await act('AdminSubscribe',{plan:'Agent'},409)
 await act('State',{id:key,state:'Suspended'})
 await act('AdminDeleteAccount',{confirmName:'Wrong',acknowledged:true},409)
 await act('AdminDeleteAccount',{confirmName:profile.name},409)
 await act('AdminDeleteAccount',{confirmName:profile.name,acknowledged:true})
 assert.equal(await target(),undefined)
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM stock WHERE firm=?').get(key).n,0)
 assert.equal(sql.prepare('SELECT actor FROM audit WHERE firm=? AND detail LIKE ?').get(key,'Workspace deleted%').actor,'admin@test.example')
 assert.equal((await read()).layouts.length,2)
}
console.log(n,'total API requests including platform management')
const tenant=(await call('issuer',null,{action:'Create',name:'Company test'})).firm
const issue=(action,d={},status=200)=>call('issuer',tenant,{action,...d},status)
const doc={kind:'Receipt',style:'Minimal',date:'2026-12-29',due:'',reference:'TEST',client:'A',address:'',notes:'',terms:'',signer:'',title:'',tax:18,shipping:500,lines:[{text:'Freight',qty:2,rate:50000}]}
const save=(fields={},status=200)=>issue('SaveDocument',{doc:{...doc,...fields}},status)
const catalog=await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(readFileSync('app/plans.ts','utf8'))))
assert.equal(catalog.totals(doc).total,118500)
const logos=new Map()
env.BUCKET={put:(k,v)=>logos.set(k,v),get:k=>logos.has(k)?{body:logos.get(k),arrayBuffer:async()=>logos.get(k).buffer}:null,delete:k=>logos.delete(k)}
env.MAPBOX_PUBLIC_TOKEN='test-only-routing-value'
await issue('Logo',{image:'invalid'},409)
const png=(await (await import('sharp')).default({create:{width:45,height:30,channels:3,background:'blue'}}).png().toBuffer()).toString('base64')
const publish={action:"PublishWebsite",site:{heading:"Swahivo Logistics",darkLogo:'data:image/png;base64,'+png,ignored:"private"}}
await call('issuer',tenant,publish,403)
await call('a','main',publish,403,'Manager')
await call('a','main',{...publish,site:{lightLogo:'javascript:alert(1)'}},409)
await call('a','main',publish)
const readSite=await (await api.GET(new Request("https://example.com/api/store?website=1"))).json()
assert.equal(readSite.heading,publish.site.heading)
assert.equal(readSite.darkLogo,publish.site.darkLogo)
assert.equal(readSite.ignored,undefined)
logos.delete('website/settings-v1.json')
await issue('Logo',{image:png,previewOnly:true})
assert.equal(logos.size,0)
await issue('Logo',{image:png})
const fetchLogo=async(user,key)=>api.GET(new Request('https://example.com/api/store?firm='+key+'&logo=1',{headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@test.com'}}))
assert.equal(Buffer.from(await (await fetchLogo('issuer',tenant)).arrayBuffer()).toString('base64'),png)
assert.equal((await fetchLogo('b',tenant)).status,403)
assert(!JSON.stringify(await call('issuer',tenant)).includes('test-only-routing-value'))
assert(!JSON.stringify(await call('issuer')).includes('test-only-routing-value'))
await call('issuer',tenant,{...rec,from:'-6,39',to:'-4,38',client:'recipient@test.com'})
await issue('Invite',{role:'Warehouse Manager',email:'warehouse@test.com'})
await call('warehouse',tenant,{action:'Join'})
await issue('Invite',{role:'Viewer',email:'readonly@test.com'})
await call('readonly',tenant,{action:'Join'})
const pkg=(await call('warehouse',tenant)).parcels[0]
const note={action:'ScanNote',id:pkg.id,note:'Count · 3 cartons',history:pkg.history}
await call('warehouse',tenant,note)
await call('warehouse',tenant,{...note,history:'old'},409)
await call('readonly',tenant,note,403)
await call('readonly',tenant,{action:'ScanHistory',id:'A'},403)
await call('warehouse',tenant,{action:'Logo',image:''},403)
assert.equal((await issue('ScanHistory',{id:'A'}))[0].note,note.note)
assert.equal((await call('issuer',tenant)).parcels[0].history,pkg.history)
assert(!JSON.stringify(await call('recipient')).includes(note.note))
await call('warehouse',tenant,{action:'SaveDocument',doc},403)
await call('warehouse',tenant,{action:'SaveDocument',doc:{...doc,kind:'Packing list'}})
await save({reference:''},409)
await save({lines:[]},409)
await save({tax:-1},409)
const savedReceipt=await save()
assert.equal((await issue('Document',{number:savedReceipt.number})).company,'Company test')
await call('b',f,{action:'Document',number:savedReceipt.number},403)
await call('warehouse',tenant,{action:'Document',number:savedReceipt.number},403)
await call('readonly',tenant,{action:'DocumentList'},403)
for (let [i,plan] of Object.keys(catalog.plans).entries()){
 if(i===4){await issue('Request');await call('a','main',{action:'Quote',id:tenant,seats:150,cap:9000,price:1500000})}
 if(i)await issue('Subscribe',{plan})
 for(const x of catalog.papers)await save({kind:x.name},x.tier>i+1?403:200)
 for(const x of catalog.designs)await save({style:x.name},x.tier>i+1?403:200)
}
assert((await issue('DocumentList')).length>20)
await issue('Logo',{image:''})
assert.equal(logos.size,0)
const origFetch=globalThis.fetch
globalThis.fetch=async()=>Response.json({routes:[{geometry:{type:"LineString",coordinates:[[39,-6],[38,-4]]},distance:4000,duration:600.2,token:'private'}]})
const road=await issue('Road',{id:'A'})
assert.equal(road.route.distance,4000)
assert(!JSON.stringify(road).includes('private'))
await call('readonly2',tenant,{action:'Road',id:'A'},403)
const mockRoutes=globalThis.fetch
globalThis.fetch=async(url,options)=>url.includes("/tiles/")?new Response(new Uint8Array([1,2,3]),{headers:{"Content-Type":"image/jpeg"}}):mockRoutes(url,options)
const mapped=await issue("ShipmentMap",{id:"A"})
assert.deepEqual(mapped.route.geometry.coordinates,[[39,-6],[38,-4]])
assert.deepEqual(mapped.a,[39,-6])
assert.deepEqual(mapped.b,[38,-4])
globalThis.fetch=async url=>{
 assert(url.startsWith('https://api.mapbox.com/search/geocode/v6/forward?'))
 return Response.json({features:[{geometry:{coordinates:[139.7671,35.6812]}}]})
}
assert.deepEqual((await issue("FindPlace",{place:"Tokyo"})).point,[139.7671,35.6812])
globalThis.fetch=async(url,options)=>url.includes("/tiles/")?new Response(new Uint8Array([1,2,3]),{headers:{"Content-Type":"image/jpeg"}}):mockRoutes(url,options)
assert.equal(mapped.route.duration,600)
assert(!JSON.stringify(mapped).includes("test-only-routing-value"))
await call("readonly2",tenant,{action:"ShipmentMap",id:"A"},403)
await issue("CheckMaps",{},403)
for(let city=0;city<6;city++){
 const test=await call('a','main',{action:'CheckMaps',city})
 assert.equal(test.roadStatus,'Ready');assert.equal(test.mapStatus,'Ready')
 assert.equal(test.route.duration,600)
}
globalThis.fetch=async(url,options)=>url.includes('/tiles/')?new Response('not authorized',{status:403}):mockRoutes(url,options)
const partialMap=await issue('ShipmentMap',{id:'A'})
assert.equal(partialMap.route.duration,600)
assert.equal(partialMap.image,undefined)
globalThis.fetch=async()=>Response.json({error:{message:'IP address not allowed',details:[{reason:'ACCESS_DENIED'}]}},{status:403})
const denied=await call('a','main',{action:'CheckMaps'})
assert.equal(denied.roadStatus,"HTTP 403")
assert.equal(denied.route,null)
globalThis.fetch=origFetch
console.log(n,'total requests including documents, plan limits, scan log, routing and branding')
for(const r of ['Owner','Manager','Viewer','Driver','Warehouse Manager','Branch Manager','Dispatcher','Company Admin','Customer Service','Warehouse Operator','Operator','Accountant']){
 const view=await call('a','main',null,200,r)
 assert(!view.admin && !view.directory.length && !view.queue.length)
 if(r!=='Owner')assert(!view.profile && !view.bills.length)
 if(!['Owner','Manager','Company Admin'].includes(r)){
   assert.equal(view.members.length,0)
   await call('a','main',{action:'Invite',email:'qa@example.com',role:'Viewer'},403,r)
 }
 if(!['Owner','Manager','Company Admin','Accountant'].includes(r))assert(view.parcels.every(p=>!p.d.charge&&!p.d.paid))
 if(['Driver','Accountant','Viewer'].includes(r))await call('a','main',{...rec,id:'BLOCKED'},403,r)
 await call('a','main',{action:'Inspect',id:'main'},403,r)
}
console.log(n+' requests passed including the full role matrix')

// Separate authenticated identities in isolated SQL, without an owner role override.
const firms12=[]
const roles12=Object.keys(catalog.permissions)
const logins=[]
for(const suffix of ['north','south']){
 const user='owner-'+suffix
 const firm=(await call(user,null,{action:'Create',name:'Freight '+suffix,kind:suffix==='north'?'Company':'Agent'})).firm
 firms12.push(firm)
 const send=(action,payload={})=>call(user,firm,{action,...payload})
 await send('Subscribe',{plan:'Professional'})
 await send('Logo',{image:png})
 await send('Receive',{...rec,product:'Private-'+suffix,client:'client-'+suffix+'@test.com'})
 await send('Receive',{...rec,id:'UNASSIGNED',spot:null,product:'Other-'+suffix})
 const invoice=await send('SaveDocument',{doc:{...doc,client:'Client-'+suffix}})
 await send('Record',{kind:'Vehicle',name:'Truck-'+suffix,driver:'driver-'+suffix+'@test.com'})
 await send('Allocate',{id:'A',vehicle:(await call(user,firm)).ops.find(o=>o.kind==='Vehicle').id})
 for(const role of roles12){
   const uid=role.toLowerCase().replaceAll(' ','-')+'-'+suffix
   if(role!=='Owner'){
     await send('Invite',{email:uid+'@test.com',role})
     const invited=await call(uid)
     assert.equal(invited.invites[0].role,role)
     assert.equal(invited.accounts.length,0)
     await call(uid,firm,null,403)
     await call(uid,firm,{action:'Join'})
   }
   logins.push({uid,firm,suffix,role,number:invoice.number})
 }
 logins.push({uid:'client-'+suffix,firm,suffix,role:'Customer',number:invoice.number})
}
const {assertLanding}=(await import('./render.cjs')).default
const adminSession=await call('a')
assertLanding(adminSession,await call('a','main'),'Super Admin')
assert.deepEqual(catalog.landing(adminSession),{firm:'main',role:'Super Admin'})
for(const {uid,firm,suffix,role,number} of logins){
 const foreign=firms12.find(k=>k!==firm)
 const login=await call(uid)
 assert.deepEqual(login.providers.map(f=>f.id),[firm])
 const home={firm:role==='Customer'?'':firm,role}
 assert.deepEqual(catalog.landing(login),home)
 assert.deepEqual(catalog.landing(login,foreign),home)
 if(role==='Customer'){
   assertLanding(login,null,role)
   assert.equal(login.mine.length,1)
   assert.equal(login.mine[0].product,'Private-'+suffix)
   await call(uid,firm,null,403)
 }else{
   const page=await call(uid,firm)
   assertLanding(login,page,role==="Owner"?page.kind:role)
   assert.equal(page.me,role)
   assert(!page.admin && !page.directory.length)
   assert.equal(page.parcels.length,role==='Driver'?1:2)
   assert.equal(page.parcels.find(p=>p.id==='A').product,'Private-'+suffix)
   if(role==='Driver')await call(uid,firm,{action:'ScanHistory',id:'UNASSIGNED'},403)
   if(page.canPaper && ['Owner','Company Admin','Manager','Accountant'].includes(role)){
     await call(uid,firm,{action:'Document',number:logins.find(l=>l.firm===foreign).number},403)
   }
 }
 await call(uid,foreign,null,403)
 await call(uid,foreign,null,403,'Owner')
 assert.equal((await fetchLogo(uid,foreign)).status,403)
 for(const request of [{action:'DocumentList'},{action:'Document',number},{action:'ScanHistory',id:'A'},
  {action:'Receive',...rec,id:'ILLEGAL'},{action:'Role',email:'test@example.com',role:'Manager'},
  {action:'Road',id:'A'},{action:'Service',type:'Pickup',notes:'Foreign request'},{action:'Join'},
  {action:'Subscribe',plan:'Business'},{action:'Inspect',id:foreign}]){
   await call(uid,foreign,request,403)
 }
}
const [north,south]=firms12
await call('owner-north',north,{action:'Role',email:'manager-north@test.com',role:'Viewer'})
assert.equal(catalog.landing(await call('manager-north')).role,'Viewer')
await call('manager-north',north,{...rec,id:'BLOCKED'},403)
await call('owner-north',north,{action:'Remove',email:'manager-north@test.com'})
await call('manager-north',north,null,403)
assert.equal((await call('manager-north')).providers.length,0)
await call('client-south',south,{action:'Service',type:'Storage',notes:'linked request'})
await call('a','main',{action:'State',id:south,state:'Suspended',revision:(await call('owner-south',south)).accountRevision})
const frozen=await call('client-south')
assert(!frozen.providers.length&&!frozen.requests.length&&!frozen.mine.length)
await call('driver-south',south,null,403)
assert.equal((await call('owner-north',north)).parcels.length,2)
console.log(n+' requests, '+(logins.length+1)+' distinct isolation identities including Super Admin, Company, Agent and customers')

// Auth tests use the production request handler with no gateway headers on local sign-ins.
const authCall=async(body,cookie='',status=200,admin=false)=>{
 const req=new Request('https://site.test/api/store',{method:body?'POST':'GET',headers:{'content-type':'application/json',cookie,...admin?{'oai-authenticated-user-id':'a','oai-authenticated-user-email':'admin@test.example'}:{}},body:body?JSON.stringify(body):undefined})
 const response=await api.GET(req)
 const data=await response.json()
 assert.equal(response.status,status,body?.auth+' '+data.error)
 n++
 return {...data,cookie:response.headers.get('set-cookie')?.split(';')[0]}
}
const ask=async(email,kind,purpose='register')=>{
 await authCall({auth:'request',email,kind,purpose,name:'Acme Warehouse'})
 const queue=await authCall({auth:'queue'},'',200,true)
 const {nonce}=queue.items.find(x=>x.email===email)
 return (await authCall({auth:'issue',nonce},'',200,true)).code
}
const pass=crypto.randomUUID()
await authCall({auth:'queue'},'',403)
for(const kind of ['Company','Agent','Staff','Customer']){
 const email='signin-'+kind.toLowerCase()+'@test.com'
 if(kind==='Staff')await call('owner-north',north,{action:'Invite',email,role:'Accountant'})
 const code=await ask(email,kind)
 const fields={auth:'activate',password:pass,email,code}
 await authCall({...fields,code:'invalid'},'',403)
 const first=await authCall(fields)
 assert(first.cookie?.startsWith('__Host-swahivo='))
 await authCall(fields,'',403)
 const session=await authCall(null,first.cookie)
 assert.equal(session.loginKind,kind)
 assert.equal(catalog.landing(session).role,kind==='Staff'?'Accountant':kind==='Customer'?'Customer':'Owner')
 if(kind==='Agent'||kind==='Company')assert.equal(session.accounts[0].kind,kind)
 await authCall({auth:'queue'},first.cookie,403)
 await authCall({action:'DocumentList',firm:south},first.cookie,403)
 const signIn={auth:'login',email,password:pass}
 await authCall({...signIn,password:crypto.randomUUID()},'',401)
 const second=await authCall(signIn)
 await authCall({auth:'logout'},first.cookie)
 await authCall(null,first.cookie,401)
 const newPass=crypto.randomUUID()
 const reset={auth:'reset',email,password:newPass,code:await ask(email,kind,'reset')}
 await authCall(reset)
 await authCall(reset,'',403)
 await authCall(null,second.cookie,401)
 await authCall(signIn,'',401)
 await authCall({...signIn,password:newPass})
}
console.log(n+' requests including activation, login, logout, code replay, reset and revocation')
env.AUTH_FROM_EMAIL='no-reply@example.invalid'
env.RESEND_API_KEY='test-only'
let mailed=''
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://api.resend.com/emails')
 const data=JSON.parse(options.body)
 assert.deepEqual(data.to,['mail@test.invalid'])
 mailed=data.text.match(/[a-f0-9]{24}/)[0]
 return Response.json({id:'test'})
}
const automated={auth:'request',email:'mail@test.invalid',kind:'Customer',purpose:'register'}
assert((await authCall(automated)).automatic)
await authCall({...automated,auth:'activate',code:mailed,password:pass})
await authCall({...automated,purpose:'reset'})
await authCall({...automated,auth:'reset',code:mailed,password:crypto.randomUUID()})
globalThis.fetch=origFetch
console.log(n+' requests including simulated email delivery')
await authCall({auth:"demo",role:"Company"},"",403)
await authCall({auth:"demo",role:"Super Admin"},"",403,true)
for(const role of ["Company","Agent","Customer",...Object.keys(catalog.permissions).filter(r=>r!=="Owner")]){
 const {cookie}=await authCall({auth:"demo",role},"",200,true)
 await authCall(null,cookie,403)
 const demo=await authCall(null,cookie,200,true)
 assert.equal(demo.demo,role)
 assert.equal(demo.admin,false)
 if(role==="Customer")assert.equal(demo.mine[0].id,"DEMO-1001")
 else assert.equal(demo.accounts[0].role,["Agent","Company"].includes(role)?"Owner":role)
 const target=demo.accounts[0]?.id || demo.providers[0].id
 const read=await api.GET(new Request("https://site.test/api/store?firm="+encodeURIComponent(target),{headers:{cookie,"oai-authenticated-user-id":"a","oai-authenticated-user-email":"admin@test.example"}}))
 assert.equal(read.status,role==="Customer"?403:200,role)
 const workspace=role==="Customer"?null:await read.json()
 assertLanding(demo,workspace,role)
 if(workspace){
   assert.equal(workspace.admin,false)
   assert.equal(workspace.members.length>0,role!=="Agent" && catalog.permissions[workspace.me].includes("Team"),role)
   assert.equal(workspace.accountRevision!==undefined,workspace.me==="Owner")
   assert.equal(workspace.parcels.length,role==="Agent"?0:1)
 }
 await authCall({action:"Inspect",firm:target,id:"main"},cookie,403,true)
 await authCall({action:"DocumentList",firm:"main"},cookie,403,true)
}
console.log(n+" checks including 14 demo identities")
