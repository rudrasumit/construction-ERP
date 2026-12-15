import {Link,useSearchParams} from "react-router-dom"
import Entry from "../../components/Entry"
import {rupees} from "../../pilot"

import {fields} from "./levels"
export default function Materials({data,user,save}) {
  const [params,set]=useSearchParams()
  const q=params.get("q")||""
  const status=params.get("status")||""
  const category=params.get("category")||""
  const change=(key,value)=>set({...Object.fromEntries(params),[key]:value},{replace:true})
  if(!data) return <article><h1>Material Master</h1>
    <p>Sign in to manage your company catalogue, units, rates and reorder levels.</p>
    <Link to="/company">Sign in or register</Link></article>
  const owner=user.role==="Owner"
  const rows=data.materials.filter(m=>
    (!status || status===(m.active?"Active":"Inactive")) && (!category || category===m.category) &&
    [m.name,m.code,m.spec,m.category].some(v=>v.toLowerCase().includes(q.trim().toLowerCase())))
  return <>
    {owner && <article><details>
      <summary>Add material</summary>
      <p>Enter limits in the same unit. Use three zeros to disable level alerts.</p>
      <Entry title="Create material" action="Material" save={save} fields={fields} values={{min:0,reorder:0,max:0,rate:0}}/>
    </details></article>}
    <article>
      <div className="entry">
        <label>Search materials<input type="search" value={q} onChange={e=>change("q",e.target.value)}/></label>
        <label>Category filter<select value={category} onChange={e=>change("category",e.target.value)}>
          <option value="">All categories</option>
          {[...new Set(data.materials.map(m=>m.category))].map(c=><option key={c}>{c}</option>)}
        </select></label>
        <label>Status<select value={status} onChange={e=>change("status",e.target.value)}>
          <option value="">All statuses</option><option>Active</option><option>Inactive</option>
        </select></label>
        <button onClick={()=>set({})}>Clear filters</button>
      </div>
      <h2>Catalogue ({rows.length})</h2>
      {!rows.length && <p>No matching materials. Try clearing the filters.</p>}
      {rows.map(m=><section className="catalogue" key={m.id}>
        <div className="row"><h2>{m.code} · {m.name}</h2>
          <span className={m.active?"Active":"Delayed"}>{m.active?"Active":"Inactive"}</span></div>
        <p>{m.category} · {m.spec} · {rupees(m.rate)} / {m.unit}</p>
        <p>Min {m.min} · Reorder {m.reorder} · Max {m.max}</p>
        {owner && <details><summary>Manage {m.name}</summary>
          <Entry key={JSON.stringify(m)} title="Save material" action="Material" fixed={{id:m.id}} values={m} fields={fields} save={save}/>
          <Entry title={m.active?"Deactivate material":"Reactivate material"} action="ToggleMaterial" fixed={{id:m.id}} save={save}/>
        </details>}
      </section>)}
    </article>
  </>
}

