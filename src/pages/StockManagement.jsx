import { useState } from "react"
import { useOutletContext } from "react-router-dom"
import StockSetup from "../features/materials/StockSetup"
import {stockLevel} from "../features/materials/levels"

function StockEditor({item}) {
  const {name,unit,initial}=item
  const {stock,setStock} = useOutletContext()
  const [quantity,setQuantity] = useState("")
  const [error,setError] = useState("")
  function update(action) {
    const amount = Number(quantity)
    let next = initial
    if (action !== "reset") {
      if (!Number.isSafeInteger(amount) || amount <= 0) return setError("Enter a positive whole number.")
      next = stock[name] + (action === "add" ? amount : -amount)
      if (next < 0) return setError("Insufficient " + name.toLowerCase() + " stock.")
      if (!Number.isSafeInteger(next)) return setError("Quantity exceeds the supported limit.")
    }
    setStock(previous => ({...previous, [name]:next}))
    setError("")
    setQuantity("")
  }
  return <article className="editor">
    <h2>{name}</h2>
    <p aria-live="polite">Available stock <strong>{stock[name].toLocaleString("en-IN")} {unit}</strong></p>
    {item.max>0 && <p>Min {item.min} · Reorder {item.reorder} · Max {item.max} <span className="stock-level" data-level={stockLevel(item,stock[name])}>{stockLevel(item,stock[name])}</span></p>}
    <label>Quantity ({unit})
      <input type="number" min="1" step="1" value={quantity} onChange={e => {setQuantity(e.target.value); setError("")}}/>
    </label>
    {error && <p role="alert">{error}</p>}
    <div className="actions">
      <button onClick={() => update("add")}>Add stock</button>
      <button onClick={() => update("remove")}>Remove stock</button>
      <button onClick={() => update("reset")}>Reset stock</button>
    </div>
  </article>
}

export default function StockManagement() {
  const {items,setItems,setStock}=useOutletContext()
  function save({id,name,unit,initial,min,reorder,max}) {
    const valid=n=>Number.isSafeInteger(n) && n>=0
    if(![min,reorder,max].every(valid) || min>reorder || reorder>max)
      throw new Error("Use whole numbers with Minimum ≤ Reorder level ≤ Maximum.")
    const limits={min,reorder,max}
    if(id) {
      setItems(rows=>rows.map(m=>m.id===id?{...m,...limits}:m))
      return
    }
    const label=name.trim()
    if(!label || items.some(m=>m.name.toLowerCase()===label.toLowerCase()))
      throw new Error("Enter a unique material name.")
    if(!valid(initial)) throw new Error("Enter a valid opening quantity.")
    const item={id:crypto.randomUUID(),name:label,unit,initial,...limits}
    setItems(rows=>[...rows,item])
    setStock(previous=>({...previous,[label]:initial}))
  }
  return <>
    <h1>Stock Management</h1>
    <p>Practice inventory only. Refreshing clears practice materials and restores sample quantities.</p>
    <StockSetup materials={items} save={save} practice/>
    <div className="editors">{items.map(item=><StockEditor key={item.id} item={item}/>)}</div>
  </>
}
