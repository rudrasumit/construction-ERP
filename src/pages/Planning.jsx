import {useState} from "react"
import {Link,useSearchParams} from "react-router-dom"
import {CalendarDays} from "lucide-react"
import Timeline from "../components/Timeline"
import Entry from "../components/Entry"
import {isLate} from "../tasks"
import {dayInIndia} from "../siteRecords"

export default function Planning({data,user,save,sites}) {
  const [params]=useSearchParams()
  const selected=params.get("record")
  const [site,setSite]=useState("")
  const [filter,setFilter]=useState("")
  const byId=new Map(data.tasks.map(t=>[t.id,t]))
  const blocked=t=>t.dependency && byId.get(t.dependency)?.progress!==100
  const status=t=>t.progress===100?"Completed":blocked(t)?"Blocked":t.progress?"In progress":"Planned"
  const rows=data.tasks.filter(t=>(!selected || selected===t.id) && (!site || site===t.site) &&
    (!filter || (filter==="Overdue"?isLate(t):status(t)===filter))).sort((a,b)=>a.due.localeCompare(b.due))
  const today=dayInIndia()
  return <>
    {selected?<p><Link to="/planning">Show all tasks</Link></p>:<article>
      <h2>Work schedule</h2>
      <div className="entry">
        <label>Construction site<select value={site} onChange={e=>setSite(e.target.value)}>
          <option value="">All sites</option>
          {data.sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>
        <label>Task status<select value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">All tasks</option>
          {["Planned","In progress","Blocked","Overdue","Completed"].map(s=><option key={s}>{s}</option>)}
        </select></label>
      </div>
      {user.role==="Owner" && (sites.length?
        <details><summary>New task</summary>
          <Entry key={site} action="Task" title="Create task" save={save}
            fields={[["site","Site",sites],["name","Task name"],["assignee","Assigned to"],["start","Start date","date"],
              ["due","Due date","date"],["priority","Priority",["Normal","High","Urgent"]],
              ["dependency","Complete after",[{id:"none",name:"No dependency"},...data.tasks.filter(t=>!site || t.site===site).map(t=>({id:t.id,name:t.name+" · "+data.sites.find(s=>s.id===t.site)?.name}))]]]}
            values={{site:site || (sites.length===1?sites[0].id:""),start:today,due:today,priority:"Normal",dependency:"none"}}/>
        </details>:<Link to="/projects">Set up an active site first</Link>)}
    </article>}
    {!selected && rows.length>0 && <Timeline rows={rows}/>}
    {!rows.length && <article>No tasks in this view.</article>}
    {rows.map(t=><article key={t.id}>
      <div className="row"><h2>{t.name}</h2><strong className={isLate(t)?"Delayed":"blue"}>{isLate(t)?"Overdue · ":""}{status(t)}</strong></div>
      <p>{data.sites.find(s=>s.id===t.site)?.name} · {t.assignee} · {t.priority} priority</p>
      <div className="actions"><CalendarDays size={16}/>{t.start} → {t.due} <progress aria-label={t.name} max="100" value={t.progress}/>{t.progress}%</div>
      {blocked(t)?<p>Waiting for <Link to={"/planning?record="+t.dependency}>{byId.get(t.dependency)?.name}</Link></p>:
        t.progress<100 && ["Owner","Store"].includes(user.role) &&
        <Entry action="TaskProgress" title="Update progress" save={save} fixed={{id:t.id}} fields={[["progress","New progress (%)","number",t.progress+1],["note","Work update"]]}/>}
      <details><summary>Activity ({t.history.length})</summary>
        {t.history.map((h,i)=><p key={i}>{h.time.slice(0,10)} · {h.actor} · {h.progress}% · {h.note}</p>)}
      </details>
    </article>)}
  </>
}
