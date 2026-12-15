import {Link,useSearchParams} from "react-router-dom"
import Entry from "../components/Entry"
import {balances,rupees} from "../pilot"

function Activity({order,sites,role,save,restricted}) {
  const {state,unit,id,rate,destination}=order

  const {open,siteA,transit,due}=balances(state,order)
  const free=siteA-(state.reserved||0)
  const pending=(order.receipts||[]).filter(r=>r.status==="Pending").reduce((sum,r)=>sum+r.qty,0)
  const store=role==="Owner" || role==="Store"
  const accounts=role==="Owner" || role==="Accounts"
  const bill=state.bill
  const forms=[]
  if(store) {
    if(open>pending) forms.push(["Delivery","Challan","Delivered",["rejected","Rejected","number",0]])
    if(free) forms.push(["Issue","Issue slip","Consumed"],["Dispatch","Dispatch slip","Send",["destination","To site",sites.filter(s=>s.id!==order.site && (!destination || s.id===destination))]])
    if(state.used) forms.push(["Return","Return slip","Returned"])
    if(transit) forms.push(["Receive","Receipt slip","Received"])
  }
  if(accounts && (!bill || bill.status==="Held")) forms.push(["Invoice","Invoice number","Billed",["price","Rate (₹)","number"]])
  if(accounts && due) forms.push(["Payment","External reference","Paid (₹)"])
  return <>
    <p>Accepted {state.accepted} · Open {open} · Pending review {pending} · Reserved {state.reserved||0} · Free {free} {unit} · Used {state.used} · In transit {transit} · Received at {sites.find(s=>s.id===destination)?.name || "destination"} {state.received}</p>
    <p>Commitment {rupees(open*rate)} · Work cost {rupees(state.used*rate)} · Paid {rupees(state.paid)} · Due {rupees(due)}</p>
    {bill && <p>Invoice {bill.ref} · {bill.qty} × {rupees(bill.price)} · {bill.status} {bill.reason}</p>}
    {role==="Owner" && bill?.status==="Matched" && <Entry title="Approve invoice" action="Approve" fixed={{id}} save={save}/>}
    {forms.filter(([name])=>!restricted || !["Dispatch","Receive"].includes(name)).map(([action,ref,label,extra])=><details key={action}>
      <summary>{action}</summary>
      <Entry title={action==="Delivery" && order.id!=="pilot"?"Submit GRN for approval":"Post "+action} action={action} fixed={{id}} save={save}
        values={{ref:action==="Invoice"?bill?.ref:"",price:rate,rejected:0}}
        fields={[["ref",ref],["qty",label,"number"],...(extra?[extra]:[])]}/>
    </details>)}
    <details><summary>History ({state.history.length})</summary>
      {state.history.map((h,i)=><p key={i}>{h.time} · {h.actor} · {h.action} {h.ref} · {h.detail}</p>)}
    </details>
  </>
}

export default function Orders({data,save,user,sites,page}) {
  const [params]=useSearchParams()
  const selected=params.get("record")
  const owner=user.role==="Owner"
  const supplierName=id=>data.suppliers.find(s=>s.id===id)?.name
  const orders=data.orders.filter(o=>(!selected || selected===o.id) && (page==="/procurement" || o.status==="Ordered"))
  return <>
    {selected && <p><Link to={page}>Show all records</Link></p>}
    {!selected && page==="/procurement" && (owner || user.role==="Store") && <article>
      <h2>Material request</h2>
      <p>Enter total need. Free local PO stock is reserved automatically. Check incoming orders and transfers separately before purchasing the gap. A different owner must approve.</p>
      {!sites.length && <p>Ask an owner to set up an active site first.</p>}
      {sites.length>0 && <Entry title="Submit request" action="Request" save={save} fields={[
        ["name","Request code"],["site","Site",sites],["work","Work package"],["materialId","Material",data.materials.filter(m=>m.active).map(m=>({id:m.id,name:m.name+" ("+m.unit+")"}))],["qty","Quantity","number"]
      ]}/>}
    </article>}
    {!orders.length && <p>No matching orders yet.</p>}
    {orders.map(o=><article key={o.id}>
      <h2>{o.name} · {o.material} · {o.status==="Ordered"?o.bags:(o.required??o.bags)} {o.unit} · {o.status}</h2>
      <p>{data.sites.find(s=>s.id===o.site)?.name} / {o.work} · Requested by {o.requester} · {o.reason}</p>
      {o.allocations?.length>0 && <>
        <p>Requested {o.required} · Purchase gap {o.bags} {o.unit}</p>
        {o.allocations.map(a=><p key={a.source}>{a.status} · {a.qty} {o.unit} from {data.orders.find(source=>source.id===a.source)?.name||"restricted lot"}</p>)}
        {(owner||user.role==="Store") && ["Covered","Approved","Ordered"].includes(o.status) &&
          o.allocations.some(a=>a.status==="Reserved") &&
          <Entry title="Issue reserved materials" action="IssueReserved" fixed={{id:o.id}} save={save}/>}
      </>}
      {o.receipts?.map(r=><section key={r.id} className="catalogue">
        <h2>GRN {r.ref} · {r.status}</h2>
        <p>{r.qty} delivered · {r.rejected} rejected · {r.qty-r.rejected} acceptable · {r.submittedBy}</p>
        {r.status==="Pending" ? owner && r.submittedBy!==user.email ?
          ["ApproveGRN","RejectGRN"].map(action=><Entry key={action} title={action==="ApproveGRN"?"Approve GRN":"Reject GRN"}
            action={action} fields={[["reason",action==="ApproveGRN"?"Inspection notes":"Rejection reason"]]}
            fixed={{id:o.id,receiptId:r.id}} save={save}/>) :
          <p>Awaiting independent owner review. No stock added yet.</p> :
          <p>{r.reviewedBy} · {r.reason}</p>}
      </section>)}
      {owner && o.status==="Pending" && o.requester!==user.email && ["Accept","Reject"].map(action=>
        <Entry key={action} title={action} action={action} save={save} fixed={{id:o.id}} fields={[["reason",action+" reason"]]}/>)}
      {o.quotes.map(q=><p key={q.supplier}>{supplierName(q.supplier)} · {rupees(q.rate)} per unit · {q.terms}</p>)}
      {owner && o.status==="Approved" && <>
        <Entry action="Quote" title="Add quotation" fixed={{id:o.id}} save={save}
          fields={[["supplier","Supplier",data.suppliers],["rate","Delivered rate (₹)","number"],["terms","Lead time and terms"]]}/>
        {o.quotes.length>0 && <Entry action="Order" title="Issue PO" fixed={{id:o.id}} save={save}
          fields={[["supplier","Selected supplier",o.quotes.map(q=>({id:q.supplier,name:supplierName(q.supplier)}))],["reason","Selection justification"]]}/>}
      </>}
      {o.status==="Ordered" && <>
        <p>PO / {o.name} · {supplierName(o.supplier)} · {rupees(o.bags*o.rate)} · {o.selection}</p>
        <Activity restricted={!!user.site} order={o} sites={sites} role={user.role} save={save}/>
      </>}
    </article>)}
  </>
}
