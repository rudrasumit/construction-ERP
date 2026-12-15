import { Link, useSearchParams } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { projects, money } from "../data"

export default function Projects({overview = false}) {
  const [params,setParams] = useSearchParams()
  const query = overview ? "" : params.get("q") || ""
  const rows = projects.filter(([name,city]) => (name+" "+city).toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    {!overview && <div className="heading"><h1>Projects</h1>
      <input type="search" placeholder="Project or location" aria-label="Filter projects" value={query}
        onChange={e => setParams(e.target.value ? {q:e.target.value} : {}, {replace:true})} />
    </div>}
    <article className="table">
      <div className="row"><h2>{overview ? "Project overview" : "All projects"}</h2>
        {overview && <Link to="/projects">View projects <ArrowRight size={16}/></Link>}
      </div>
      <div className="scroll">
        <table>
          <thead><tr>{["Project name","Location","Budget","Actual cost","Progress","Status"].map(label =>
            <th key={label}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(([name,city,progress,status,budget,cost]) =>
            <tr key={name}><td>{name}</td><td>{city}</td><td>{money(budget)}</td><td>{money(cost)}</td>
              <td><progress aria-label={name} value={progress} max="100"/> {progress}%</td>
              <td><span className={status}>{status}</span></td>
            </tr>
          )}</tbody>
        </table>
        {!rows.length && <p>No matching projects</p>}
      </div>
    </article>
  </>
}
