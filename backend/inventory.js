import {randomUUID} from "node:crypto"
import {balances,post} from "../src/pilot.js"

function requireValid(condition,message) {
  if(!condition) throw new Error(message)
}

function log(order,user,action,ref,detail) {
  order.state.history.unshift({actor:user.email,action,ref,detail,time:new Date().toISOString()})
}

export function submitReceipt(orders,o,event,user) {
  const {qty,rejected,ref}=event
  const duplicate=orders.some(other=>other.supplier===o.supplier && (
    other.receipts?.some(r=>r.ref===ref) ||
    other.state.history.some(h=>h.action==="Delivery" && h.ref===ref)))
  requireValid(!duplicate,"Challan already recorded for this supplier.")
  const pending=(o.receipts||[]).filter(r=>r.status==="Pending").reduce((total,r)=>total+r.qty,0)
  requireValid(Number.isSafeInteger(qty) && qty>0 && qty<=balances(o.state,o).open-pending,
    "Delivery exceeds outstanding quantity after pending receipts.")
  requireValid(Number.isSafeInteger(rejected) && rejected>=0 && rejected<=qty,"Check rejected quantity.")
  o.receipts??=[]
  o.receipts.push({id:randomUUID(),ref,qty,rejected,status:"Pending",submittedBy:user.email,submittedAt:new Date().toISOString()})
  log(o,user,"GRN submitted",ref,qty+" delivered · "+rejected+" rejected")
}

export function reviewReceipt(o,b,user,field) {
  const r=o.receipts?.find(row=>row.id===b.receiptId)
  requireValid(r?.status==="Pending","Receipt unavailable or already reviewed.")
  requireValid(r.submittedBy!==user.email,"A different owner must review this receipt.")
  const reason=field(b.reason)
  if(b.action==="ApproveGRN") {
    o.state=post(o.state,{action:"Delivery",qty:r.qty,rejected:r.rejected,ref:r.ref},o)
    o.state.history[0].actor=user.email
    r.status="Approved"
  } else r.status="Rejected"
  Object.assign(r,{reason,reviewedBy:user.email,reviewedAt:new Date().toISOString()})
  log(o,user,"GRN "+r.status,r.ref,reason)
}

// Allocate approved on-hand lots only. Unconfirmed incoming stock is never free.
export function reserve(orders,request,user) {
  request.required=request.bags
  request.allocations=[]
  for(const source of orders) {
    if(!request.bags) break
    if(source.status!=="Ordered" || source.materialId!==request.materialId || source.site!==request.site) continue
    if(user.site && source.destination) continue
    const qty=Math.min(request.bags,balances(source.state,source).siteA-(source.state.reserved||0))
    if(qty<=0) continue
    source.state.reserved=(source.state.reserved||0)+qty
    request.bags-=qty
    request.allocations.push({source:source.id,qty,status:"Reserved"})
    log(source,user,"Reserved",request.name,qty+" "+source.unit+" · "+request.work)
  }
}

export function settle(orders,request,user,issue) {
  const allocations=request.allocations?.filter(a=>a.status==="Reserved")||[]
  requireValid(!issue || (allocations.length && ["Covered","Approved","Ordered"].includes(request.status)),
    "No approved reservation available.")
  for(const allocation of allocations) {
    const source=orders.find(o=>o.id===allocation.source)
    requireValid(source && source.state.reserved>=allocation.qty,"Reservation requires reconciliation.")
    requireValid(!user.site || !source.destination,"Ask a company-wide operator to issue this lot.")
    source.state.reserved-=allocation.qty
    if(issue) {
      source.state=post(source.state,{action:"Issue",ref:"RES-"+request.id,qty:allocation.qty},source)
      Object.assign(source.state.history[0],{actor:user.email,detail:allocation.qty+" "+source.unit+" · "+request.work+" · "+request.name})
    } else log(source,user,"Released",request.name,allocation.qty+" "+source.unit)
    allocation.status=issue?"Issued":"Released"
  }
  if(issue && request.status==="Covered") request.status="Fulfilled"
}
