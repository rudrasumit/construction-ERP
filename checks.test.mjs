import assert from "node:assert/strict"
import {DatabaseSync} from "node:sqlite"
import {inspectDatabase} from "./backend/inspectDatabase.js"
import {attendanceSummary} from "./src/attendance.js"

const rows=["Present","Half day","Leave","Absent","Present"].map((status,i)=>({
  status,date:["2026-01-31","2026-02-01","2026-02-02","2026-02-03","2026-02-04"][i]
}))
assert.deepEqual(attendanceSummary(rows,"2026-01-31","2026-02-03"),{days:1.5,months:[
  {month:"2026-01",days:1,count:1},{month:"2026-02",days:0.5,count:3}
]})
const db=new DatabaseSync(":memory:")
try {
  db.exec(`CREATE TABLE companies(id INTEGER PRIMARY KEY,data TEXT);
    CREATE TABLE users(company INTEGER REFERENCES companies,role TEXT);
    INSERT INTO companies VALUES(1,null);
    INSERT INTO users VALUES(1,'Owner');`)
  const data={projects:[{id:"p"}],sites:[{id:"s",project:"p"}],orders:[
    {site:"s",material:"Cement",status:"Pending",qty:25,rate:300}
  ]}
  const update=db.prepare("UPDATE companies SET data=?")
  update.run(JSON.stringify(data))
  db.exec("SAVEPOINT original")
  const expected={companies:1,users:1,projects:1,orders:1,issues:0}
  assert.deepEqual(inspectDatabase(db),expected)
  data.sites[0].project="missing"
  update.run(JSON.stringify(data))
  db.exec("DELETE FROM users")
  assert.equal(inspectDatabase(db).issues,2)
  db.exec("ROLLBACK TO original")
  assert.deepEqual(inspectDatabase(db),expected)
  assert.equal(db.prepare("SELECT data FROM companies").get().data,JSON.stringify({...data,sites:[{id:"s",project:"p"}]}))
} finally {db.close()}
