import {isLate} from "../../tasks"
import {balances,rupees} from "../../pilot"

export function actionItems(data) {
  const items=[]
  const siteNames=new Map(data.sites.map(s=>[s.id,s.name]))
  for(const t of data.tasks.filter(isLate)) items.push({category:"Schedule",title:"Overdue · "+t.name,detail:t.assignee+" · Due "+t.due,site:siteNames.get(t.site),priority:1,url:"/planning?record="+t.id})
  for(const row of data.findings.filter(r=>r.status==="Open")) {
    const path=row.kind==="Inspection"?"/quality":"/safety"
    items.push({title:row.result+" · "+row.name,detail:row.detail+" · "+row.responsible,
      site:siteNames.get(row.site),priority:["Critical","High"].includes(row.result)?0:1,
      url:path+"?record="+encodeURIComponent(row.id),category:"Site issues"})
  }
  for(const o of data.orders) {
    const add=(category,title,detail,priority=2)=>{
      const path=category==="Finance"?"/finance":"/procurement"
      items.push({category,title,detail:o.name+" · "+detail,site:siteNames.get(o.site),priority,
        url:o.id==="pilot"?path:path+"?record="+encodeURIComponent(o.id)})
    }
    if(o.status==="Pending") add("Approvals","Request awaiting review",o.work+" · "+o.requester,1)
    if(o.status==="Approved") add("Purchasing",o.quotes.length?"Choose a quotation":"Collect quotations",o.material)
    if(o.allocations?.some(a=>a.status==="Reserved") && o.status!=="Pending")
      add("Purchasing","Reserved stock ready to issue",o.work)
    if(o.status!=="Ordered") continue
    const pending=(o.receipts||[]).filter(r=>r.status==="Pending")
    for(const r of pending) add("Approvals","Review GRN "+r.ref,r.qty+" "+o.unit+" delivered",1)
    const {open,transit,due}=balances(o.state,o)
    const outstanding=open-pending.reduce((sum,r)=>sum+r.qty,0)
    if(outstanding>0) add("Purchasing","Delivery outstanding",outstanding+" "+o.unit+" of "+o.material)
    if(transit) add("Purchasing","Transfer in transit",transit+" "+o.unit)
    if(o.state.bill?.status==="Held") add("Finance","Invoice on hold",o.state.bill.reason,1)
    if(o.state.bill?.status==="Matched") add("Approvals","Invoice awaiting approval",o.state.bill.ref,1)
    if(due) add("Finance","Supplier balance due",rupees(due))
  }
  return items.sort((a,b)=>a.priority-b.priority)
}
