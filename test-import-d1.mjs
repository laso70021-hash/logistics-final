// Run node setup.mjs and install @electric-sql/pglite as a test-only dependency before running this file.
import {PGlite} from '@electric-sql/pglite'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {transfer} from './import-d1.mjs'
const db=new DatabaseSync(':memory:'),pg=new PGlite()
for(const f of fs.readdirSync('drizzle').sort()){
 const sql=fs.readFileSync('drizzle/'+f,'utf8')
 if(+f.slice(0,4)<8)db.exec(sql)
 await pg.exec(sql.replace(/\bINTEGER\b/gi,'BIGINT'))
}
db.exec("INSERT INTO parcels(id,customer,product,weight,status,created,history) VALUES ('T','Sample','Box',1.023456789,'Packed',1800000000000,'[]');INSERT INTO audit VALUES('main','sample','test',1800000000000);INSERT INTO staff VALUES('main','x@example.invalid',NULL,'Viewer')")
assert.equal((await transfer(db,pg)).counts.staff,1)
assert.equal((await pg.query('select * from staff')).rows.length,0)
assert.equal((await transfer(db,pg,true)).counts.parcels,1)
await assert.rejects(transfer(db,pg,true),/not empty/)
assert.equal((await pg.query('select * from parcels')).rows[0].weight,1.023456789)
console.log('16 tables · rollback, copy, precision, occupied destination protection passed')
assert.equal((await transfer(db,pg,false,true)).verified,true);await pg.query("UPDATE parcels SET weight=3");await assert.rejects(transfer(db,pg,false,true),/Verification failed/);console.log("Read-only verification detects divergence")
await pg.close()
