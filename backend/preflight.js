import {DatabaseSync} from "node:sqlite"
import {homedir} from "node:os"
import {join} from "node:path"
import process from "node:process"
import {inspectDatabase} from "./inspectDatabase.js"
const db=new DatabaseSync(join(homedir(),".construct360","local.sqlite"),{readOnly:true})
try {
  db.exec("BEGIN")
  const summary=inspectDatabase(db)
  console.log("Read-only SQLite preflight",summary)
  if(summary.issues) process.exitCode=1
} finally {db.close()}

