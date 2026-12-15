const endpoints={
  ChangeRole:"users",Branding:"company",Branch:"company",
  Project:"projects",Archive:"projects",Site:"sites",Supplier:"suppliers",Member:"users",
  Material:"materials",ToggleMaterial:"materials",Request:"purchase-requests",Accept:"purchase-requests",
  Reject:"purchase-requests",Quote:"purchase-orders",Order:"purchase-orders",Delivery:"grns",ApproveGRN:"grns",RejectGRN:"grns",IssueReserved:"inventory",
  Issue:"inventory",Return:"inventory",Dispatch:"stock-transfers",Receive:"stock-transfers",
  Invoice:"invoices",Approve:"invoices",Payment:"payments",expenses:"expenses",boq:"boqs",reports:"daily-reports",
  Task:"tasks",TaskProgress:"tasks",Attendance:"attendance",Incident:"findings",Inspection:"findings",Resolve:"findings",
  people:"workforce",equipment:"equipment",documents:"documents"
}
export const mongo=localStorage.getItem("workspaceStore")==="mongo"

async function call(path,body,key) {
  const headers={"Content-Type":"application/json"}
  if(key) headers["Idempotency-Key"]=key
  const response=await fetch("/api/v1/"+path,{method:body?"POST":"GET",headers,body:JSON.stringify(body)})
  const result=await response.json().catch(()=>({error:"API unavailable. Check port 5000."}))
  return {status:response.status,result}
}

let refreshing
function refreshSession() {
  refreshing ??= call("auth/refresh",{}).finally(()=>{refreshing=undefined})
  return refreshing
}

export async function request(body) {
  if(!mongo) {
    const response=await fetch("/api/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
    const result=await response.json()
    if(!response.ok) throw new Error(result.error)
    return result
  }
  const action=body.action
  if(action==="Member" && body.site==="all") delete body.site
  if(["Register","Login","Logout"].includes(action)) {
    const {status,result}=await call("auth/"+action.toLowerCase(),body)
    if(status!==200) throw new Error(result.error)
    if(action==="Logout") return null
    return request({action:"Read"})
  }
  const read=action==="Read"
  const key=crypto.randomUUID()
  const send=()=>read?call("workspace"):call(endpoints[action],body,key)
  let response=await send()
  if(response.status===401) {
    const refresh=await refreshSession()
    if(refresh.status===200) response=await send()
    else if(read) return null
  }
  if(response.status!==200) throw new Error(response.result.error || "Please retry.")
  return response.result
}
