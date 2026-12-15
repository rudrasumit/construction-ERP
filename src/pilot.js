export const order = { number: "PO-001", bags: 100, rate: 400 }
export const initial = { accepted:0, used:0, dispatched:0, received:0, paid:0, bill:null, history:[] }
export const rupees = value => "₹" + value.toLocaleString("en-IN")

export function balances(s, orderInfo = order) {
  const siteA = s.accepted - s.used - s.dispatched
  const transit = s.dispatched - s.received
  const due = s.bill?.status === "Approved" ? s.bill.qty * orderInfo.rate - s.paid : 0
  return {siteA, transit, due, open:orderInfo.bags-s.accepted}
}

// One sample PO, one invoice with revisions, and a single work package.
export function post(s, event, orderInfo = order) {
  const {action, qty, rejected, price} = event
  const ref = event.ref?.trim().toUpperCase()
  const {siteA, transit, due, open} = balances(s, orderInfo)
  const next = {...s}
  const check = (valid,message) => { if (!valid) throw new Error(message) }
  if (action !== "Approve") {
    check(Number.isSafeInteger(qty) && qty > 0, "Enter a positive whole number.")
    check(ref, "Enter a document reference.")
    if (action !== "Invoice") {
      check(!s.history.some(row => row.action === action && row.ref === ref), "Reference already posted.")
    }
  }
  let detail = qty + " bags"
  switch (action) {
    case "Delivery": {
      check(Number.isSafeInteger(rejected) && rejected >= 0 && rejected <= qty, "Check rejected quantity.")
      check(qty <= open, "Delivery exceeds the open order. Request an amendment.")
      next.accepted += qty - rejected
      detail = qty + " delivered · " + rejected + " rejected · " + (qty-rejected) + " accepted"
      break
    }
    case "Issue":
    case "Dispatch":
      check(qty <= siteA-(s.reserved||0), "Insufficient unreserved source stock.")
      if (action === "Issue") next.used += qty
      else next.dispatched += qty
      break
    case "Return":
      check(qty <= s.used, "Return exceeds net issues.")
      next.used -= qty
      break
    case "Receive":
      check(qty <= transit, "Receipt exceeds stock in transit.")
      next.received += qty
      break
    case "Invoice": {
      check(!s.bill || (s.bill.status === "Held" && ref === s.bill.ref), "Only the held invoice can be revised.")
      check(Number.isSafeInteger(price) && price > 0, "Enter a valid whole rupee rate.")
      check(qty !== s.bill?.qty || price !== s.bill?.price || s.bill?.accepted !== s.accepted, "Invoice already reviewed.")
      const reason = [qty > s.accepted && "Quantity exceeds accepted units", price !== orderInfo.rate && "Rate differs from PO"].filter(Boolean).join(" · ")
      next.bill = {ref,qty,price,accepted:s.accepted,status:reason ? "Held" : "Matched",reason}
      detail += " × " + rupees(price) + " · " + next.bill.status + " " + reason
      break
    }
    case "Approve":
      check(s.bill?.status === "Matched", "Match the invoice first.")
      next.bill = {...s.bill,status:"Approved"}
      detail = s.bill.ref
      break
    case "Payment":
      check(qty <= due, "Payment exceeds approved dues.")
      next.paid += qty
      detail = rupees(qty)
      break
    default: throw new Error("Unknown action.")
  }
  next.history = [{action,ref,detail,time:new Date().toLocaleString("en-IN"),photo:event.photo}, ...s.history]
  return next
}
