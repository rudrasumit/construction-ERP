import Company, { Login } from "../pages/Company"
import { useState, useEffect } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { initial } from "../pilot"
import Sidebar from "../components/Sidebar"
import Navbar from "../components/Navbar"
import { opening,units } from "../data"

import {practiceData} from "../demo"
import {actionItems} from "../features/dashboard/actions"
import {request,mongo} from "../workspaceApi"

function switchStore() {
  localStorage.setItem("workspaceStore",mongo?"sqlite":"mongo")
  window.location.assign("/company")
}

export default function MainLayout() {
  const page=useLocation().pathname.replace(/\/$/,"") || "/"
  const navigate=useNavigate()
  const [session,setSession]=useState()
  const [failure,setFailure]=useState("")
  const [notice,setNotice]=useState("")
  const [stale,setStale]=useState(false)
  const channel=mongo?"mongo":"sqlite"
  useEffect(()=>{
    window.scrollTo(0,0)
  },[page])
  useEffect(()=>{
    if(!notice) return
    const timer=setTimeout(()=>setNotice(""),2800)
    return ()=>clearTimeout(timer)
  },[notice])
  useEffect(()=>{
    function changed(event) {
      if(event.key==="auth-"+channel || event.key==="workspaceStore") {
        window.location.reload()
      } else if(session && event.key==="version-"+channel+"-"+session.user.company &&
        Number(event.newValue)>session.version) setStale(true)
    }
    window.addEventListener("storage",changed)
    return ()=>window.removeEventListener("storage",changed)
  },[session,channel])
  useEffect(()=>{
    let active=true
    request({action:"Read"}).then(value=>{if(active)setSession(value)}).catch(()=>{if(active)setFailure("Workspace unavailable. Restart the local server and reload.")})
    return ()=>{active=false}
  },[])
  async function save(body) {
    let value
    try {
      value=await request({...body,version:session?.version,companyId:session?.user.company,expectedUser:session?.user.email})
    } catch(error) {
      if(/records changed|account changed|sign in again/i.test(error.message)) setStale(true)
      throw error
    }
    setSession(value)
    setStale(false)
    if(["Register","Login","Logout"].includes(body.action)) {
      localStorage.setItem("auth-"+channel,crypto.randomUUID())
    } else {
      localStorage.setItem("version-"+channel+"-"+value.user.company,String(value.version))
      setNotice("Changes saved")
    }
    if(["Register","Login"].includes(body.action)) navigate("/")
    if(body.action==="Logout") navigate("/company")
  }
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const [stock, setStock] = useState(opening)
  const [items,setItems]=useState(()=>Object.keys(opening).map(name=>({
    id:name,name,unit:units[name],initial:opening[name],min:0,reorder:0,max:0
  })))
  const [registers,setRegisters]=useState({tasks:[],suppliers:[{id:"vendor",name:"Sample supplier",contact:"Cement delivery pilot"}],attendance:[],findings:[],people:[],equipment:[],documents:[],expenses:[],reports:[]})
  const [pilot,setPilot] = useState(initial)
  const close = () => setOpen(false)
  function toggle() {
    if (window.matchMedia("(max-width: 850px)").matches) setOpen(!open)
    else setCompact(!compact)
  }
  if(failure) return <main role="alert">{failure} <button onClick={()=>window.location.reload()}>Retry</button><button onClick={switchStore}>Switch to {mongo?"SQLite":"MongoDB"}</button></main>
  if(session===undefined) return <main role="status" className="loading">Loading workspace…</main>
  const data=session?.data??practiceData(registers,pilot)
  return <div className={`shell ${compact ? "compact" : ""} ${open ? "open" : ""}`}
    onKeyDown={event => { if (event.key === "Escape") close() }}>
    {open && <button aria-label="Close navigation" className="shade" onClick={close} />}
    <Sidebar close={close} />
    <div className="workspace">
      <Navbar data={data} count={actionItems(data).length} key={session?.user.email} session={session} logout={()=>save({action:"Logout"}).catch(()=>setFailure("Could not sign out. Reload and retry."))} toggle={toggle} close={close} />
      {stale && <div className="stale" role="status">Workspace updated. Copy unsaved entries before reloading. <button onClick={()=>window.location.reload()}>Reload</button></div>}
      {notice && <div className="notice" role="status">{notice}</div>}
      <main>{session ? <Company key={page} page={page} session={session} save={save}/> :
        page==="/company" ? <Login save={save} switchStore={switchStore}/> : <Outlet context={{stock, setStock, items, setItems, pilot, setPilot, registers, setRegisters}} />}</main>
    </div>
  </div>
}
