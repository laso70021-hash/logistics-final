const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript'),React=require('react'),sharp=require('sharp')
const render=require('react-dom/server').renderToStaticMarkup
function load(name){
 const s=fs.readFileSync(name,'utf8').replace('(import.meta as any).env?.VITE_NEON_AUTH_URL','""').replace('export default function App','export {Paper,pdfBytes}; function App')
 const code=ts.transpileModule(s,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const out={};new Function('exports','require',code)(out,n=>n==='./plans'?load('app/plans.ts'):require(n));return out
}
const {Paper,pdfBytes}=load('app/page.tsx'),{designs,papers}=load('app/plans.ts')
const dir=process.argv[2]||fs.mkdtempSync(path.join(require('node:os').tmpdir(),'warehouse-print-'))
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const png=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="90"><path d="M10 15H90L59 45H10Z" fill="#007ab2"/><path d="M11 50H60L35 75H11Z" fill="#2c395b"/><text x="95" y="60" font-family="sans-serif" font-weight="bold" font-size="37" fill="#203962">KIFAA</text></svg>')).png().toBuffer()
 fs.writeFileSync(path.join(dir,'sample.png'),png)
 let n=0
 for (const paper of [...papers,{name:'Invoice',stress:true}])for(const design of designs){
   const doc={style:design.name,kind:paper.name,client:'Zanzibar Trading Ltd',address:'Stone Town, Zanzibar',company:'Kifaa Freight',contact:'freight@example.com · Dar es Salaam',date:'2026-12-29',due:'2027-01-14',number:'INV-10032',reference:'SHP-4487',terms:'Payment due within 16 days. Please include your invoice number.',signer:'A. Juma',lines:['Freight handling','Customs clearance','Pallet storage','Packing and labeling','Local transport','Door delivery'].map((text,i)=>({text,qty:i+1,rate:(i+1)*5000})),tax:18,shipping:15000}
   if(paper.stress){doc.lines=Array.from({length:40},(_,i)=>({text:('Fragile goods shipment '+i+' ').repeat(7),qty:100,rate:90000}));doc.notes='Long text — handover and delivery. '.repeat(110);doc.terms='Terms of service. '.repeat(50)}
   const html=render(React.createElement(Paper,{doc,logo:'data:image/png;base64,'+png.toString('base64')}))
   const pages=html.match(/<svg[\s\S]*?<\/svg>/g)
   assert.equal(pages.length>1,!!paper.stress,doc.kind+" "+doc.style)
   const jpg=[]
   for(const page of pages){
     assert(!/NaN|Infinity/.test(page))
     const svg=page.replace('width="595" height="842"','width="1785" height="2526"')
     jpg.push(await sharp(Buffer.from(svg)).flatten({background:'white'}).jpeg({quality:96}).toBuffer())
   }
   const pdf=Buffer.from(await pdfBytes(jpg).arrayBuffer())
   assert(pdf.toString('latin1').includes('/Count '+pages.length+' '))
   fs.writeFileSync(path.join(dir,(paper.code||'long')+'-'+design.name+'.pdf'),pdf)
   n++
 }
 console.log(n,'A4 samples generated')
}
run().catch(e=>{console.error(e);process.exit(1)})
