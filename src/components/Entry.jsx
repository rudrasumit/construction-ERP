import { useState } from "react"

export default function Entry({title,action,fields=[],fixed={},save,values={},children}) {
  const [error,setError]=useState("")
  const [busy,setBusy]=useState(false)
  async function submit(e) {
    e.preventDefault()
    const form=e.currentTarget
    const payload={action,...fixed}
    for(const [key,,type] of fields) {
      const value=form.elements.namedItem(key).value
      payload[key]=type==="number"?Number(value):value
    }
    setBusy(true)
    setError("")
    try {
      await save(payload)
      form.reset()
      form.closest("details")?.removeAttribute("open")
    } catch(err) {setError(err.message)}
    finally {setBusy(false)}
  }
  return <form onSubmit={submit} className="entry">
    {fields.map(([key,label,type="text",min=1])=>
      <label key={key}>{label}
        {Array.isArray(type) ?
          <select name={key} required defaultValue={values[key]??""}>
            <option value="">Select…</option>
            {type.map(item=><option key={item.id??item} value={item.id??item}>{item.name??item}</option>)}
          </select> :
          <input name={key} type={type} min={min} maxLength={type==="password"?128:160}
            minLength={type==="password"?12:undefined} defaultValue={values[key]} required/>}
      </label>)}
    {children}
    <button disabled={busy}>{busy?"Saving…":title}</button>
    {error && <p role="alert">{error}</p>}
  </form>
}
