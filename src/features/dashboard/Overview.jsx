import AttendanceTrend from "../../components/AttendanceTrend"
import {dayInIndia} from "../../siteRecords"
import {useState} from "react"
import {Link} from "react-router-dom"
import {Building2,Wallet,ShoppingCart,IndianRupee} from "lucide-react"
import DashboardCard from "../../components/DashboardCard"
import {balances,rupees} from "../../pilot"

export default function Overview({data,projects,sites}) {
  const [project,setProject]=useState("")
  const [site,setSite]=useState("")
  const options=sites.filter(s=>!project || s.project===project)
  const scope=options.filter(s=>!site || s.id===site)
  const selected=project || options.find(s=>s.id===site)?.project
  const rows=projects.filter(p=>!selected || p.id===selected).map(p=>{
    const here=item=>scope.some(s=>s.project===p.id && s.id===item.site)
    const issued=data.orders.filter(here).reduce((total,o)=>total+o.state.used*(o.rate||0),0)
    return {...p,cost:issued+data.expenses.filter(here).reduce((sum,e)=>sum+e.qty,0)}
  })
  const inScope=row=>scope.some(s=>s.id===row.site)
  const orders=data.orders.filter(inScope)
  const openItems=data.findings.filter(f=>inScope(f) && f.status==="Open")
  const today=dayInIndia()
  const attendance=data.attendance.filter(r=>inScope(r) && r.date===today)
  const pendingReceipts=orders.flatMap(o=>o.receipts||[]).filter(r=>r.status==="Pending")
  const issued=orders.filter(o=>o.status==="Ordered")
  const pending=orders.filter(o=>o.status==="Pending").length
  const committed=issued.reduce((sum,o)=>sum+balances(o.state,o).open*o.rate,0)
  const due=issued.reduce((sum,o)=>sum+balances(o.state,o).due,0)
  const ceiling=Math.max(1,...rows.flatMap(p=>[p.budget,p.cost]))
  return <>
    <article>
      <h2>{rows.length} projects · {scope.length} sites</h2>
      <div className="entry">
        <label>Project filter<select value={project} onChange={e=>{setProject(e.target.value);setSite("")}}>
          <option value="">All current projects</option>
          {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        <label>Site filter<select value={site} onChange={e=>setSite(e.target.value)}>
          <option value="">All sites</option>
          {options.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select></label>
      </div>
      <div className="actions"><Link to="/projects">Projects & sites</Link><Link to="/materials">Materials</Link>
        <Link to="/suppliers">Suppliers</Link><Link to="/procurement">Procurement</Link></div>
    </article>
    <div className="metrics">
      <DashboardCard title="Projects" icon={Building2} color="blue" value={rows.length} detail={rows.filter(p=>p.progress===100).length+" completed"}/>
      <DashboardCard title="Project budget" icon={Wallet} color="green" value={rupees(rows.reduce((sum,p)=>sum+p.budget,0))} detail="Full project budgets"/>
      <DashboardCard title="Work cost" icon={IndianRupee} color="purple" value={rupees(rows.reduce((sum,p)=>sum+p.cost,0))} detail="Net issues + expenses"/>
      <DashboardCard title="Open commitment" icon={ShoppingCart} color="gold" value={rupees(committed)} detail={pending+" pending requests"}/>
    </div>
    <article>
      <h2>Site activity</h2>
      <p><Link to="/workforce">Attendance today</Link> · {attendance.length} of {data.people.filter(inScope).length} marked · {attendance.filter(r=>r.status==="Present").length} present</p>
      <p><Link to="/stock">Goods receipts</Link> · {pendingReceipts.length} awaiting approval</p>
      <p><Link to="/quality">Quality</Link> · {openItems.filter(r=>r.kind==="Inspection").length} open defects</p>
      <p><Link to="/safety">Safety</Link> · {openItems.filter(r=>r.kind==="Incident").length} open incidents</p>
      {openItems.map(row=><p key={row.id}><strong>{row.result} · {row.name}</strong> · {row.responsible} · {row.detail}</p>)}
    </article>
    <article>
      <h2>Project budget vs {site?"site":"actual"} cost</h2>
      {!rows.length && <p>No current projects. Owners can create the first project in Projects.</p>}
      <div className="legend"><span>Budget</span><span>Work cost</span></div>
      {rows.map(p=><section key={p.id} className="comparison">
        <div className="row"><Link to={"/projects?q="+encodeURIComponent(p.name)}>{p.name}</Link><span>{p.progress}% complete</span></div>
        {[p.budget,p.cost].map((n,i)=><div key={i}><div><div className="bar" style={{width:n/ceiling*100+"%"}}/></div>{rupees(n)}</div>)}
        {p.cost>p.budget && <p role="alert">Over budget by {rupees(p.cost-p.budget)}</p>}
      </section>)}
    </article>
    <article><AttendanceTrend rows={data.attendance.filter(inScope)}/></article>
    <article><h2>Supplier dues · {rupees(due)}</h2>
      {orders.filter(o=>o.status!=="Rejected").map(o=><p key={o.id}><Link to={"/procurement?record="+o.id}>{o.name} · {o.status}</Link> {o.state.bill?.status}
        {o.status==="Ordered" && " · "+balances(o.state,o).open+" "+o.unit+" open · "+rupees(balances(o.state,o).due)+" due"}</p>)}
    </article>
  </>
}

