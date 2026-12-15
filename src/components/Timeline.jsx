import {Link} from "react-router-dom"
import {dayInIndia} from "../siteRecords"
import {isLate} from "../tasks"

const dateLabel=value=>new Date(value).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})

export default function Timeline({rows}) {
  const start=Math.min(...rows.map(t=>Date.parse(t.start)))
  const last=Math.max(...rows.map(t=>Date.parse(t.due)))
  const day=86400000
  const span=last-start+day
  const today=Date.parse(dayInIndia())
  const offset=date=>(date-start)*100/span+"%"
  return <article className="timeline">
    <div className="row"><h2>Project timeline</h2><span>{rows.length} tasks · {rows.filter(t=>t.progress===100).length} completed</span></div>
    <div className="timeaxis"><span>{dateLabel(start)}</span>{start!==last && <span>{dateLabel(last)}</span>}</div>
    {rows.map(t=>{
      const label=t.name+" · "+dateLabel(t.start)+" to "+dateLabel(t.due)+" · "+t.progress+"%"
      return <Link className="timeitem" key={t.id} to={"/planning?record="+t.id} title={label} aria-label={label}>
        <span>{t.name}</span>
        <div className="timetrack">
          <div className={"timebar "+(isLate(t)?"late":t.progress===100?"done":"")}
            style={{left:offset(Date.parse(t.start)),width:(Date.parse(t.due)-Date.parse(t.start)+day)*100/span+"%"}}>
            <div style={{width:t.progress+"%"}}/>
          </div>
          {today>=start && today<=last && <div className="today" style={{left:offset(today)}}/>}
        </div>
      </Link>
    })}
    <div className="timekey"><span>Planned</span><span>Completed</span><span>Overdue</span>
      {today>=start && today<=last && <span>Today</span>}</div>
  </article>
}
