import {dayInIndia} from "./siteRecords.js"

function requireTask(valid,message) {
  if(!valid) throw new Error(message)
}
function label(s) {
  requireTask(typeof s==="string" && s.trim() && s.length<=160,"Enter a valid task name and assignee.")
  return s.trim()
}
export function isLate(task) {
  return task.progress<100 && task.due<dayInIndia()
}
export function updateTask(data,b,user,id) {
  const existing=data.tasks.find(t=>t.id===b.id)
  const create=b.action==="Task"
  const site=create?b.site:existing?.site
  requireTask(user.role==="Owner" || (!create && user.role==="Store"),"Permission denied.")
  const location=data.sites.find(s=>s.id===site)
  requireTask(location && (!user.site || user.site===site) && data.projects.some(p=>p.id===location.project && !p.archived),"Active site required.")
  const change={actor:user.email,time:new Date().toISOString()}
  if(create) {
    const name=label(b.name)
    requireTask(!data.tasks.some(t=>t.site===site && t.name.toLowerCase()===name.toLowerCase()),"Task already exists at this site.")
    for(const date of [b.start,b.due]) requireTask(typeof date==="string" && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date,"Enter valid dates.")
    requireTask(b.start<=b.due,"Due date cannot precede start.")
    const dependency=b.dependency==="none"?null:b.dependency
    if(dependency!==null) requireTask(data.tasks.some(t=>t.id===dependency && t.site===site),"Choose a predecessor from the same site.")
    requireTask(["Normal","High","Urgent"].includes(b.priority),"Choose a priority.")
    return {id,name,site,start:b.start,due:b.due,assignee:label(b.assignee),priority:b.priority,dependency,
      progress:0,history:[{...change,progress:0,note:"Created"}]}
  }
  requireTask(existing && existing.progress<100,"Task unavailable or completed.")
  requireTask(!existing.dependency || data.tasks.some(t=>t.id===existing.dependency && t.progress===100),"Complete the predecessor first.")
  requireTask(Number.isInteger(b.progress) && b.progress>existing.progress && b.progress<=100,"Progress must increase and cannot exceed 100%.")
  return {...existing,progress:b.progress,history:[...existing.history,{...change,progress:b.progress,note:label(b.note)}]}
}
