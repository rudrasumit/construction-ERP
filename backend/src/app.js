import {randomUUID} from "node:crypto"
import express from "express"
import helmet from "helmet"
import {rateLimit} from "express-rate-limit"
import swagger from "swagger-ui-express"
import {randomBytes} from "node:crypto"
import {models,load,mutate,snapshot,requireRule} from "./store.js"
import {authRoutes,credentials,hash} from "./auth.js"

const resources={
  materials:["Material","ToggleMaterial"],projects:["Project","Archive"],sites:["Site"],suppliers:["Supplier"],
  tasks:["Task","TaskProgress"],attendance:["Attendance"],findings:["Incident","Inspection","Resolve"],workforce:["people"],equipment:["equipment"],documents:["documents"],users:["Member","ChangeRole"],company:["Branding","Branch"],"purchase-requests":["Request","Accept","Reject"],"purchase-orders":["Quote","Order"],
  grns:["Delivery","ApproveGRN","RejectGRN"],inventory:["Issue","Return","IssueReserved"],"stock-transfers":["Dispatch","Receive"],
  invoices:["Invoice","Approve"],payments:["Payment"],expenses:["expenses"],boqs:["boq"],"daily-reports":["reports"]
}
const lists={tasks:"tasks",materials:"materials",projects:"projects",sites:"sites",suppliers:"suppliers","purchase-orders":"orders",expenses:"expenses",boqs:"boq","daily-reports":"reports"}
const paths={}
function documentRoute(path,method,summary) {
  paths[path]??={}
  paths[path][method]={summary,responses:{200:{description:"Success"},400:{description:"Validation error"},401:{description:"Sign in required"},403:{description:"Permission denied"},409:{description:"Conflict"}}}
  if(method==="post") paths[path][method].requestBody={required:true,content:{"application/json":{schema:{type:"object",additionalProperties:true}}}}
}
for(const name of ["health","workspace",...Object.keys(lists)]) documentRoute("/"+name,"get","Read "+name)
for(const action of ["register","login","refresh","logout"]) documentRoute("/auth/"+action,"post",action)
for(const [name,actions] of Object.entries(resources)) documentRoute("/"+name,"post",actions.join(" / "))
const spec={openapi:"3.0.3",info:{title:"Construct360 local API",version:"1.0.0"},servers:[{url:"/api/v1"}],paths}

export async function createApp(db,secret=randomBytes(48).toString("hex")) {
  const m=await models(db)
  const app=express()
  app.use(helmet({contentSecurityPolicy:{directives:{upgradeInsecureRequests:null}}}))
  app.get("/openapi.json",(req,res)=>res.json(spec))
  app.use("/api-docs",swagger.serve,swagger.setup(spec,{swaggerOptions:{validatorUrl:null}}))
  const router=express.Router()
  app.use("/api/v1",router)
  router.get("/health",async(req,res)=>{
    await db.db.admin().ping()
    res.json({status:"ok",database:"MongoDB"})
  })
  router.use((req,res,next)=>{
    res.setHeader("Cache-Control","no-store")
    const origin=req.get("origin")
    requireRule(!origin || ["http://localhost:5173","http://127.0.0.1:5173","http://127.0.0.1:5000","http://localhost:5000"].includes(origin),403,"Use the local application.")
    requireRule(req.method==="GET" || req.is("application/json"),415,"Send JSON.")
    next()
  })
  router.use(rateLimit({windowMs:60000,limit:300,standardHeaders:true,legacyHeaders:false}))
  router.use((req,res,next)=>{
    const requestId=randomUUID()
    res.setHeader("X-Request-Id",requestId)
    res.on("finish",()=>console.info(requestId,req.method,req.route?.path||"api",res.statusCode))
    next()
  })
  router.use(express.json({limit:"32kb"}))
  router.use((req,res,next)=>{
    if(req.method==="POST") requireRule(req.body && typeof req.body==="object" && !Array.isArray(req.body),400,"JSON object required.")
    next()
  })
  router.use(["/auth","/users"],rateLimit({windowMs:60000,limit:35,standardHeaders:true,legacyHeaders:false}))
  authRoutes(router,m,db,secret)
  async function read(req) {
    return db.transaction(async tx=>snapshot(m,req.member,await load(m,req.member,tx),tx))
  }
  router.get("/workspace",async(req,res)=>res.json(await read(req)))
  for(const [path,kind] of Object.entries(lists)) router.get("/"+path,async(req,res)=>{
    const state=await read(req)
    const {page="1",limit="25",q="",sort="asc"}=req.query
    requireRule(/^[1-9]\d{0,5}$/.test(page) && /^[1-9]\d?$|^100$/.test(limit) && typeof q==="string" && ["asc","desc"].includes(sort),400,"Check pagination.")
    const rows=state.data[kind].filter(r=>(path!=="purchase-orders" || r.status==="Ordered") &&
      [r.name,r.code].some(v=>v?.toLowerCase().includes(q.toLowerCase())))
    rows.sort((a,b)=>a.name.localeCompare(b.name)*(sort==="asc"?1:-1))
    res.json({version:state.version,total:rows.length,items:rows.slice((page-1)*limit,page*limit)})
  })
  for(const [path,actions] of Object.entries(resources)) router.post("/"+path,async(req,res)=>{
    const body=req.body,user=req.member
    requireRule(body.expectedUser===undefined || body.expectedUser===user.email,409,"Account changed. Reload to verify your login.")
    requireRule(actions.includes(body.action),400,"Unsupported action.")
    let member
    if(body.action==="Member") {
      requireRule(user.role==="Owner",403,"Owner access required.")
      requireRule(typeof body.role==="string" && body.role,400,"Role required.")
      member=await credentials(body,body.role)
      if(body.site!==undefined) {
        requireRule(typeof body.site==="string" && body.site.length>0,400,"Invalid site assignment.")
        member.site=body.site
      }
    }
    const key=req.get("Idempotency-Key")
    requireRule(typeof key==="string" && /^[\w-]{8,100}$/.test(key),400,"Idempotency-Key required.")
    const result=await db.transaction(async tx=>{
      const state=await load(m,user,tx)
      const identity={company:user.company,user:user._id,key}
      const prior=await m.replay.findOne(identity).session(tx)
      const fingerprint=hash(JSON.stringify({...body,password:undefined}))
      if(prior) requireRule(!member && prior.hash===fingerprint,409,"Request key already used.")
      else {
        await mutate(m,user,state,body,tx,member)
        await m.replay.create([{...identity,hash:fingerprint}],{session:tx})
      }
      return snapshot(m,user,state,tx)
    })
    res.json(result)
  })
  app.use((err,req,res,next)=>{
    if(res.headersSent) return next(err)
    const status=err.code===11000?409:err.status||500
    res.status(status).json({error:err.code===11000?"Duplicate record.":status>=500?"Service unavailable.":err.type?"Invalid request body.":err.message})
  })
  return app
}
