import {useState} from "react"
import {Link} from "react-router-dom"
import {CalendarDays,ArrowRight,TriangleAlert,ClipboardCheck,Truck,Wallet,ShieldCheck} from "lucide-react"
import {actionItems} from "./actions"

const icons={Schedule:CalendarDays,"Site issues":TriangleAlert,Approvals:ClipboardCheck,Purchasing:Truck,Finance:Wallet}

export default function Inbox({data}) {
  const [filter,setFilter]=useState("All")
  const items=actionItems(data)
  const rows=items.filter(i=>filter==="All" || i.category===filter)
  return <article className="inbox">
    <h2>Open items</h2>
    <p>Review the latest records in this workspace. Select an item to open its source.</p>
    <div className="actions">
      {["All",...Object.keys(icons)].map(name=>
        <button key={name} aria-pressed={name===filter} onClick={()=>setFilter(name)}>
          {name} · {items.filter(i=>name==="All"||i.category===name).length}
        </button>)}
    </div>
    {!rows.length && <p><ShieldCheck size={16}/> No open items in this view.</p>}
    {rows.map(({title,detail,category,site,url,priority},index)=>{
      const Icon=icons[category]
      return <Link className="task" key={index} to={url}>
        <i className={priority===0?"Delayed":priority===1?"gold":"blue"}><Icon size={20}/></i>
        <span><strong>{title}</strong><small>{site} · {detail}</small></span><ArrowRight size={18}/>
      </Link>
    })}
  </article>
}
