import {useSearchParams,Link} from "react-router-dom"
import {Truck} from "lucide-react"
import {balances,rupees} from "../pilot"
import Entry from "../components/Entry"

export default function Suppliers({data,user,save}) {
  const [params,setParams]=useSearchParams()
  const q=params.get("q")||""
  const rows=data.suppliers.filter(s=>[s.name,s.contact].some(v=>v.toLowerCase().includes(q.trim().toLowerCase())))
  return <>
    <article>
      <div className="row"><h2>Supplier directory · {rows.length}</h2>
        <input type="search" aria-label="Search suppliers" placeholder="Name or contact" value={q}
          onChange={e=>setParams({q:e.target.value},{replace:true})}/>
      </div>
      {user.role==="Owner" && <Entry title="Add supplier" action="Supplier" fields={[["name","Supplier name"],["contact","Contact"]]} save={save}/>}
      {!rows.length && <p>{q?"No suppliers match this search.":"No suppliers registered yet."}</p>}
    </article>
    {rows.map(s=>{
      const orders=data.orders.filter(o=>o.supplier===s.id && o.status==="Ordered")
      const total=orders.reduce((sum,o)=>sum+o.rate*o.bags,0)
      const due=orders.reduce((sum,o)=>sum+balances(o.state,o).due,0)
      return <article key={s.id}>
        <h2><Truck size={18}/> {s.name}</h2><p>{s.contact}</p>
        <div className="vendor-stats">
          <span>Orders <strong>{orders.length}</strong></span>
          <span>Ordered value <strong>{rupees(total)}</strong></span>
          <span>Approved dues <strong>{rupees(due)}</strong></span>
        </div>
        {orders.map(o=><Link key={o.id} className="task" to={o.id==="pilot"?"/procurement":"/procurement?record="+o.id}>
          {o.name} · {o.material} · {balances(o.state,o).open} {o.unit} open
        </Link>)}
      </article>
    })}
  </>
}
