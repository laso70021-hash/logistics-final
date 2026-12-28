import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const sql=new DatabaseSync(':memory:')
for(let f of ['0000_storage','0001_business','0002_operations','0003_rack_positions'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
function stmt(s,v=[]){return {bind:(...args)=>stmt(s,args),run:()=>({meta:sql.prepare(s).run(...v)}),first:()=>sql.prepare(s).get(...v),all:()=>({results:sql.prepare(s).all(...v)})}}
globalThis.env={WAREHOUSE_OWNER:'admin@test.example',DB:{prepare:stmt,batch:x=>x.map(i=>i.run())}}
const code=readFileSync('app/plans.ts','utf8')+'\n'+readFileSync('app/api/store/route.ts','utf8').split('\n').slice(2).join('\n')
const api=await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(code)))
let n=0
async function call(u,firm,body,status=200){
let r=await api.GET(new Request('https://site.test/api/store'+(firm?'?firm='+firm:''),{method:body?'POST':'GET',headers:{'content-type':'application/json',...u?{'oai-authenticated-user-id':u,'oai-authenticated-user-email':u==='a'?'admin@test.example':u+'@test.com'}:{}},body:body?JSON.stringify({...body,firm}):undefined}))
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
await call('c',f,{...rec,id:'C',spot:null},403)
await call('d',f,{...rec,id:'D',spot:null})
let hist=(await get()).parcels.find(x=>x.id==='A').history
await call('d',f,{action:'Dispatch',spot:null,id:'A',history:hist},403)
await call('d',f,{action:'Store',spot:'R08-B12',id:'A',history:hist})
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
assert.equal((await call('outsider')).mine.length,0)
await call('buyer',opsFirm,{action:'Service',type:'Storage',notes:'Test'})
await post('Resolve',{status:'Approved',id:(await read()).ops.find(o=>o.kind==='Storage').id})
await call('driver',opsFirm,{action:'Deliver',id:'A',proof:'Received by test user'})
assert.equal((await parcel()).status,'Delivered')
await post('Charge',{id:'A',amount:'10000'})
await post('Settle',{id:'A',reference:'TEST-001'})
assert.equal((await call('buyer')).mine[0].detail.paid,'TEST-001')
await call('a','main',{action:'Inspect',id:opsFirm})
await call('a','main',{action:'State',id:opsFirm,state:'Suspended'})
await call('log',opsFirm,null,403)
await call('a','main',{action:'State',id:opsFirm,state:'Active'})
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
