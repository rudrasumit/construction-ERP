import {useState} from "react"
import Entry from "../../components/Entry"
import {fields} from "./levels"

const limits=fields.filter(([key])=>["min","reorder","max"].includes(key))
const practiceFields=[...fields.filter(([key])=>["name","unit"].includes(key)),["initial","Opening quantity","number",0],...limits]

export default function StockSetup({materials,save,practice=false}) {
  const [selected,setSelected]=useState("")
  const item=materials.find(m=>m.id===selected)
  return <article className="stock-setup pilot">
    <details>
      <summary>Add material</summary>
      <p>{practice?"Enter the quantity you have now.":"Creates a company material. Record incoming quantity through the purchase order and GRN below."}</p>
      <p>Minimum ≤ Reorder level ≤ Maximum, in the selected unit. Set all three to 0 to turn alerts off.</p>
      <Entry action="Material" title="Create material" fields={practice?practiceFields:fields} save={save}
        values={{initial:0,min:0,reorder:0,max:0,rate:0}}/>
    </details>
    <details>
      <summary>Set stock range</summary>
      <label>Choose material<select value={selected} onChange={e=>setSelected(e.target.value)}>
        <option value="">Select material…</option>
        {materials.filter(m=>m.active!==false).map(m=><option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
      </select></label>
      {item && <>
        <p>Minimum ≤ Reorder level ≤ Maximum ({item.unit}). Three zeros turn alerts off.
          {!practice && " Limits apply to each site."}</p>
        <Entry key={JSON.stringify(item)} action="Material" title="Save range" fields={limits}
          fixed={Object.fromEntries(["id","name","code","category","spec","rate","unit"].map(key=>[key,item[key]]))}
          values={item} save={save}/>
      </>}
    </details>
  </article>
}
