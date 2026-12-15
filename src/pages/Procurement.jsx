import { useState } from "react"
import { useOutletContext } from "react-router-dom"
import { balances, order, post, rupees } from "../pilot"

const actions = {
  Delivery:["Challan number","Delivered bags","Post receipt"],
  Issue:["Issue reference","Bags to use","Issue to foundation"],
  Return:["Return reference","Unused bags","Return to Site A"],
  Dispatch:["Dispatch reference","Bags to send","Dispatch to Site B"],
  Receive:["Receipt reference","Bags received","Receive at Site B"],
  Invoice:["Invoice number","Billed bags","Check invoice"],
  Payment:["External payment reference","Amount (₹)","Record payment"]
}

export default function Procurement() {
  const {pilot,setPilot} = useOutletContext()
  const [action,select] = useState("Delivery")
  const [error,setError] = useState("")
  const {siteA,transit,open,due} = balances(pilot)
  const {bill,accepted,used,received,paid,history} = pilot
  const [reference,label,submit] = actions[action]
  const stats = [
    ["Accepted",accepted+" bags"],["Open order",open+" bags"],
    ["Site A",siteA+" bags"],["Site B",received+" bags"],
    ["In transit",transit+" bags"],["Stock incl. transit",rupees((accepted-used)*order.rate)],
    ["Net work cost",rupees(used*order.rate)],["Approved dues",rupees(due)]
  ]

  function record(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const photo = fields.get("photo")
    try {
      const next = post(pilot,{
        action,ref:fields.get("ref"),qty:Number(fields.get("qty")),
        price:Number(fields.get("price")),rejected:Number(fields.get("rejected"))
      })
      if (photo?.size) {
        if (!["image/jpeg","image/png","image/webp"].includes(photo.type) || photo.size > 5000000)
          throw new Error("Choose a JPG, PNG or WebP photo under 5 MB.")
        next.history[0].photo = URL.createObjectURL(photo)
      }
      setPilot(next)
      setError("")
      form.reset()
    } catch (err) {
      setError(err.message)
    }
  }

  return <div className="pilot">
    <h1>Procurement</h1>
    <p>Cement delivery pilot · Separate from practice stock. Refresh clears all entries and photos.</p>
    <article>
      <details>
        <summary>{order.number} · Cement · {order.bags} bags × {rupees(order.rate)} · Site A</summary>
        <p>Green City Heights / Foundation · Sample supplier · Opening stock zero</p>
        <p>Ordered {rupees(order.bags*order.rate)} · Accepted {rupees(accepted*order.rate)} · Open commitment {rupees(open*order.rate)}</p>
      </details>
      <dl>{stats.map(([title,value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
    </article>
    <div className="editors">
      <article>
        <h2>Record activity</h2>
        <label>Activity
          <select value={action} onChange={e => {select(e.target.value); setError("")}}>
            {Object.keys(actions).map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <form key={action} onSubmit={record}>
          <label>{reference}<input name="ref" required maxLength={48} defaultValue={action==="Invoice" ? bill?.ref : ""}/></label>
          <label>{label}<input name="qty" type="number" min="1" required/></label>
          {action==="Delivery" && <>
            <label>Rejected bags<input name="rejected" type="number" min="0" defaultValue="0" required/></label>
            <label>Delivery photo (optional)<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
          </>}
          {action==="Invoice" && <label>Rate per bag (₹)<input name="price" type="number" min="1" defaultValue={order.rate} required/></label>}
          {error && <p role="alert">{error}</p>}
          <button>{submit}</button>
        </form>
      </article>
      <article aria-live="polite">
        <h2>Bill review</h2>
        {bill ? <>
          <p><strong>{bill.ref} · {bill.status}</strong></p>
          <p>{bill.qty} bags billed at {rupees(bill.price)} each · {accepted} accepted</p>
          {bill.reason && <p role="alert">{bill.reason}. Recheck the same invoice after correction.</p>}
          {bill.status==="Matched" && <button onClick={() => setPilot(post(pilot,{action:"Approve"}))}>Approve invoice</button>}
        </> : <p>No invoice submitted.</p>}
        <p>Paid externally {rupees(paid)} · Due {rupees(due)}</p>
        <h2>Foundation consumption</h2>
        <p>{used} bags issued after returns · {rupees(used*order.rate)}</p>
        <p>Sample allowance for 20 m³ at 3 bags/m³ is 60 bags.</p>
        {used>60 && <p role="alert">Review excess of {used-60} bags ({+((used-60)/60*100).toFixed(2)}%) · {rupees((used-60)*order.rate)}</p>}
      </article>
    </div>
    <article aria-live="polite">
      <h2>Activity history</h2>
      {!history.length && <p>Start with a delivery against {order.number}.</p>}
      {history.map(({action,ref,time,detail,photo},index) =>
        <p key={history.length-index}><strong>{action} {ref}</strong> · {detail} · {time} {photo && <a href={photo} target="_blank" rel="noreferrer">View photo</a>}</p>)}
    </article>
  </div>
}
