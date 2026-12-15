// Shared by practice mode and the server. The server passes its authenticated user and snapshot.
export const siteActions=["Attendance","Inspection","Incident","Resolve"]
export const attendanceStatuses=["Present","Half day","Absent","Leave"]

function check(ok,message) {
  if(!ok) throw new Error(message)
}
function text(value) {
  check(typeof value==="string" && value.trim() && value.length<=160,"Enter a description up to 160 characters.")
  return value.trim()
}
export function dayInIndia() {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Kolkata"}).format(new Date())
}
export function recordSiteAction(data,b,user,id) {
  const owner=user.role==="Owner"
  check(owner || user.role==="Store","Permission denied.")
  const active=site=>data.sites.some(s=>s.id===site && (!user.site || user.site===site) &&
    data.projects.some(p=>p.id===s.project && !p.archived))
  const actor=user.email
  const time=new Date().toISOString()
  if(b.action==="Resolve") {
    check(owner,"Permission denied.")
    const item=data.findings.find(row=>row.id===b.id)
    check(item && active(item.site) && item.status==="Open","Open item unavailable.")
    return {...item,status:"Closed",resolution:text(b.resolution),closedBy:actor,closedAt:time}
  }
  if(b.action==="Attendance") {
    const person=data.people.find(p=>p.id===b.person)
    check(person && active(person.site),"Employee unavailable.")
    check(attendanceStatuses.includes(b.status),"Select a valid attendance status.")
    check(typeof b.date==="string" && /^\d{4}-\d\d-\d\d$/.test(b.date) && Number.isFinite(Date.parse(b.date)) &&
      new Date(b.date).toISOString().slice(0,10)===b.date && b.date<=dayInIndia(),"Choose a valid date up to today.")
    check(!data.attendance.some(row=>row.person===person.id && row.date===b.date),"Attendance already recorded for this employee and date.")
    return {id,actor,time,site:person.site,person:person.id,date:b.date,status:b.status}
  }
  check(["Inspection","Incident"].includes(b.action) && active(b.site),"Select an active site.")
  const name=text(b.name)
  check(!data.findings.some(row=>row.name.toLowerCase()===name.toLowerCase()),"Reference already recorded.")
  const inspection=b.action==="Inspection"
  check((inspection?["Pass","Defect"]:["Low","Moderate","High","Critical"]).includes(b.result),"Select a valid result.")
  return {id,actor,time,site:b.site,name,kind:b.action,result:b.result,detail:text(b.detail),responsible:text(b.responsible),
    status:b.result==="Pass"?"Passed":"Open"}
}
