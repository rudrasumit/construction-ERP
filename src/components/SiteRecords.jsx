import AttendanceTrend from "./AttendanceTrend"
import {Link,useSearchParams} from "react-router-dom"
import Entry from "./Entry"
import {attendanceStatuses,dayInIndia} from "../siteRecords"

export default function SiteRecords({page,sites,data,user,save}) {
  const [params]=useSearchParams()
  const selected=params.get("record")
  const owner=user.role==="Owner"
  const writable=owner || user.role==="Store"
  const siteName=id=>data.sites.find(s=>s.id===id)?.name
  if(page==="/workforce") {
    const employees=data.people.filter(p=>sites.some(s=>s.id===p.site)).map(p=>({id:p.id,name:p.name+" · "+siteName(p.site)+" · "+p.detail}))
    const today=dayInIndia()
    const rows=data.attendance.filter(row=>row.date===today)
    return <article>
      <h2>Attendance</h2>
      {(owner || user.role==="Accounts") && <AttendanceTrend rows={data.attendance} employees={employees}/>}
      <p>Today · {attendanceStatuses.map(status=>status+" "+rows.filter(r=>r.status===status).length).join(" · ")}</p>
      {writable && (employees.length ? <Entry action="Attendance" title="Record attendance" save={save}
        fields={[["person","Employee",employees],["date","Date","date"],["status","Attendance status",attendanceStatuses]]}
        values={{date:today}}/> : <p>An owner must register an employee at an active site first.</p>)}
      {data.attendance.slice().reverse().map(r=><p key={r.id}>{r.date} · {siteName(r.site)} · {data.people.find(p=>p.id===r.person)?.name} · {r.status}</p>)}
    </article>
  }
  const quality=page==="/quality"
  const action=quality?"Inspection":"Incident"
  const rows=data.findings.filter(row=>row.kind===action && (!selected || row.id===selected)).reverse()
  const open=rows.filter(r=>r.status==="Open").length
  return <>
    <article>
      <h2>{quality?"Quality inspections":"Safety incidents"} · {open} open</h2>
      {selected && <p><Link to={page}>Show all records</Link></p>}
      {!selected && writable && (sites.length ? <Entry title={"Record "+action.toLowerCase()} action={action} save={save}
        fields={[["site","Site",sites],["name","Reference"],["detail",quality?"Inspection details":"Incident details"],
          ["result",quality?"Outcome":"Severity",quality?["Pass","Defect"]:["Low","Moderate","High","Critical"]],
          ["responsible","Responsible person"]]} values={{site:sites.length===1?sites[0].id:""}}/> :
        <Link to="/projects">Set up a project and active site first</Link>)}
      {!rows.length && <p>No entries yet.</p>}
    </article>
    {rows.map(row=><article key={row.id}>
      <h2>{row.name} · {row.result} · {row.status}</h2>
      <p>{siteName(row.site)} · {row.detail} · Assigned to {row.responsible}</p>
      <p>Recorded by {row.actor} · {new Date(row.time).toLocaleString("en-IN")}</p>
      {row.status==="Open" && owner && <Entry title="Close item" action="Resolve" fixed={{id:row.id}} fields={[["resolution","Corrective action taken"]]} save={save}/>}
      {row.resolution && <p>{row.resolution} · Closed by {row.closedBy} · {new Date(row.closedAt).toLocaleString("en-IN")}</p>}
    </article>)}
  </>
}

