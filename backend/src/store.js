import { Schema } from "mongoose"
import { randomUUID } from "node:crypto"
import { isDeepStrictEqual } from "node:util"
import { empty,apply } from "../business.js"
import {upgradeCatalogue} from "../materials.js"

export function requireRule(ok,status,message) {
  if(!ok) throw Object.assign(new Error(message),{status})
}

export async function models(db) {
  const text={type:String,required:true}
  const options={timestamps:true,versionKey:false}
  const company=db.model("Organization",new Schema({_id:String,name:text,version:{type:Number,default:0}},options))
  const user=db.model("User",new Schema({
    _id:String,email:{...text,unique:true},hash:text,company:text,
    role:{...text,enum:["Owner","Store","Accounts","Viewer"]},site:String
  },options))
  const session=db.model("LoginSession",new Schema({
    _id:String,user:text,refresh:text,expires:{type:Date,expires:0}
  },options))
  const schema=new Schema({company:text,kind:text,key:text,value:{type:Schema.Types.Mixed,required:true}},options)
  schema.index({company:1,kind:1,key:1},{unique:true})
  schema.index({company:1,"value.code":1},{unique:true,partialFilterExpression:{kind:"materials"}})
  const record=db.model("Record",schema)
  const replay=db.model("Replay",new Schema({company:text,user:text,key:text,hash:text},options))
  await Promise.all([company,user,session,record,replay].map(model=>model.init()))
  await replay.collection.createIndex({company:1,user:1,key:1},{unique:true})
  return {company,user,session,record,replay}
}

export async function load(m,user,tx) {
  const current=await m.user.findOne({_id:user._id,company:user.company}).session(tx).lean()
  requireRule(current && current.role===user.role && current.site===user.site,403,"Access changed. Sign in again.")
  const org=await m.company.findById(user.company).session(tx).lean()
  requireRule(org,403,"Company unavailable.")
  const data=structuredClone(empty)
  data.materials=[]
  const rows=await m.record.find({company:user.company}).sort({_id:1}).session(tx).lean()
  for(const row of rows) data[row.kind].push(structuredClone(row.value))
  data.audit.reverse()
  if(!data.materials.length) {
    delete data.materials
    upgradeCatalogue(data)
  }
  return {org,data,rows}
}

// Scope all reads and restrict writes to the assigned site. Transfers across
// the scope boundary require a company-wide operator.
function visible(data,user) {
  if(!user.site) return data
  const site=data.sites.find(s=>s.id===user.site)
  const result={...data,branches:[],audit:[],sites:site?[site]:[],projects:data.projects.filter(p=>p.id===site?.project)}
  for(const kind of ["tasks","attendance","findings","expenses","people","equipment","reports","boq","documents","orders"])
    result[kind]=data[kind].filter(row=>row.site===user.site)
  // Cross-site dispatches remain company-wide until both sides can be redacted.
  result.orders=result.orders.filter(o=>!o.destination || o.destination===user.site)
  return result
}

export async function snapshot(m,user,state,tx) {
  const {company,email,role,site}=user
  const members=role==="Owner" ? await m.user.find({company},"email role site -_id").session(tx).lean() : []
  return {user:{company,email,role,site},members,company:state.org.name,version:state.org.version,data:visible(state.data,user)}
}

export async function mutate(m,user,state,body,tx,member) {
  const {org,data,rows}=state
  const company=user.company
  requireRule(body.version===org.version && (body.companyId===undefined || body.companyId===company),409,"Records changed. Reload before retrying.")
  if(user.site) {
    const site=body.action==="TaskProgress"?data.tasks.find(t=>t.id===body.id)?.site:
      body.action==="Attendance"?data.people.find(p=>p.id===body.person)?.site:
      ["Request","reports","expenses","Incident","Inspection"].includes(body.action)?body.site:visible(data,user).orders.find(o=>o.id===body.id)?.site
    requireRule(site===user.site && !["Dispatch","Receive"].includes(body.action),403,"Outside assigned site.")
  }
  if(body.action==="ChangeRole") {
    requireRule(user.role==="Owner",403,"Owner access required.")
    requireRule(typeof body.email==="string" && body.email!==user.email &&
      ["Owner","Store","Accounts","Viewer"].includes(body.role),400,"Select another member and a valid role.")
    const target=await m.user.findOne({company,email:body.email}).session(tx)
    requireRule(target && target.role!==body.role && !(target.site && body.role==="Owner"),400,"Invalid member or role for this site.")
    const previous=target.role
    target.role=body.role
    await target.save({session:tx})
    await m.session.deleteMany({user:target._id},{session:tx})
    data.audit.unshift({action:body.action,target:target.email+" · "+previous+" → "+target.role,actor:user.email,time:new Date().toISOString()})
  } else if(member) {
    requireRule(user.role==="Owner",403,"Owner access required.")
    requireRule(!member.site || (member.role!=="Owner" && data.sites.some(s=>s.id===member.site)),400,"Invalid site assignment.")
    await m.user.create([{...member,company}],{session:tx})
    data.audit.unshift({action:"Member",target:member.email,actor:user.email,time:new Date().toISOString()})
  } else {
    try {apply(data,body,user)}
    catch(e) {requireRule(false,e.message==="Permission denied."?403:400,e.constructor===Error?e.message:"Invalid entry.")}
  }
  data.audit[0].id=randomUUID()
  const updated=await m.company.updateOne({_id:company,version:org.version},{$inc:{version:1}},{session:tx})
  requireRule(updated.modifiedCount===1,409,"Stale write.")
  org.version++
  const originals=new Map(rows.map(row=>[row.kind+"/"+row.key,row.value]))
  const changes=[]
  for(const [kind,list] of Object.entries(data)) for(const value of list) {
    const key=value.id
    if(isDeepStrictEqual(originals.get(kind+"/"+key),value)) continue
    changes.push({updateOne:{filter:{company,kind,key},update:{$set:{value}},upsert:true}})
  }
  if(changes.length) await m.record.bulkWrite(changes,{session:tx})
}
