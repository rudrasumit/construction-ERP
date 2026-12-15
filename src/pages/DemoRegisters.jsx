import {Link,useLocation,useOutletContext} from "react-router-dom"
import Company from "./Company"
import {recordSiteAction,siteActions} from "../siteRecords"
import {post} from "../pilot"

import {updateTask} from "../tasks"
import {practiceData} from "../demo"

export default function DemoRegisters() {
  const {pilot,setPilot,registers,setRegisters}=useOutletContext()
  const {pathname}=useLocation()
  const data=practiceData(registers,pilot)
  const {sites}=data
  function save(body) {
    const {action,site,qty}=body
    if(action==="Task" || action==="TaskProgress") {
      const task=updateTask(data,body,{role:"Owner",email:"Practice"},crypto.randomUUID())
      setRegisters(prev=>({...prev,tasks:action==="Task"?[...prev.tasks,task]:prev.tasks.map(t=>t.id===task.id?task:t)}))
    } else if(action==="Supplier") {
      const name=body.name.trim(),contact=body.contact.trim()
      if(!name || !contact) throw new Error("Enter a name and contact.")
      if(data.suppliers.some(s=>s.name.toLowerCase()===name.toLowerCase())) throw new Error("Supplier already registered.")
      const supplier={id:crypto.randomUUID(),name,contact}
      setRegisters(previous=>({...previous,suppliers:[...previous.suppliers,supplier]}))
    } else if(siteActions.includes(action)) {
      const row=recordSiteAction(data,body,{role:"Owner",email:"Practice"},crypto.randomUUID())
      const key=action==="Attendance"?"attendance":"findings"
      setRegisters(previous=>({...previous,[key]:action==="Resolve"?previous[key].map(r=>r.id===row.id?row:r):[...previous[key],row]}))
    } else if(["expenses","reports","people","equipment","documents"].includes(action)) {
      const name=body.name.trim(),detail=body.detail.trim()
      if(!name || !detail || !sites.some(s=>s.id===site)) throw new Error("Enter a name, details and site.")
      if(qty!==undefined && (!Number.isSafeInteger(qty) || qty>1000000000 || qty<(action==="reports"?0:1)))
        throw new Error("Check the quantity or amount.")
      if(action==="expenses" && registers.expenses.some(e=>e.name.toLowerCase()===name.toLowerCase()))
        throw new Error("Expense reference already exists.")
      const row={id:crypto.randomUUID(),date:new Date().toISOString().slice(0,10),site,name,detail,qty}
      setRegisters(previous=>({...previous,[action]:[...previous[action],row]}))
    } else {
      setPilot(post(pilot,body))
    }
  }
  return <>
    <p>Practice mode · Refresh clears entries. <Link to="/company">Sign in to save company records</Link></p>
    <Company key={pathname} session={{data,user:{role:"Owner"},company:"Green City Construction",demo:true}}
      page={pathname.replace(/\/$/,"")} save={save}/>
  </>
}
