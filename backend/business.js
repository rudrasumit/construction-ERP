import {updateTask} from "../src/tasks.js"
import {recordSiteAction,siteActions} from "../src/siteRecords.js"
import {reserve,settle,submitReceipt,reviewReceipt} from "./inventory.js"
import {saveMaterial} from "./materials.js"
import {randomUUID} from "node:crypto"
import {initial,post} from "../src/pilot.js"

export const empty = {branding:[],branches:[],tasks:[],attendance:[],findings:[],projects:[],sites:[],suppliers:[],orders:[],reports:[],expenses:[],boq:[],people:[],equipment:[],documents:[],audit:[]}
export function check(ok,message="Check your entries.") {
  if (!ok) throw new Error(message)
}
export function field(value) {
  check(typeof value==="string" && value.trim() && value.length<=160,"Enter a valid name or reference.")
  return value.trim()
}
function number(value,min=1,max=1000000000) {
  check(Number.isSafeInteger(value) && value>=min && value<=max,"Quantity or amount outside allowed range.")
  return value
}
function find(rows,id) {
  const item=rows.find(row=>row.id===id)
  check(item,"Record unavailable.")
  return item
}
function unique(rows,name) {
  check(!rows.some(row=>row.name.toLowerCase()===name.toLowerCase()),"Name or reference already exists.")
}

export function apply(data,b,user) {
  const id=randomUUID()
  const action=field(b.action)
  const owner=user.role==="Owner"
  const allowed={
    Store:["TaskProgress","Attendance","Incident","Inspection","Request","IssueReserved","Delivery","Issue","Return","Dispatch","Receive","reports"],
    Accounts:["Invoice","Payment","expenses"],
    Viewer:[]
  }
  check(owner || allowed[user.role]?.includes(action),"Permission denied.")
  let target=id
  const projectFor=site=>find(data.projects,site.project)
  function activeSite(key) {
    const site=find(data.sites,key)
    check(!projectFor(site).archived,"Project archived.")
    return site
  }
  if(action==="Branding") {
    check(["Blue","Teal","Plum"].includes(b.accent),"Select a brand colour.")
    data.branding=[{id:"profile",name:field(b.name),accent:b.accent}]
    target=data.branding[0].name
  } else if(action==="Branch") {
    const name=field(b.name)
    unique(data.branches,name)
    data.branches.push({id,name,location:field(b.location)})
    target=name
  } else if(action==="Task" || action==="TaskProgress") {
    const task=updateTask(data,b,user,id)
    target=task.id
    if(action==="Branding") {
    check(["Blue","Teal","Plum"].includes(b.accent),"Select a brand colour.")
    data.branding=[{id:"profile",name:field(b.name),accent:b.accent}]
    target=data.branding[0].name
  } else if(action==="Branch") {
    const name=field(b.name)
    unique(data.branches,name)
    data.branches.push({id,name,location:field(b.location)})
    target=name
  } else if(action==="Task") data.tasks.push(task)
    else Object.assign(find(data.tasks,task.id),task)
  } else if(siteActions.includes(action)) {
    const row=recordSiteAction(data,b,user,id)
    target=row.id
    if(action==="Resolve") Object.assign(find(data.findings,b.id),row)
    else if(action==="Attendance") data.attendance.push(row)
    else data.findings.push(row)
  } else if(action==="Material" || action==="ToggleMaterial") {
    target=saveMaterial(data,b,id,{field,number,check})
  } else if(action==="Project") {
    const name=field(b.name)
    unique(data.projects.filter(p=>p.id!==b.id),name)
    const project=b.id ? find(data.projects,b.id) : {id,archived:false}
    Object.assign(project,{name,location:field(b.location),budget:number(b.budget),progress:number(b.progress,0,100),client:field(b.client)})
    if(!b.id) data.projects.push(project)
    target=project.id
  } else if(action==="Archive") {
    const project=find(data.projects,b.id)
    const sites=data.sites.filter(s=>s.project===b.id)
    check(!data.tasks.some(t=>t.progress<100 && sites.some(s=>s.id===t.site)),"Finish open tasks before archiving.")
    check(!data.findings.some(f=>f.status==="Open" && sites.some(s=>s.id===f.site)),"Resolve open safety and quality items before archiving.")
    check(!data.orders.some(o=>sites.some(s=>[o.site,o.destination].includes(s.id)) && o.status!=="Rejected"),"Project has linked material orders.")
    project.archived=!project.archived
    target=b.id
  } else if(action==="Site") {
    check(!find(data.projects,b.project).archived,"Project archived.")
    const name=field(b.name)
    unique(data.sites,name)
    data.sites.push({id,name,project:b.project})
  } else if(action==="Supplier") {
    const name=field(b.name)
    unique(data.suppliers,name)
    data.suppliers.push({id,name,contact:field(b.contact)})
  } else if(["reports","expenses","boq","people","equipment","documents"].includes(action)) {
    activeSite(b.site)
    const row={id,site:b.site,name:field(b.name),detail:field(b.detail),date:new Date().toISOString().slice(0,10)}
    if(action==="expenses") unique(data.expenses,row.name)
    if(["expenses","boq","reports"].includes(action)) row.qty=number(b.qty,action==="reports"?0:1)
    if(action==="boq") row.rate=number(b.rate,1,1000000)
    data[action].push(row)
  } else if(action==="Request") {
    activeSite(b.site)
    const name=field(b.name)
    unique(data.orders,name)
    const item=data.materials.find(m=>b.materialId ? m.id===b.materialId : m.name===b.material)
    check(item?.active,"Choose an active material.")
    const request={id,name,site:b.site,material:item.name,materialId:item.id,unit:item.unit,bags:number(b.qty,1,1000000),
      work:field(b.work),status:"Pending",requester:user.email,quotes:[],state:structuredClone(initial)}
    reserve(data.orders,request,user)
    data.orders.push(request)
  } else {
    const o=find(data.orders,b.id)
    target=o.id
    activeSite(o.site)
    if(action==="Accept" || action==="Reject") {
      check(o.status==="Pending" && o.requester!==user.email,"A different owner must review pending requests.")
      o.reason=field(b.reason)
      if(action==="Reject") settle(data.orders,o,user,false)
      o.status=action==="Reject"?"Rejected":o.bags?"Approved":"Covered"
    } else if(action==="IssueReserved") {
      settle(data.orders,o,user,true)
    } else if(action==="Delivery" || action==="ApproveGRN" || action==="RejectGRN") {
      check(o.status==="Ordered","An issued order is required.")
      if(action==="Delivery") submitReceipt(data.orders,o,{...b,ref:field(b.ref).toUpperCase()},user)
      else reviewReceipt(o,b,user,field)
    } else if(action==="Quote") {
      check(o.status==="Approved","Approve the request first.")
      find(data.suppliers,b.supplier)
      check(!o.quotes.some(q=>q.supplier===b.supplier),"Supplier already quoted.")
      o.quotes.push({supplier:b.supplier,rate:number(b.rate,1,1000000),terms:field(b.terms)})
    } else if(action==="Order") {
      check(o.status==="Approved","Request unavailable.")
      const quote=o.quotes.find(q=>q.supplier===b.supplier)
      check(quote,"Select a quotation.")
      Object.assign(o,{...quote,status:"Ordered",selection:field(b.reason)})
    } else {
      check(o.status==="Ordered","Issue an approved order first.")
      if(action==="Dispatch") {
        activeSite(b.destination)
        check(b.destination!==o.site && (!o.destination || o.destination===b.destination),"Choose a separate, consistent destination.")
        o.destination=b.destination
      }
      const ref=action==="Approve" ? undefined : field(b.ref).toUpperCase()
      if(action==="Invoice") check(!data.orders.some(other=>other.id!==o.id && other.supplier===o.supplier && other.state.bill?.ref===ref),"Invoice already recorded.")
      if(action==="Payment") check(!data.orders.some(other=>
        other.state.history.some(h=>h.action===action && h.ref===ref)),"Duplicate reference.")
      check(!ref?.startsWith("RES-") || action!=="Issue","Use a reference without the reserved RES- prefix.")
      o.state=post(o.state,{action,ref,qty:b.qty,rejected:b.rejected,price:b.price},o)
      o.state.history[0].actor=user.email
      o.state.history[0].detail=o.state.history[0].detail.replaceAll("bags",o.unit)
    }
  }
  data.audit.unshift({action,target,actor:user.email,time:new Date().toISOString()})
  return data
}
