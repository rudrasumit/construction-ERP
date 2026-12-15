export const fields=[
  ["code","Material code"],["name","Material name"],["category","Category"],["spec","Specification"],
  ["unit","Unit",["bags","kg","pcs","m³","m²","m","litres","tonnes"]],
  ["rate","Purchase rate (₹)","number",0],["min","Minimum","number",0],
  ["reorder","Reorder level","number",0],["max","Maximum","number",0]
]


export function stockLevel(item,onHand,reserved=0) {
  if(!item.max) return "Off"
  if(onHand>item.max) return "Overstock"
  if(onHand-reserved<item.min) return "Below minimum"
  return onHand-reserved<=item.reorder?"Reorder":"Normal"
}
