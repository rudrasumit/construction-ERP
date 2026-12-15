import mongoose from "mongoose"
import process from "node:process"
import {homedir} from "node:os"
import {mkdir} from "node:fs/promises"
import {join} from "node:path"
import {createApp} from "./src/app.js"

let replica,db,server
async function close() {
  server?.close()
  await db?.close()
  await replica?.stop({doCleanup:false})
}
try {
  let uri=process.env.MONGODB_URI
  if(!uri) {
    const {MongoMemoryReplSet}=await import("mongodb-memory-server-core")
    const dbPath=join(homedir(),".construct360","mongo")
    await mkdir(dbPath,{recursive:true,mode:0o700})
    replica=await MongoMemoryReplSet.create({
      binary:{version:"8.0.12"},instanceOpts:[{dbPath,port:27017}],
      replSet:{count:1,name:"construct360",ip:"127.0.0.1",storageEngine:"wiredTiger"}
    })
    uri=replica.getUri("construction_erp")
  }
  db=await mongoose.createConnection(uri,{serverSelectionTimeoutMS:8000}).asPromise()
  const hello=await db.db.admin().command({hello:1})
  if(!hello.setName && hello.msg!=="isdbgrid") throw new Error("Replica set required")
  if(process.env.JWT_SECRET!==undefined && process.env.JWT_SECRET.length<32) throw new Error("Invalid secret")
  const app=await createApp(db,process.env.JWT_SECRET)
  server=app.listen(5000,"127.0.0.1",async error=>{
    if(error) {console.error("Port 5000 unavailable");await close();process.exitCode=1;return}
    console.log("Construct360 API http://localhost:5000/api/v1/health")
  })
  process.once("SIGINT",close)
  process.once("SIGTERM",close)
} catch(error) {
  console.error("Startup failed. Check replica set, data directory and environment.",error.code||error.name)
  await close()
  process.exitCode=1
}
