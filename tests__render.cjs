const requireHere=require('module').createRequire(process.cwd()+'/package.json'),ts=requireHere('typescript'),react=requireHere('react'),render=requireHere('react-dom/server').renderToStaticMarkup,fs=require('fs'),assert=require('assert')
function load(path){
let source=fs.readFileSync(path,'utf8').replace('(import.meta as any).env?.VITE_NEON_AUTH_URL','""').replace('export default function App','export {AdminPreview,sampleStore,previewRoles,DemoAccounts,Workspace,Paper,DocumentCenter,ScanLog,Portal,WebsiteEditor,websiteDraft};function App')

let code=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
let out={};new Function('exports','require',code)(out,p=>p==='./plans'?load('app/plans.ts'):p==='react'?{...react,useState:v=>[idx in values?values[idx++]:more(v),()=>{}]}:requireHere(p));return out}
let idx,values;function more(v){idx++;return typeof v==="function"?v():v}
let {Workspace,Paper,DocumentCenter,ScanLog,Portal}=load('app/page.tsx')
let account={email:'a@example.com',me:'Owner',admin:true,effective:'Agent',members:[],audit:[],quotes:[],queue:[],bills:[],used:0,cap:30,limit:3,until:Date.now(),name:'Warehouse'}
let data=[{id:'PKG-1001',customer:'Test',status:'In storage',spot:'R01-B01',history:'[]',created:Date.now(),weight:5}]
for(let page=0;page<28;page++){
idx=0;values=[account,'','',data,page]
let html=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'main'}))
if(page===1){assert.equal((html.match(/aria-label="R0/g)||[]).length,96);assert(html.includes('filled selected'))}
if(page===10){assert(html.includes('999,000'));assert(html.includes('Enterprise'))}
console.log(page,html.length)
}
idx=0;values=[{...account,admin:false,me:'Viewer'},'','',data,1]
let html=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'main'}))
assert(!html.includes('Receive package')&&!html.includes('Move package')&&!html.includes('Billing admin'));console.log('viewer UI passed')
idx=0;values=[{...account,binCards:[{bin:'R01-B02',label:'Fragile',storage:'Dry',notes:'Top only'}]},'','',data,1,'R01-B02']
html=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'main'}))
assert.equal((html.match(/aria-label="Bin WH001/g)||[]).length,12)
assert.equal((html.match(/class="vacant"/g)||[]).length,11)
assert.equal((html.match(/class="hasBox"/g)||[]).length,1)
assert(html.includes('Top only') && html.includes('Edit bin info') && html.includes('Fragile'))
console.log('Shelf selection and card passed')
for(const kind of ['Agent','Company']){
  for(const me of ['Owner','Manager','Viewer']){
    idx=0;values=[{...account,kind,me,admin:false,effective:'Starter',limit:10,cap:150},'','',data,0]
    const dashboard=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'test-firm'}))
    assert(dashboard.includes((me==='Owner'?kind:me)+' Dashboard'))
    idx=0;values=[{...account,kind,me,admin:false,effective:'Starter',limit:10,cap:150},'','',data,10]
    const billing=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'test-firm'}))
    for(const control of ['Edit account','Upgrade','Downgrade','Delete account'])
      assert.equal(billing.includes(control),me==='Owner',control+' · '+me)
  }
}
console.log('Dashboard controls verified for both account types')
for(const kind of ['Company','Agent']){
 const entry={name:'Target '+kind,id:'target',kind,plan:'Starter',contact:'target@test.com',state:'Active',seats:2,volume:15,monthly:3}
 for(const [modal,expected] of Object.entries({'':'Manage Target','Manage account':'Delete account','Edit account':'Billing email','Upgrade':'Business · TZS','Downgrade':'Agent · TZS','Delete account':'15 shipments','Suspend':'Suspend account','Reactivate':'Reactivate account'})){
   idx=0;values=[{...account,directory:[entry]},'','',data,8]
   values[7]=modal;values[20]=entry
   const result=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'main'}))
   assert(result.includes(expected),kind+' '+expected)
 }
}
console.log('16 Super Admin directory and dialog renders passed')
const {papers,designs}=load('app/plans.ts')
for(const paper of papers) for(const design of designs){
 const doc={kind:paper.name,style:design.name,client:'Client 1',company:'Business',lines:[{text:'Freight',qty:3,rate:2000}],tax:10,shipping:400}
 const view=render(react.createElement(Paper,{doc,logo:'/example.png'}))
 assert(view.includes('example.png')&&view.includes(paper.name)&&view.includes('Client 1'))
 assert.equal(view.includes('TZS 7,000'),!paper.cargo)
}
idx=0;values=[]
const documentList=render(react.createElement(DocumentCenter,{account:{tier:2,effective:'Starter'},firm:'test',data:[],finance:true}))
assert(documentList.includes('Proforma invoice')&&documentList.includes('Marketing proposal'))
idx=0;values=[{...account,admin:false,logo:'test-logo',canPaper:true},'','',data,23]
const settings=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'branded'}))
assert(!/Mapbox|SWAHIVO|Cloudflare|Leaflet|SQLite/.test(settings))
assert(settings.includes('businessLogo')&&settings.includes('Document Center'))
console.log('84 design combinations, document library and subscriber branding verified')
for(const [role,admin] of [['Owner',true],['Owner',false],['Viewer',false]]){
  idx=0;values=[{...account,me:'Viewer',admin:false},'','',data,1,'R01-B01','','Dashboard view']
  const session={admin,email:'a@example.com',accounts:[{id:'main',name:'Warehouse',kind:'Company',role},{id:'second',name:'Linked business',kind:'Agent',role:'Dispatcher'}]}
  const markup=render(react.createElement(Workspace,{session,firm:'main'}))
  const picker=markup.split('class="rolePicker"')[1]
  assert(picker && picker.includes('Linked business') && picker.includes('Customer dashboard'))
  assert.equal(picker.includes('Warehouse Manager'),admin)
  assert.equal(picker.includes('Switch role'),admin)
}
console.log('Role switcher renders passed')
const {workspaces,permissions}=load("app/plans.ts")
const sidebars=new Set()
for(const role of Object.keys(workspaces)){
 const admin=role==='Super Admin', me=admin?'Owner':role
 idx=0;values=[{...account,me,admin,kind:'Company',canPaper:permissions[me].some(a=>['Team','Store','Receive','Dispatch','Finance'].includes(a))},'','',data,null]
 const result=render(react.createElement(Workspace,{session:{accounts:[],invites:[],admin},firm:'main'}))
 const aside=result.split('</aside>')[0]
  if(admin)assert(result.includes('<h1>Super Admin Dashboard</h1>')||result.includes('data-dashboard="Super Admin Dashboard"'),role)
  else if(role==='Owner')assert(result.includes('<h1>Company Dashboard</h1>')||result.includes('data-dashboard="Company Dashboard"'),role)
  else assert(result.includes('data-dashboard="'+role+' Dashboard"')||result.includes('<h1>'+role+' Dashboard</h1>'),role)
 assert.equal(aside.includes('Billing Admin'),admin,role)
 assert.equal(aside.includes('Users &amp; Permissions'),permissions[me].includes('Team'),role)
 assert.equal(aside.includes('Invoices &amp; Payments'),!admin && (permissions[me].includes('Team')||me==='Accountant'),role)
 assert.equal(aside.includes('Subscription'),me==='Owner',role)
 if(['Viewer','Driver','Accountant'].includes(me))assert(!result.includes('Create Shipment'))
 sidebars.add(aside)
}
assert.equal(sidebars.size,13)
idx=0;values=[{...account,me:'Owner',admin:false,kind:'Agent'},'','',data,null]
{const agent=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'agent'}));assert(agent.includes('<h1>Agent Dashboard</h1>')||agent.includes('data-dashboard="Agent Dashboard"'))}
console.log('14 company and staff dashboards with navigation verified')

module.exports.assertLanding=function(session,account,expected){
  const {landing}=load("app/plans.ts")
  const home=landing(session)
  idx=0
  values=account?[account,'','',account.parcels,null]:[]
  const markup=render(react.createElement(account?Workspace:Portal,{session,firm:home.firm}))
  if(expected==='Customer')assert(markup.includes('class="customerPortal"')&&markup.includes('My shipments'),expected)
  else assert(/<h1[^>]*>Good (morning|afternoon|evening)/.test(markup)&&markup.includes('data-dashboard="'+expected+' Dashboard"'),expected)
  if(!account)assert(!markup.includes('Warehouse Map'))
  if(expected!=='Super Admin')assert(!markup.includes('Billing Admin'))
  if(expected==='Driver')assert(!markup.includes('UNASSIGNED'))
}

// Private v18 review. Check entry pages without submitting any live data.
{
  const {Website,SignPage,WebsiteEditor,websiteDraft}=load('app/page.tsx')
  const check=(component,props,strings)=>{
    idx=0
    values=[]
    const html=render(react.createElement(component,props))
    for(const expected of strings)assert(html.includes(expected),expected)
  }
  check(Website,{},['/darkLogo.png','/lightLogo.png','/lightIcon.png','href="/signup"','href="/login"','Open menu'])
  check(Website,{page:'pricing'},['TZS 588,000 / year','TZS 11,988,000 / year','No charge','Annual custom service terms','Create your account'])
  check(Website,{page:'product'},['Platform','Team access'])
  check(Website,{page:'help'},['Search help'])
  check(SignPage,{initial:'register'},['Create customer account','Back to sign in'])
  check(SignPage,{initial:'login'},['Sign in','Create customer account'])
  check(SignPage,{initial:'forgot'},['Set or reset password','Email me a secure link'])
  const reloaded=websiteDraft({heading:'Custom',intro:'',features:'',pricing:'',support:'',darkLogo:'retained'})
  assert.equal(reloaded.heading,'Custom')
  assert.equal(reloaded.darkLogo,'retained')
  for(const key of ['intro','features','pricing','support'])assert(reloaded[key].trim().length)
  check(WebsiteEditor,{},['Edit website','View site'])
  console.log('Website, account pages and editor entry passed')
}
for(const panel of [0,1,2,3]){
 idx=0;values=[panel,false,'','']
 const session={mine:[],providers:[],requests:[{id:'r',kind:'Pickup',detail:'{"notes":"Sample request"}',status:'Pending'}],accounts:[{id:'test',name:'Linked workspace',role:'Owner',kind:'Agent'}]}
 const html=render(react.createElement(Portal,{session}))
 if(panel===0)assert(html.includes('class="customerPortal"')&&html.includes('My shipments'))
 assert.equal(html.includes("Sample request"),panel===3)
 assert(!html.includes("Agent dashboard"))
 assert(!html.includes('Switch role'))
}
console.log("Customer dashboard chooser and settings verified")
{
  const {sampleStore,previewRoles,DemoAccounts}=load("app/page.tsx")
 idx=0;values=[]
 const picker=render(react.createElement(DemoAccounts,{guest:true}))
 assert(picker.includes("Super Admin")&&picker.includes("Isolated platform demo"))
 idx=0;values=[]
 const demo=render(react.createElement(load("app/page.tsx").AdminPreview))
 assert(demo.includes("Super Admin Dashboard")&&demo.includes("Confirm demo payment")&&demo.includes("Demo only"))
 assert(!demo.includes("Website editor")&&!demo.includes("Switch role"))
 assert.throws(()=>sampleStore("Company")("main",{action:"Inspect"}))
 console.log("Isolated admin preview passed")
 assert.equal(previewRoles.length,14)
 for(const role of previewRoles){
   assert(picker.includes('>'+role+'<'))
   const read=sampleStore(role),session=read(),firm=session.accounts[0]?.id
   assert.equal(session.admin,false)
   assert.throws(()=>read('main'))
   assert.throws(()=>read(firm,{action:"Invite"}))
   assert.throws(()=>read('',{auth:"gateway"}))
   module.exports.assertLanding(session,firm?read(firm):null,role)
 }
 console.log("14 guest previews, local isolation and write restrictions passed")
}
{
 const {sampleStore,previewRoles}=load("app/page.tsx")
 for(const role of previewRoles){
   const store=sampleStore(role),session=store(),firm=session.accounts[0]?.id||session.providers[0].id
   const get=()=>store(firm),send=(action,params={})=>store(firm,{action,...params})
   const id='QA-100',create=()=>send('Receive',{register:true,id,customer:"Demo",product:"Tea",weight:3})
   const allowed=permissions[session.accounts[0]?.role]||[]
   if(allowed.includes('Receive')){
     create();assert.throws(create)
     assert.equal(get().parcels[0].status,'Registered')
   }else assert.throws(create)
   if(allowed.includes('Store')){
     const move=(action,spot)=>send(action,{id,history:get().parcels[0].history,spot})
     move('Stage');move('Stage');move('Store','R01-B01')
     assert.equal(get().parcels[0].spot,'R01-B01')
     assert.throws(()=>send('Store',{id:'DEMO-1001',spot:'R01-B01',history:get().parcels[1].history}))
     move('Store','R01-B02');move('Pick');move('Stage')
     assert.equal(get().parcels[0].status,'Packed')
     if(allowed.includes('Dispatch')){move('Dispatch');assert.equal(get().parcels[0].status,'Dispatched')}
     else assert.throws(()=>move('Dispatch'))
     send('BinCard',{bin:'R01-B02',revision:0,label:'Tea',storage:'Dry'});assert.equal(get().binCards.length,1)
   }else assert.throws(()=>send('Store',{id:'DEMO-1001',spot:'R01-B01',history:role==='Customer'?'':get().parcels.at(-1).history}))
   if(role==="Customer"){send("Service",{type:"Pickup",name:"Test",notes:"Please collect"});assert.equal(store().requests.length,1)}
   if(role==="Driver"){send("Deliver",{id:"DEMO-1001",proof:"Signed"});assert.equal(get().parcels[0].status,"Delivered")}
   if(role==="Accountant"){send("Settle",{id:"DEMO-1001",reference:"TEST"});assert.equal(get().parcels[0].d.paid,"TEST")}
   if(role==="Dispatcher"){send("Allocate",{id:"DEMO-1001",vehicle:"demo-van"});assert.equal(get().parcels[0].d.vehicle,"Van 01")}
   if(role==="Customer Service"){send("Resolve",{id:get().ops[0].id,status:"Closed"});assert.equal(get().ops[0].status,"Closed")}
   const fresh=sampleStore(role)
   if(role==="Customer")assert.equal(fresh().requests.length,0)
   else{assert.equal(fresh(firm).parcels.length,1);assert.equal(fresh(firm).binCards.length,0)}
 }
 console.log("Interactive demos passed for all 14 roles, including resets, permissions and occupied bins")
}
{
 const {sampleStore,previewRoles}=load("app/page.tsx")
 for(const role of previewRoles){
 const read=sampleStore(role,true),session=read(),firm=session.accounts[0]?.id
 idx=0;values=firm?[read(firm),'','',read(firm).parcels,null]:[]
 const result=render(react.createElement(firm?Workspace:Portal,{session,firm}))
  if(role==='Customer')assert(result.includes('class="customerPortal"'),role)
  else assert(result.includes('summary25')&&result.includes('cards25'),role)
 }
 console.log('14 dashboard previews passed')
}
console.log('All 15 role dashboards verified')
