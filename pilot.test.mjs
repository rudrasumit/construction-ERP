import assert from "node:assert/strict"
import { initial, post, balances } from "./src/pilot.js"

const delivery = {action:"Delivery",qty:80,rejected:2,ref:"A"}
const stock = post(initial,delivery)
assert.equal(stock.accepted,78)
assert.equal(balances(stock).open,22)
assert.throws(()=>post(stock,delivery),/already posted/)
assert.throws(()=>post(stock,{...delivery,ref:"B"}),/exceeds/)
assert.throws(()=>post(stock,{action:"Issue",ref:"I",qty:79}),/Insufficient/)
const sent = post(stock,{action:"Dispatch",qty:25,ref:"D"})
const arrived = post(sent,{action:"Receive",qty:23,ref:"R"})
assert.deepEqual(balances(arrived),{siteA:53,transit:2,due:0,open:22})
assert.equal(arrived.received,23)
assert.throws(()=>post(arrived,{action:"Receive",qty:3,ref:"R2"}),/exceeds/)
const bill = {action:"Invoice",qty:78,price:401,ref:"INV"}
const held = post(stock,bill)
assert.equal(held.bill.status,"Held")
assert.throws(()=>post(held,{action:"Approve"}),/Match/)
assert.throws(()=>post(held,bill),/already reviewed/)
assert.throws(()=>post(held,{action:"Payment",ref:"P",qty:1}),/exceeds/)
