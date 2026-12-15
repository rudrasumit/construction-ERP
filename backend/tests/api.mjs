import {checkRegisters} from "../../registers.test.mjs"
import assert from "node:assert/strict"
import {randomUUID} from "node:crypto"
import {chromium} from "playwright-core"
import {preview} from "vite"
import mongoose from "mongoose"
import {MongoMemoryReplSet} from "mongodb-memory-server-core"
import {createApp} from "../src/app.js"

const rs=await MongoMemoryReplSet.create({binary:{version:"8.0.12"},replSet:{count:1}})
let db,server
try {
  db=await mongoose.createConnection(rs.getUri("isolated")).asPromise()
  const app=await createApp(db)
  await new Promise(resolve=>{server=app.listen(0,"127.0.0.1",resolve)})
  const base="http://127.0.0.1:"+server.address().port+"/api/v1/"
  function client() {
    let cookie=""
    return async(path,body,status=200,key=randomUUID())=>{
      const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"content-type":"application/json",cookie,"Idempotency-Key":key},body:body?JSON.stringify(body):undefined})
      const cookies=response.headers.getSetCookie()
      if(cookies.length) cookie=cookies.map(c=>c.split(";")[0]).join("; ")
      const result=await response.json()
      assert.equal(response.status,status,path+" "+(result.error||response.status))
      return result
    }
  }
  const owner=client(),store=client(),other=client(),password=randomUUID()
  const register=email=>({email,password,company:"Test Co"})
  await owner("health")
  await owner("materials",null,401)
  await owner("auth/register",register("a@example.test"))
  await owner("auth/refresh",{})
  const project={action:"Project",name:"North",budget:50000,progress:0,location:"City",client:"Test",version:0}
  const key=randomUUID()
  await owner("projects",{...project,expectedUser:"other@example.test"},409)
  const state=await owner("projects",project,200,key)
  assert.equal((await owner("projects",project,200,key)).version,1)
  await owner("projects",{...project,name:"West"},409,key)
  const id=state.data.projects[0].id
  await owner("sites",{action:"Site",name:"A",project:id,version:1})
  const sites=await owner("sites",{action:"Site",name:"B",project:id,version:2})
  const [a,b]=sites.data.sites
  await owner("users",{action:"Member",email:"s@example.test",password,role:"Store",site:a.id,version:3})
  await store("auth/login",{email:"s@example.test",password:randomUUID()},401)
  await store("auth/login",{email:"s@example.test",password})
  assert.equal((await store("sites")).total,1)
  const request={action:"Request",site:b.id,name:"R1",materialId:"cement",qty:100,work:"Foundation",version:4}
  await store("purchase-requests",request,403)
  const order=(await store("purchase-requests",{...request,site:a.id})).data.orders[0]
  await store("materials",{action:"ToggleMaterial",id:"cement",version:5},403)
  await owner("purchase-requests",{action:"Accept",id:order.id,reason:"OK",version:5})
  const supplier=(await owner("suppliers",{action:"Supplier",name:"Vendor",contact:"Test",version:6})).data.suppliers[0].id
  await owner("purchase-orders",{action:"Quote",id:order.id,rate:400,supplier,terms:"Local",version:7})
  await owner("purchase-orders",{action:"Order",id:order.id,supplier,reason:"Available",version:8})
  const receipt={action:"Delivery",id:order.id,qty:80,rejected:2,ref:"D",version:9}
  const race=await Promise.all(["1","2"].map(ref=>store("grns",{...receipt,ref},200).catch(e=>e.actual)))
  assert.equal(race.filter(v=>v===409).length,1)
  assert.equal(race.filter(v=>v?.version===10).length,1)
  const pending=(await owner("workspace")).data.orders[0]
  assert.equal(pending.state.accepted,0)
  const review={action:"ApproveGRN",id:order.id,receiptId:pending.receipts[0].id,reason:"Checked",version:10}
  await store("grns",review,403)
  const approved=await owner("grns",review)
  assert.equal(approved.data.orders[0].state.accepted,78)
  await owner("grns",{...review,version:11},400)
  await store("inventory",{action:"Issue",id:order.id,qty:79,ref:"I",version:11},400)
  const local={...request,site:a.id,name:"Local",qty:60,version:11}
  const reserved=await store("purchase-requests",local)
  assert.equal(reserved.data.orders[1].bags,0)
  await store("inventory",{action:"Issue",id:order.id,qty:19,ref:"I",version:12},400)
  const second=await store("purchase-requests",{...local,name:"Other",qty:30,version:12})
  assert.equal(second.data.orders[2].bags,12)
  await owner("purchase-requests",{action:"Reject",id:second.data.orders[2].id,reason:"Deferred",version:13})
  const covered=reserved.data.orders[1].id
  await owner("purchase-requests",{action:"Accept",id:covered,reason:"Local",version:14})
  const issued=await store("inventory",{action:"IssueReserved",id:covered,version:15})
  assert.equal(issued.data.orders[0].state.reserved,0)
  assert.equal(issued.data.orders[0].state.used,60)
  await store("inventory",{action:"IssueReserved",id:covered,version:16},400)
  const incident={action:"Incident",site:b.id,name:"SAF-1",result:"High",detail:"Test incident",responsible:"Lead",version:16}
  await store("findings",incident,403)
  const finding=(await owner("findings",incident)).data.findings[0]
  assert.equal((await store("workspace")).data.findings.length,0)
  await store("findings",{action:"Resolve",id:finding.id,resolution:"Reviewed",version:17},403)
  await owner("findings",{action:"Resolve",id:finding.id,resolution:"Reviewed",version:17})
  await owner("findings",{action:"Resolve",id:finding.id,resolution:"Again",version:18},400)
  const task={action:"Task",name:"Pour",site:b.id,start:"2026-01-01",due:"2026-01-10",priority:"High",dependency:"none",assignee:"Lead",version:18}
  const first=(await owner("tasks",task)).data.tasks[0].id
  const secondTask=(await owner("tasks",{...task,name:"Cure",dependency:first,version:19})).data.tasks[1].id
  assert.equal((await store("tasks")).total,0)
  const progress={action:"TaskProgress",progress:100,note:"Completed",version:20}
  await store("tasks",{...progress,id:first},403)
  await owner("tasks",{...progress,id:secondTask},400)
  await owner("tasks",{...progress,id:first})
  await owner("tasks",{...progress,id:secondTask,version:21})
  await other("auth/register",register("b@example.test"))
  assert.equal((await other("projects")).total,0)
  await other("sites",{action:"Site",name:"Foreign",project:id,version:0},400)
  await other("materials",{action:"ToggleMaterial",version:0,companyId:state.user.company,id:"cement"},409)
  const role={action:"ChangeRole",email:"s@example.test",role:"Viewer",version:22}
  await other("users",{...role,version:0},400)
  await store("users",role,403)
  await owner("users",{...role,version:0},409)
  await owner("users",{...role,role:"Owner"},400)
  await owner("users",{...role,email:"a@example.test"},400)
  const roleKey=randomUUID()
  await owner("users",role,200,roleKey)
  assert.equal((await owner("users",role,200,roleKey)).version,23)
  await store("workspace",null,401)
  await store("auth/login",{email:role.email,password})
  const viewer=await store("workspace")
  assert.equal(viewer.user.role,"Viewer")
  assert.equal(viewer.user.site,a.id)
  const brand={action:"Branding",name:"North Build",accent:"Plum",version:23}
  await store("company",brand,403)
  await owner("company",brand)
  await owner("company",{action:"Branch",name:"HQ",location:"City",version:24})
  assert.equal((await store("workspace")).data.branches.length,0)
  assert.equal((await owner("workspace")).data.branding[0].name,brand.name)
  await owner("auth/logout",{})
  await owner("workspace",null,401)
  const web=await preview({mode:"test",preview:{host:"127.0.0.1",port:4190,proxy:{
    "/api/v1":{target:new URL(base).origin,headers:{origin:"http://localhost:5173"}}
  }}})
  const browser=await chromium.launch({channel:"msedge"})
  try {
    const page=await browser.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(web.resolvedUrls.local[0]+"company")
    await page.getByText("Switch to MongoDB").click()
    await page.getByText("MongoDB · Express API").waitFor()
    const form=page.locator("form").first()
    await form.locator("[name=email]").fill("a@example.test")
    await form.locator("[name=password]").fill(password)
    await form.locator("button").click()
    await page.getByText("1 projects · 2 sites").waitFor()
    await page.click('nav a[href="/projects"]')
    await page.getByText("Edit project").click()
    await page.fill("details [name=name]","North Tower")
    await page.getByText("Save project").click()
    await page.getByText("North Tower · 0%").waitFor()
    await page.reload()
    await page.getByText("North Tower · 0%").waitFor()
    await checkRegisters(page,true)
    await page.getByText("Sign out").click()
    await page.getByText("Switch to SQLite").waitFor()
  } finally {
    await browser.close()
    await web.close()
  }
  console.log("Mongo replica API and browser checks passed")
} finally {
  server?.close()
  await db?.close()
  await rs.stop()
}
