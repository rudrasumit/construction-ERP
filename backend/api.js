import { DatabaseSync } from "node:sqlite"
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto"
import { promisify } from "node:util"
import { homedir } from "node:os"
import { join } from "node:path"
import { mkdirSync } from "node:fs"
import {upgradeCatalogue} from "./materials.js"
import {apply,empty,field,check} from "./business.js"

const derive=promisify(scrypt)
const token=()=>randomBytes(32).toString("hex")
const digest=value=>createHash("sha256").update(value).digest("hex")

export function api(memory=false) {
  const directory=join(homedir(),".construct360")
  if(!memory) mkdirSync(directory,{recursive:true,mode:0o700})
  const db=new DatabaseSync(memory ? ":memory:" : join(directory,"local.sqlite"))
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies(id INTEGER PRIMARY KEY,name TEXT,version INTEGER DEFAULT 0,data TEXT);
    CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,hash BLOB,role TEXT,company INTEGER REFERENCES companies);
    CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,email TEXT REFERENCES users,expires INTEGER);
  `)
  const query=sql=>db.prepare(sql)
  const attempts=new Map()
  async function credentials(body) {
    const email=field(body.email).toLowerCase()
    check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),"Check email address.")
    check(typeof body.password==="string" && body.password.length>=12 && body.password.length<=128,"Use 12–128 characters for the password.")
    const account=query("SELECT * FROM users WHERE email=?").get(email)
    const salt=account?.salt || token()
    const hash=await derive(body.password,salt,64)
    if(body.action==="Login") {
      check(account && timingSafeEqual(account.hash,hash),"Invalid login.")
    } else check(!account,"Email already registered.")
    return {email,salt,hash}
  }
  return async function handle(req,res,next) {
    if(req.url!=="/api/workspace") return next()
    res.setHeader("Content-Type","application/json")
    res.setHeader("Cache-Control","no-store")
    const send=(status,value)=>{res.statusCode=status;res.end(JSON.stringify(value))}
    let transaction=false
    try {
      const host=req.headers.host
      check(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host),"Local access only.")
      check(req.method==="POST" && req.headers["content-type"]==="application/json" && req.headers.origin==="http://"+host,"Invalid origin.")
      let raw=""
      req.setEncoding("utf8")
      for await(const chunk of req) {raw+=chunk;check(raw.length<16000,"Request too large.")}
      const body=JSON.parse(raw)
      const {action,version}=body
      let key=digest(req.headers.cookie?.match(/(?:^|; )erp=([a-f0-9]{64})/)?.[1] || "")
      const cookie=(value,age)=>res.setHeader("Set-Cookie","erp="+value+"; HttpOnly; SameSite=Strict; Path=/api; Max-Age="+age)
      let auth
      if(["Register","Login","Member"].includes(action)) {
        const minute=Math.floor(Date.now()/60000)
        if(!attempts.has(minute)) attempts.clear()
        attempts.set(minute,(attempts.get(minute)||0)+1)
        check(attempts.get(minute)<=30,"Try again in one minute.")
        auth=await credentials(body)
      }
      db.exec("BEGIN IMMEDIATE")
      transaction=true
      query("DELETE FROM sessions WHERE expires<=?").run(Date.now())
      if(action==="Logout" || action==="Register" || action==="Login") {
        query("DELETE FROM sessions WHERE key=?").run(key)
        cookie("",0)
        if(action==="Register") {
          const company=query("INSERT INTO companies(name,data) VALUES(?,?)").run(field(body.company),JSON.stringify(empty)).lastInsertRowid
          query("INSERT INTO users VALUES(?,?,?,?,?)").run(auth.email,auth.salt,auth.hash,"Owner",company)
        }
        if(action!=="Logout") {
          const value=token()
          key=digest(value)
          query("INSERT INTO sessions VALUES(?,?,?)").run(key,auth.email,Date.now()+28800000)
          cookie(value,28800)
        }
      }
      const user=query("SELECT users.email,role,company FROM users JOIN sessions USING(email) WHERE key=?").get(key)
      let result=null
      if(user) {
        const company=query("SELECT * FROM companies WHERE id=?").get(user.company)
        const data={branding:[],branches:[],tasks:[],attendance:[],findings:[],...JSON.parse(company.data)}
        upgradeCatalogue(data)
        if(!["Read","Register","Login"].includes(action)) {
          check(body.expectedUser===undefined || body.expectedUser===user.email,"Account changed. Reload to verify your login.")
          check(version===company.version && body.companyId===user.company,"Records changed. Reload before retrying.")
          if(action==="ChangeRole") {
            check(user.role==="Owner" && typeof body.email==="string" && body.email!==user.email &&
              ["Owner","Store","Accounts","Viewer"].includes(body.role),"Permission denied.")
            const previous=query("SELECT role FROM users WHERE company=? AND email=?").get(user.company,body.email)
            check(previous && previous.role!==body.role,"Select a member and a different role.")
            query("UPDATE users SET role=? WHERE company=? AND email=?").run(body.role,user.company,body.email)
            query("DELETE FROM sessions WHERE email=?").run(body.email)
            data.audit.unshift({action,target:body.email+" · "+previous.role+" → "+body.role,actor:user.email,time:new Date().toISOString()})
          } else if(action==="Member") {
            check(user.role==="Owner" && ["Store","Accounts","Viewer","Owner"].includes(body.role),"Permission denied.")
            query("INSERT INTO users VALUES(?,?,?,?,?)").run(auth.email,auth.salt,auth.hash,body.role,user.company)
            data.audit.unshift({action,target:auth.email,actor:user.email,time:new Date().toISOString()})
          } else apply(data,body,user)
          query("UPDATE companies SET data=?,version=version+1 WHERE id=?").run(JSON.stringify(data),user.company)
          company.version++
        }
        const members=user.role==="Owner"?query("SELECT email,role FROM users WHERE company=?").all(user.company):[]
        result={user,company:company.name,version:company.version,data,members}
      } else check(["Read","Logout"].includes(action),"Sign in again.")
      db.exec("COMMIT")
      transaction=false
      send(200,result)
    } catch(error) {
      if(transaction) db.exec("ROLLBACK")
      send(400,{error:error.constructor===Error && !error.code ? error.message : "Unable to process request. Check entries and retry."})
    }
  }
}
