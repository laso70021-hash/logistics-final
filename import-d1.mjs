// Use only with a consistent SQLite backup of the frozen D1 database.
// First apply the repository migrations to an empty, isolated Neon branch.
// node import-d1.mjs /private/snapshot.sqlite defaults to a rollback rehearsal.
// Add --commit only after reviewing counts. Keep the original D1 and R2 backups.
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { Client } from '@neondatabase/serverless'
const tables='audit bills bin_cards documents firms login_limits login_requests login_sessions login_users operations parcels quotes rack_positions scan_notes staff stock'.split(' ')
const q=s=>'"'+s.replaceAll('"','""')+'"'
// --verify compares the original snapshot with production without inserting records.
export async function transfer(db,pg,commit=false,verifyOnly=false){
 if(commit&&verifyOnly)throw Error("Choose verification or import")

 db.exec('BEGIN')
 try {
  const names=db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(t=>t.name).filter(n=>!/^(_|sqlite_|d1_)/.test(n))
  if(names.join()!==tables.join())throw Error('Unexpected source schema')
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Invalid snapshot')
  await pg.query(verifyOnly?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN')
  try {
   await pg.query('SET LOCAL search_path TO public, pg_catalog')
   await pg.query("SET LOCAL lock_timeout='5s'")
   if(!verifyOnly)await pg.query('LOCK TABLE '+tables.map(q).join(',')+' IN ACCESS EXCLUSIVE MODE')
   if(!verifyOnly)for(const t of tables)if((await pg.query('SELECT 1 FROM '+q(t)+' LIMIT 1')).rows.length)throw Error('Destination is not empty: '+t)
   const counts={}
   for(const t of tables){
    if(!verifyOnly&&(t==='parcels'||t==='stock'))await pg.query('ALTER TABLE '+q(t)+' ALTER COLUMN weight TYPE DOUBLE PRECISION')
    const fields=db.prepare('PRAGMA table_info('+q(t)+')').all().map(c=>c.name)
    const cols=fields.map(q).join(',')
    const typed=v=>v===null?null:String(v)
    const canonical=r=>JSON.stringify(fields.map(k=>typed(r[k])))
    const expected=[]
    for(const row of db.prepare('SELECT '+cols+' FROM '+q(t)).iterate()){
     const values=fields.map(k=>row[k])
     if(values.some(v=>v!==null&&typeof v!=='string'&&!(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER)))throw Error('Unsupported value in '+t)
     if(!verifyOnly)await pg.query('INSERT INTO '+q(t)+' ('+cols+') VALUES ('+values.map((_,i)=>'$'+(i+1)).join(',')+')',values)
     expected.push(canonical(row))
    }
    const copied=(await pg.query('SELECT '+cols+' FROM '+q(t))).rows.map(canonical).sort()
    expected.sort()
    if(copied.length!==expected.length||expected.some((v,i)=>v!==copied[i]))throw Error('Verification failed: '+t)
    counts[t]=copied.length
   }
   await pg.query(commit?'COMMIT':'ROLLBACK')
   return {committed:commit,verified:true,counts}
  }catch(e){await pg.query('ROLLBACK');throw e}
 }finally{db.exec('ROLLBACK')}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const connectionString=process.env.DATABASE_URL_UNPOOLED
 if(!connectionString||!process.argv[2])throw Error('Require DATABASE_URL_UNPOOLED and SQLite backup path')
 const db=new DatabaseSync(process.argv[2],{readOnly:true})
 const pg=new Client({connectionString})
 try{await pg.connect();console.log(await transfer(db,pg,process.argv[3]==='--commit',process.argv[3]==='--verify'))}
 catch(e){console.error('Import failed. Check schema, branch emptiness and backup integrity.',e.code||'');process.exitCode=1}
 finally{db.close();await pg.end()}
}
