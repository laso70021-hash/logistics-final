const requireHere=require('module').createRequire(process.cwd()+'/package.json'),ts=requireHere('typescript'),react=requireHere('react'),render=requireHere('react-dom/server').renderToStaticMarkup,fs=require('fs'),assert=require('assert')
function load(path){
let source=fs.readFileSync(path,'utf8').replace('export default function App','export {Workspace};function App')
let code=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
let out={};new Function('exports','require',code)(out,p=>p==='./plans'?load('app/plans.ts'):p==='react'?{...react,useState:v=>[idx in values?values[idx++]:more(v),()=>{}]}:requireHere(p));return out}
let idx,values;function more(v){idx++;return v}
let {Workspace}=load('app/page.tsx')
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
