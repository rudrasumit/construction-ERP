import {randomBytes,randomUUID,createHash} from "node:crypto"
import {Buffer} from "node:buffer"
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"
import {requireRule} from "./store.js"

export const hash=value=>createHash("sha256").update(value).digest("hex")
const cookie=(req,key)=>req.headers.cookie?.split(/; */).find(c=>c.startsWith(key+"="))?.slice(key.length+1)
const options={httpOnly:true,sameSite:"strict",path:"/api/v1"}
const identity={issuer:"construct360",audience:"workspace"}

export async function credentials(body,role) {
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():""
  requireRule(email.length<=160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),400,"Invalid email.")
  requireRule(typeof body.password==="string" && body.password.length>=12 && Buffer.byteLength(body.password)<=72,400,"Use 12 characters minimum and at most 72 password bytes.")
  if(!role) return email
  requireRule(["Owner","Store","Accounts","Viewer"].includes(role),400,"Invalid role.")
  return {_id:randomUUID(),email,role,hash:await bcrypt.hash(body.password,12)}
}

export function authRoutes(router,m,db,secret) {
  function issue(res,sid,refresh) {
    const access=jwt.sign({sid},secret,{...identity,algorithm:"HS256",expiresIn:"15m"})
    res.cookie("c360access",access,{...options,maxAge:900000})
    res.cookie("c360refresh",refresh,{...options,maxAge:28800000})
    res.json({ok:true})
  }
  async function signIn(req,res) {
    const register=req.path==="/auth/register"
    const body=req.body
    let user
    if(register) {
      requireRule(typeof body.company==="string" && body.company.trim() && body.company.length<=160,400,"Enter a company name.")
      user={...await credentials(body,"Owner"),company:randomUUID()}
    } else {
      const email=await credentials(body)
      user=await m.user.findOne({email}).lean()
      requireRule(user && await bcrypt.compare(body.password,user.hash),401,"Invalid login.")
    }
    const sid=randomUUID(),refresh=randomBytes(32).toString("hex")
    await db.transaction(async session=>{
      if(register) {
        await m.company.create([{_id:user.company,name:body.company.trim()}],{session})
        await m.user.create([user],{session})
      }
      await m.session.deleteOne({refresh:hash(cookie(req,"c360refresh")||"")},{session})
      await m.session.create([{_id:sid,user:user._id,refresh:hash(refresh),expires:new Date(Date.now()+28800000)}],{session})
    })
    issue(res,sid,refresh)
  }
  router.post(["/auth/register","/auth/login"],signIn)
  router.post("/auth/refresh",async(req,res)=>{
    const refresh=randomBytes(32).toString("hex")
    const active=await m.session.findOneAndUpdate({refresh:hash(cookie(req,"c360refresh")||""),expires:{$gt:new Date()}},{$set:{refresh:hash(refresh)}})
    requireRule(active,401,"Sign in again.")
    issue(res,active._id,refresh)
  })
  router.post("/auth/logout",async(req,res)=>{
    await m.session.deleteOne({refresh:hash(cookie(req,"c360refresh")||"")})
    res.clearCookie("c360access",options).clearCookie("c360refresh",options).json({ok:true})
  })
  router.use(async(req,res,next)=>{
    let payload
    try {payload=jwt.verify(cookie(req,"c360access"),secret,{...identity,algorithms:["HS256"]})}
    catch {return res.status(401).json({error:"Sign in again."})}
    const active=await m.session.findOne({_id:payload.sid,expires:{$gt:new Date()}})
    req.member=active && await m.user.findById(active.user).select("-hash").lean()
    requireRule(req.member,401,"Sign in again.")
    next()
  })
}
