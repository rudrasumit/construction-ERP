import { Link, useOutletContext } from "react-router-dom"
import { Building2, Wallet, IndianRupee, ShoppingCart, ArrowRight, Package, Layers, BrickWall, CalendarDays } from "lucide-react"
import { balances } from "../pilot"
import DashboardCard from "../components/DashboardCard"
import Projects from "./Projects"
import { projects, money } from "../data"

const materials = { Cement: Package, Steel: Layers, Bricks: BrickWall }
function StockIcon({name}) {
  const Icon=materials[name] || Package
  return <Icon size={21}/>
}
const budget = projects.reduce((sum,row) => sum + row[4],0)
const cost = projects.reduce((sum,row) => sum + row[5],0)
const ceiling = Math.max(...projects.map(row => row[4]))

export default function Dashboard() {
  const {stock,pilot,items} = useOutletContext()
  const {open,transit,due} = balances(pilot)
  return <>
    <div className="heading dashboard-heading">
      <div><h1>Dashboard</h1><span>Company overview · Sample data</span></div>
      <div className="date"><CalendarDays size={17}/>{new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}</div>
    </div>
    <div className="metrics">
      <DashboardCard title="Total projects" value={projects.length} icon={Building2} color="blue" detail="3 active · 1 delayed · 1 completed"/>
      <DashboardCard title="Total budget" value={money(budget)} icon={Wallet} color="green" detail="Across all projects"/>
      <DashboardCard title="Actual cost" value={money(cost)} icon={IndianRupee} color="purple" detail={Math.round(cost/budget*100)+"% of budget used"}/>
      <DashboardCard title="Open pilot orders" value={open?1:0} icon={ShoppingCart} color="gold" detail={open+" cement bags outstanding"}/>
    </div>
    <article className="pilot-link">
      <Link to="/procurement">Cement pilot · PO-001 <ArrowRight size={16}/></Link>
      <span>{open} bags open · {transit} in transit · Invoice {pilot.bill?.status || "pending"} · ₹{due.toLocaleString("en-IN")} due</span>
    </article>
    <div className="panels">
      <article>
        <div className="row"><h2>Budget vs actual cost</h2>₹ lakh</div>
        <div className="legend"><span>Budget</span><span>Actual cost</span></div>
        {projects.map(([name,,,,planned,spent]) =>
          <div className="chart" key={name}>
            <span>{name}</span>
            <div>
              {[planned,spent].map((value,index) =>
                <div key={index} className="bar" style={{width:value/ceiling*100+"%"}}>
                  <b>{value}</b>
                </div>)}
            </div>
          </div>
        )}
      </article>
      <article className="summary">
        <h2>Material stock</h2>
        {items.map(({name,unit}) =>
          <div key={name}><i>{Object.hasOwn(materials,name) ? <StockIcon name={name}/> : <Package size={21}/>}</i>{name}
            <strong>{stock[name].toLocaleString("en-IN")}</strong> {unit}
          </div>)}
        <Link to="/stock">Manage stock <ArrowRight size={16}/></Link>
      </article>
    </div>
    <Projects overview/>
  </>
}
