// Adapt original name-only requests without rewriting posted quantities or rates.
export function upgradeCatalogue(data) {
  data.materials ??= [
    {id:"cement",code:"CEM",name:"Cement",category:"Binding",unit:"bags"},
    {id:"steel",code:"STL",name:"Steel",category:"Metal",unit:"kg"}
  ].map(item=>({...item,spec:"Standard",active:true,rate:0,min:0,reorder:0,max:0}))
  for(const order of data.orders) {
    if(order.materialId) continue
    const item=data.materials.find(m=>m.name===order.material)
    if(!item) throw new Error("Unmapped order material. Review the catalogue.")
    order.materialId=item.id
    order.unit=item.unit
  }
}

export function saveMaterial(data,b,id,{field,number,check}) {
  const existing=data.materials.find(m=>m.id===b.id)
  check(!b.id || existing,"Material unavailable.")
  if(b.action==="ToggleMaterial") {
    check(existing,"Select a material.")
    existing.active=!existing.active
    return existing.id
  }
  const name=field(b.name)
  const code=field(b.code).toUpperCase()
  check(/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code),"Use letters, numbers, - or _ in the code.")
  check(!data.materials.some(m=>m!==existing && (m.code===code || m.name.toLowerCase()===name.toLowerCase())),"Material name or code already exists.")
  const unit=field(b.unit)
  check(["bags","kg","pcs","m³","m²","m","litres","tonnes"].includes(unit),"Select a supported unit.")
  if(existing && data.orders.some(o=>o.materialId===existing.id))
    check(existing.unit===unit && existing.code===code,"Code and unit are locked after first use.")
  const min=number(b.min,0),reorder=number(b.reorder,0),max=number(b.max,0)
  check(min<=reorder && reorder<=max,"Minimum must be ≤ reorder level ≤ maximum.")
  const item=existing || {id,active:true}
  Object.assign(item,{name,code,unit,min,reorder,max,rate:number(b.rate,0,1000000),category:field(b.category),spec:field(b.spec)})
  if(!existing) data.materials.push(item)
  return item.id
}
