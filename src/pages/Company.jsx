import {Link,useSearchParams} from "react-router-dom"
import StockSetup from "../features/materials/StockSetup"
import Materials from "../features/materials/Materials"
import Schedule from "./Planning"
import Inbox from "../features/dashboard/Inbox"
import Suppliers from "./Suppliers"
import Overview from "../features/dashboard/Overview"
import {mongo} from "../workspaceApi"
import SiteRecords from "../components/SiteRecords"
import Entry from "../components/Entry"
import Planning, {StockSummary,ExportOrders} from "../components/Planning"
import Orders from "./Orders"
import {navigation} from "../data"
import {rupees} from "../pilot"

const credentials=[["email","Email","email"],["password","Password (12+ characters)","password"]]
const projectFields=[["name","Project name"],["client","Client"],["location","Location"],["budget","Budget (₹)","number"],["progress","Progress (%)","number",0]]

export function Login({save,switchStore}) {
  return <div className="pilot company">
    <h1>Company workspace</h1>
    <article><div className="row"><h2>{mongo?"MongoDB · Express API":"SQLite · Existing local records"}</h2>
      <button onClick={switchStore}>Switch to {mongo?"SQLite":"MongoDB"}</button></div>
      <p>Accounts and records are separate. Choose the database where you registered.</p>
    </article>
    <article><h2>Sign in</h2><Entry title="Sign in" action="Login" fields={credentials} save={save}/></article>
    <article><h2>New company</h2><Entry title="Create company" action="Register" fields={[["company","Company name"],...credentials]} save={save}/></article>
  </div>
}

function Register({kind,sites,data,user,save}) {
  const [title,name,detail,qty]={
    reports:["Daily progress","Work completed","Delays and notes","Labour count"],
    expenses:["Direct expense","Expense reference","Category and description","Amount (₹)"],
    boq:["Bill of quantities","Work code","Item and unit","Quantity"],
    people:["Workforce","Employee","Role and shift"],
    equipment:["Equipment","Equipment code","Assignment and condition"],
    documents:["Document register","Document reference","Version and storage location"]
  }[kind]
  const canWrite=user.role==="Owner" || (user.role==="Store" && kind==="reports") || (user.role==="Accounts" && kind==="expenses")
  const fields=[["site","Site",sites],["name",name],["detail",detail]]
  if(qty) fields.push(["qty",qty,"number",kind==="reports"?0:1])
  if(kind==="boq") fields.push(["rate","Unit rate (₹)","number"])
  return <article>
    <h2>{title}</h2>
    {canWrite && sites.length>0 && <Entry title="Add record" action={kind} fields={fields} save={save}
      values={sites.length===1?{site:sites[0].id}:{}}/>}
    {!canWrite && <p>Your role has read-only access to this register.</p>}
    {canWrite && !sites.length && <p>{user.role==="Owner" ?
      <Link to="/projects">Create a project and add an active site to start recording entries</Link> :
      "Ask your owner to assign an active site."}</p>}
    {kind==="documents" && <p>Record the file reference and location here. File uploads are unavailable.</p>}
    {kind==="expenses" && <p>Total direct expenses · {rupees(data.expenses.reduce((sum,e)=>sum+e.qty,0))}</p>}
    {!data[kind].length && <p>No entries yet.</p>}
    {data[kind].map(r=><p key={r.id}>{r.date} · {data.sites.find(s=>s.id===r.site)?.name} · {r.name} · {r.detail}
      {qty && " · "+qty+" "+r.qty}{r.rate && " × "+rupees(r.rate)+" = "+rupees(r.qty*r.rate)}</p>)}
  </article>
}

export default function Company({session,save,page}) {
  const {data,user,members,company}=session
  const brand=data.branding?.[0]
  const accent={Blue:"#245ec7",Teal:"#087565",Plum:"#773b87"}[brand?.accent] || "#245ec7"
  const [params,setParams]=useSearchParams()
  const query=params.get("q")||""
  const status=params.get("status")||""
  const statusOf=p=>p.archived?"Archived":p.progress===100?"Completed":"Active"
  const matches=data.projects.filter(p=>page!=="/projects" || (
    (!status || statusOf(p)===status) &&
    [p.name,p.location,p.client].some(text=>text.toLowerCase().includes(query.trim().toLowerCase()))
  ))
  const owner=user.role==="Owner"
  const projects=data.projects.filter(p=>!p.archived)
  const sites=data.sites.filter(s=>projects.some(p=>p.id===s.project))
  const props={data,user,sites,save,page}
  const register={"/workforce":"people","/equipment":"equipment","/documents":"documents","/finance":"expenses","/reports":"reports","/projects":"boq"}[page]
  const title=navigation.find(([,path])=>path===page)?.[2]
  return <div className="pilot company" style={{"--brand":accent}}>
    <div className={page==="/"?"heading dashboard-heading":"heading"}><h1>{title || "Page not found"}</h1><span>{session.demo?company:[mongo?"MongoDB":"SQLite",company,user.email,user.role].join(" · ")}</span></div>
    {page==="/company" && <>
      {owner && <article>
        <h2>Company members</h2>
        <p>{mongo?"Site assignments limit project and site records. Materials and suppliers are shared. Cross-site orders and transfers need all-site access. Owners require all sites.":"Members can read all company records."} Store handles materials, Accounts records invoices and payments, Owner manages approvals.</p>
        <Entry title="Add member" action="Member" fields={[...credentials,["role","Role",["Store","Accounts","Viewer","Owner"]],...(mongo?[["site","Site access",[{id:"all",name:"All sites"},...sites]]]:[])]} save={save}/>
        {members.map(m=><div className="member-row" key={m.email+m.role}><p>{m.email} · {m.role} · {data.sites.find(s=>s.id===m.site)?.name||"All sites"}</p>
          {m.email!==user.email && <details><summary>Change role</summary>
            <p>This signs the member out on all devices. Site access stays the same.</p>
            <Entry title="Save role" action="ChangeRole" fixed={{email:m.email}} save={save}
              fields={[["role","New role",["Store","Accounts","Viewer","Owner"].filter(r=>r!==m.role && !(m.site && r==="Owner"))]]}/>
          </details>}
        </div>)} 
      </article>}
      {owner && !session.demo && <>
        <article><h2>Company branding</h2>
          <p>Registered name · {company}</p>
          <Entry key={brand?.name+brand?.accent} title="Save branding" action="Branding" save={save}
            values={brand||{name:company,accent:"Blue"}} fields={[["name","Display name"],["accent","Brand colour",["Blue","Teal","Plum"]]]}/>
        </article>
        <article><h2>Branch directory</h2>
          <Entry title="Add branch" action="Branch" fields={[["name","Branch name"],["location","Location"]]} save={save}/>
          {data.branches?.map(b=><p key={b.id}>{b.name} · {b.location}</p>)}
        </article>
      </>}
      <article><h2>Activity log</h2>{data.audit.map((a,i)=><p key={i}>{a.time} · {a.actor} · {a.action} · {a.target}</p>)}</article>
    </>}
    {page==="/" && <Overview {...props} projects={projects}/>}
    {page==="/materials" && <Materials {...props}/>}
    {page==="/projects" && <article>
      <div className="entry">
        <label>Search projects<input type="search" value={query} onChange={e=>setParams({q:e.target.value,status},{replace:true})}/></label>
        <label>Project status<select value={status} onChange={e=>setParams({q:query,status:e.target.value})}>
          <option value="">All statuses</option><option>Active</option><option>Completed</option><option>Archived</option>
        </select></label>
        <button onClick={()=>setParams({})}>Clear filters</button>
      </div>
      {!matches.length && <p>{data.projects.length?"No matching projects.":"No projects yet."}</p>}
    </article>}
    {page==="/projects" && owner && <article>
      <h2>New project</h2>
      <Entry title="Create project" action="Project" fields={projectFields} values={{progress:0}} save={save}/>
      <h2>Construction sites</h2>
      <Entry title="Add site" action="Site" fields={[["project","Project",projects],["name","Site name"]]} save={save}/>
    </article>}
    {["/projects","/reports"].includes(page) && matches.map(p=>{
      const linked=data.sites.filter(s=>s.project===p.id)
      const here=row=>linked.some(s=>s.id===row.site)
      const cost=data.orders.filter(here).reduce((sum,o)=>sum+o.state.used*(o.rate||0),0)+data.expenses.filter(here).reduce((sum,e)=>sum+e.qty,0)
      const estimate=data.boq.filter(here).reduce((sum,e)=>sum+e.qty*e.rate,0)
      return <article key={p.id}>
        <h2>{p.name} · {p.archived?"Archived":p.progress+"%"}</h2>
        <progress value={p.progress} max="100" aria-label={p.name}/> {statusOf(p)}
        <p>{p.client} · {p.location} · Sites {linked.map(s=>s.name).join(", ") || "—"}</p>
        <p>Budget {rupees(p.budget)} · BOQ {rupees(estimate)} · Work cost {rupees(cost)}</p>
        {cost>p.budget && <p role="alert">Over budget by {rupees(cost-p.budget)}</p>}
        {page==="/projects" && owner && <>
          <details><summary>Edit project</summary>
            <Entry title="Save project" key={JSON.stringify(p)} action="Project" fixed={{id:p.id}} values={p} fields={projectFields} save={save}/>
          </details>
          <Entry title={p.archived?"Restore project":"Archive project"} action="Archive" fixed={{id:p.id}} save={save}/>
        </>}
      </article>
    })}
    {page==="/suppliers" && <Suppliers {...props}/>}
    {page==="/planning" && <Schedule key={params.get("record")} {...props}/>}
    {page==="/notifications" && <Inbox data={data}/>} 
    {page==="/procurement" && !params.has("record") && <Planning/>}
    {page==="/stock" && <>{owner && <StockSetup materials={data.materials} save={save}/>}<StockSummary data={data}/></>}
    {page==="/reports" && <ExportOrders data={data}/>}
    {register && !(page==="/finance" && params.has("record")) && <Register kind={register} {...props}/>}
    {["/quality","/safety","/workforce"].includes(page) && <SiteRecords {...props}/>}
    {["/procurement","/stock","/finance"].includes(page) && <Orders {...props}/>}
  </div>
}

