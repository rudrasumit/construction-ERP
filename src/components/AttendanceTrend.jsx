import {useState} from "react"
import {attendanceSummary} from "../attendance"
import {dayInIndia} from "../siteRecords"

export default function AttendanceTrend({rows,employees}) {
  const today=dayInIndia()
  const [from,setFrom]=useState(today.slice(0,7)+"-01")
  const [to,setTo]=useState(today)
  const [person,setPerson]=useState("")
  const [rate,setRate]=useState("")
  const valid=from && to && from<=to && to<=today
  const selected=employees?.find(e=>e.id===person)
  const {days,months}=attendanceSummary(employees?rows.filter(r=>selected && r.person===person):rows,from,to)
  const peak=Math.max(1,...months.map(m=>m.days))
  return <section className="trend">
    <h2>{employees?"Wage estimate":"Monthly attendance"}</h2>
    <div className="entry">
      {employees && <label>Worker<select value={person} onChange={e=>{setPerson(e.target.value);setRate("")}}>
        <option value="">Select worker</option>
        {employees.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}
      </select></label>}
      <label>From<input type="date" max={today} value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label>Through<input type="date" max={today} value={to} onChange={e=>setTo(e.target.value)}/></label>
      {employees && <label>Daily rate (₹)<input type="number" min="0" step=".01" value={rate} onChange={e=>setRate(e.target.value)}/></label>}
    </div>
    {!valid?<p>Choose a valid range ending on or before today.</p>:employees && !selected?null:!months.length?<p>No attendance in this period.</p>:<>
      <strong>{days} worker-days {employees && rate && Number(rate)>0 && Number.isFinite(days*rate) && " · "+(days*rate).toLocaleString("en-IN",{style:"currency",currency:"INR"})}</strong>
      {months.map(m=><div className="month" key={m.month}><span>{m.month}</span><progress max={peak} value={m.days}/><span>{m.days} days · {m.count} entries</span></div>)}
      <small>Present counts as 1 day, half day as 0.5. Leave and absence count as zero. {employees && "Preview only. No deductions or payments."}</small>
    </>}
  </section>
}
