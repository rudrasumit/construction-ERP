import {upgradeCatalogue} from "./materials.js"
import {balances} from "../src/pilot.js"

export function inspectDatabase(db) {
  const summary={companies:0,users:0,projects:0,orders:0,issues:0}
  const verify=ok=>{if(!ok) summary.issues++}
  verify(db.prepare("PRAGMA integrity_check").get().integrity_check==="ok")
  verify(db.prepare("PRAGMA foreign_key_check").all().length===0)
  for(const row of db.prepare("SELECT id,data FROM companies").iterate()) {
    summary.companies++
    const accounts=db.prepare("SELECT role FROM users WHERE company=?").all(row.id)
    summary.users+=accounts.length
    verify(accounts.some(a=>a.role==="Owner"))
    const data=JSON.parse(row.data)
    upgradeCatalogue(data)
    summary.projects+=data.projects.length
    summary.orders+=data.orders.length
    verify(new Set(data.materials.map(m=>m.code)).size===data.materials.length)
    for(const site of data.sites) verify(data.projects.some(p=>p.id===site.project))
    for(const o of data.orders) {
      verify(data.sites.some(s=>s.id===o.site))
      verify(data.materials.some(m=>m.id===o.materialId && m.unit===o.unit))
      if(o.status==="Ordered") {
        verify(data.suppliers.some(s=>s.id===o.supplier))
        verify(Object.values(balances(o.state,o)).every(n=>Number.isSafeInteger(n) && n>=0))
      }
    }
  }
  return summary
}
