import {order} from "./pilot"

export function practiceData(registers,pilot) {
  return {
    ...registers,boq:[],
    sites:["A","B"].map(id=>({id,project:"green",name:"Site "+id})),
    projects:[{id:"green",name:"Green City Heights",location:"Ahmedabad",client:"Sample client",budget:1500000,progress:75}],
    orders:[{...order,id:"pilot",name:order.number,material:"Cement",unit:"bags",state:pilot,
      status:"Ordered",site:"A",destination:"B",supplier:"vendor",work:"Foundation",requester:"Demo",quotes:[]}]
  }
}
