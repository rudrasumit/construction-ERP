import { useState,useRef,useEffect } from "react"
import { Link,useNavigate } from "react-router-dom"
import { PanelLeft,Search,Bell,LogIn,LogOut } from "lucide-react"
import { navigation, projects } from "../data"

export default function Navbar({toggle,close,session,logout,data,count}) {
  const navigate=useNavigate()
  const input=useRef(null)
  const [query,setQuery]=useState("")
  const entries=[
    ...navigation.map(([,url,name])=>[url,name,"Page"]),
    ...(session?data.projects.map(p=>p.name):projects.map(([name])=>name)).map(name=>["/projects?q="+encodeURIComponent(name),name,"Project"]),
    ...(data.materials||[]).map(m=>["/materials?q="+encodeURIComponent(m.code),m.code+" · "+m.name,"Material"]),
    ...data.suppliers.map(s=>["/suppliers?q="+encodeURIComponent(s.name),s.name,"Supplier"]),
    ...data.orders.map(o=>[session?"/procurement?record="+o.id:"/procurement",o.name+" · "+o.material,"Order"]),
    ...data.tasks.map(t=>["/planning?record="+t.id,t.name+" · "+t.assignee,"Task"]),
    ...data.findings.map(f=>[(f.kind==="Incident"?"/safety":"/quality")+"?record="+f.id,f.name+" · "+f.detail,f.kind])
  ]
  const results=query.trim()?entries.filter(([,name])=>name.toLowerCase().includes(query.trim().toLowerCase())).slice(0,20):[]
  useEffect(()=>{
    function shortcut(event) {
      if((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="k") {
        event.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener("keydown",shortcut)
    return ()=>window.removeEventListener("keydown",shortcut)
  },[])
  function clear() {setQuery("");close()}
  return <header>
    <button onClick={toggle} aria-label="Toggle sidebar"><PanelLeft size={21}/></button>
    <div className="search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setQuery("")}}
      onKeyDown={e=>{
        if(e.key==="Escape") setQuery("")
        if(e.key==="Enter" && e.target===input.current && results.length) {
          navigate(results[0][0])
          clear()
        }
      }}>
      <Search size={18}/>
      <input type="search" ref={input} aria-label="Search projects and modules" aria-keyshortcuts="Control+k Meta+k"
        placeholder="Search workspace" value={query} onChange={e=>setQuery(e.target.value)}/>
      {!query && <kbd>Ctrl K</kbd>}
      {query.trim() && <div className="results">
        {!results.length && <p>No results found</p>}
        {results.map(([url,name,kind])=><Link key={kind+url} to={url} onClick={clear}>{name}<small>{kind}</small></Link>)}
      </div>}
    </div>
    <strong>{session?.data?.branding?.[0]?.name || session?.company || "Green City Construction"}</strong>
    <Link className="alerts" to="/notifications" aria-label={count+" open notifications"} title="Notifications">
      <Bell size={20}/>{count>0 && <span>{count}</span>}
    </Link>
    {session?<button onClick={logout} className="account"><LogOut size={16}/>Sign out</button>:
      <Link to="/company" className="account"><LogIn size={16}/>Sign in</Link>}
  </header>
}
