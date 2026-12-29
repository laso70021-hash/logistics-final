const requireHere=require('module').createRequire(process.cwd()+'/package.json'),ts=requireHere('typescript'),react=requireHere('react'),render=requireHere('react-dom/server').renderToStaticMarkup,fs=require('fs'),assert=require('assert')
function load(path){
let source=fs.readFileSync(path,'utf8').replace('export default function App','export {Workspace,Paper,DocumentCenter,ScanLog};function App')
let code=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
let out={};new Function('exports','require',code)(out,p=>p==='./plans'?load('app/plans.ts'):p==='react'?{...react,useState:v=>[idx in values?values[idx++]:more(v),()=>{}]}:requireHere(p));return out}
let idx,values;function more(v){idx++;return v}
let {Workspace,Paper,DocumentCenter,ScanLog}=load('app/page.tsx')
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
    const dashboard=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'demo'}))
    assert(dashboard.includes(kind+' Dashboard'))
    for(const control of ['Edit account','Upgrade','Downgrade','Delete account'])
      assert.equal(dashboard.includes(control),me==='Owner',control+' · '+me)
  }
}
console.log('Dashboard controls verified for both account types')
for(const kind of ['Company','Agent']){
 const entry={name:'Target '+kind,id:'target',kind,plan:'Starter',contact:'target@test.com',state:'Active',seats:2,volume:15,monthly:3}
 for(const [modal,expected] of Object.entries({'':'Manage Target','Manage account':'Delete account','Edit account':'Billing email','Upgrade':'Business · TZS','Downgrade':'Agent · TZS','Delete account':'15 shipments','Suspend':'Suspend account','Reactivate':'Reactivate account'})){
   idx=0;values=[{...account,directory:[entry]},'','',data,12]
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
idx=0;values=[{...account,admin:false,logo:'demo',canPaper:true},'','',data,23]
const settings=render(react.createElement(Workspace,{session:{accounts:[],invites:[]},firm:'branded'}))
assert(!/Mapbox|SWAHIVO|Cloudflare|Leaflet|SQLite/.test(settings))
assert(settings.includes('businessLogo')&&settings.includes('Document Center'))
console.log('84 design combinations, document library and subscriber branding verified')
