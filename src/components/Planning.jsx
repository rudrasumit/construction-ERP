import { useState } from "react"
import {stockLevel} from "../features/materials/levels"
import { balances,rupees } from "../pilot"

export default function Planning() {
  const [values,setValues]=useState([100,15,10,25,400])
  const [need,free,incoming,transfer,rate]=values
  const gap=Math.max(0,need-free-incoming-transfer)
  return <article>
    <details>
      <summary>Purchase shortage calculator</summary>
      <p>Illustrative values. Enter verified, unreserved quantities for the same material and delivery date. This calculation does not reserve stock.</p>
      <div className="entry">
        {["Required","Free at site","Eligible incoming","Transferable","Rate (₹)"].map((label,i)=>
          <label key={label}>{label}<input type="number" min="0" value={values[i]} onChange={e=>{
            const copy=values.slice()
            copy[i]=e.target.value===""?"":Number(e.target.value)
            setValues(copy)
          }}/></label>)}
      </div>
      {values.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=10000000)?
        <p>Purchase {gap} units · {rupees(gap*rate)} · New expenditure avoided {rupees((need-gap)*rate)} before transfer costs</p>:
        <p role="alert">Enter non-negative whole numbers up to 10 million.</p>}
    </details>
  </article>
}

export function StockSummary({data}) {
  const rows=data.sites.flatMap(site=>data.materials.map(material=>{
    let onHand=0,transit=0,value=0,reserved=0
    for(const order of data.orders) {
      if(order.status!=="Ordered" || order.materialId!==material.id) continue
      const balance=balances(order.state,order)
      const units=(order.site===site.id?balance.siteA:0)+(order.destination===site.id?order.state.received:0)
      if(order.destination===site.id) transit+=balance.transit
      if(order.site===site.id) reserved+=order.state.reserved||0
      onHand+=units
      value+=units*order.rate
    }
    return [site.name,material.name,material.unit,onHand,reserved,onHand-reserved,transit,value,stockLevel(material,onHand,reserved),material.max?[material.min,material.reorder,material.max].join(" / "):"—"]
  }))
  return <article>
    <h2>Stock by site</h2>
    <div className="scroll"><table>
      <thead><tr>{["Site","Item","Unit","On hand","Reserved","Free","In transit to site","On-hand value","Level","Min / Reorder / Max"].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(row=><tr key={JSON.stringify(row.slice(0,2))}>
        {row.map((v,i)=><td key={i}>{i===7?rupees(v):i===8?<span className="stock-level" data-level={v}>{v}</span>:v}</td>)}
      </tr>)}</tbody>
    </table></div>
  </article>
}

export function ExportOrders({data}) {
  function download() {
    const rows=[["PO reference","Material","Unit","Site","Ordered","Accepted","Open","Rate INR","Net issued","Work cost INR","Invoice","Status","Paid INR","Due INR"]]
    for(const o of data.orders.filter(o=>o.status==="Ordered")) {
      const {open,due}=balances(o.state,o)
      rows.push([o.name,o.material,o.unit,data.sites.find(s=>s.id===o.site).name,o.bags,o.state.accepted,open,o.rate,o.state.used,o.state.used*o.rate,o.state.bill?.ref||"",o.state.bill?.status||"",o.state.paid,due])
    }
    function escapeCell(value) {
      const text=String(value)
      return '"'+(/^\s*[=+@-]/.test(text)?"'":"")+text.replaceAll('"','""')+'"'
    }
    const csv=rows.map(row=>row.map(escapeCell).join(",")).join("\r\n")
    const link=document.createElement("a")
    link.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}))
    link.download="order-review.csv"
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <article><button onClick={download}>Download order review CSV</button></article>
}
