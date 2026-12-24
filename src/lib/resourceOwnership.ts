import {databaseEnabled,dbQuery} from "./db";
import {mkdir,readFile,writeFile,rename,unlink} from "node:fs/promises";
import path from "node:path";
import {randomBytes} from "node:crypto";
type Kind="audio"|"render";
type Entry={kind:Kind;id:string;userId:string;createdAt:string};
const root=path.resolve(process.env.PROJECTS_DIR||path.join(process.cwd(),"data","projects"));
const file=path.join(root,"resource-owners.json");
let queue:Promise<unknown>=Promise.resolve();
async function read():Promise<Entry[]>{await mkdir(root,{recursive:true,mode:0o700});try{const data=JSON.parse(await readFile(file,"utf8"));return Array.isArray(data)?data:[]}catch{return []}}
export async function claimResource(kind:Kind,id:string,userId:string){if(databaseEnabled()){try{await dbQuery("INSERT INTO resource_owners(kind,resource_id,user_id) VALUES($1,$2,$3)",[kind,id,userId])}catch(error){if((error as {code?:string}).code==="23505")throw new Error("Resource ownership already exists");throw error}return}const task=queue.then(async()=>{const entries=await read();if(entries.some(x=>x.kind===kind&&x.id===id))throw new Error("Resource ownership already exists");entries.push({kind,id,userId,createdAt:new Date().toISOString()});const temp=file+"."+randomBytes(8).toString("hex")+".tmp";try{await writeFile(temp,JSON.stringify(entries),{encoding:"utf8",mode:0o600,flag:"wx"});await rename(temp,file)}catch(e){await unlink(temp).catch(()=>undefined);throw e}});queue=task.catch(()=>undefined);return task}
export async function ownsResource(kind:Kind,id:string,userId:string){if(databaseEnabled()){const result=await dbQuery("SELECT 1 FROM resource_owners WHERE kind=$1 AND resource_id=$2 AND user_id=$3",[kind,id,userId]);return result.rowCount===1}return (await read()).some(x=>x.kind===kind&&x.id===id&&x.userId===userId)}
