import {databaseEnabled,dbQuery} from "./db";
import {mkdir,readFile,writeFile,readdir,rename,unlink} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {OrientationSchema,ScriptSegmentSchema,ClipCandidateSchema} from "./types";
const ProjectSchema=z.object({id:z.string().uuid().optional(),name:z.string().trim().min(1).max(120),script:z.string().max(50000),wpm:z.number().int().min(60).max(300),orientation:OrientationSchema,segments:z.array(ScriptSegmentSchema).max(300),clips:z.record(z.array(ClipCandidateSchema).max(30)).default({}),audioId:z.string().uuid().optional()});
const StoredProjectSchema=ProjectSchema.extend({id:z.string().uuid(),userId:z.string().min(1),updatedAt:z.string().datetime()});
export type StoredProject=z.infer<typeof StoredProjectSchema>;
const root=path.resolve(process.env.PROJECTS_DIR||path.join(process.cwd(),"data","projects"));
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function ensure(){await mkdir(root,{recursive:true,mode:0o700})}
function projectPath(id:string){return path.join(root,id+".json")}
export async function listProjects(userId:string):Promise<StoredProject[]>{if(databaseEnabled()){const result=await dbQuery<{data:StoredProject}>("SELECT data FROM projects WHERE user_id=$1 ORDER BY updated_at DESC",[userId]);return result.rows.map(row=>row.data)}await ensure();const names=await readdir(root).catch(()=>[]);const rows=await Promise.all(names.filter(n=>n.endsWith(".json")&&uuidPattern.test(n.slice(0,-5))).map(async n=>{try{const parsed=StoredProjectSchema.safeParse(JSON.parse(await readFile(path.join(root,n),"utf8")));return parsed.success&&parsed.data.userId===userId?parsed.data:null}catch{return null}}));return rows.filter((p):p is StoredProject=>p!==null).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))}
export async function getProject(id:string,userId:string):Promise<StoredProject|null>{if(!uuidPattern.test(id))return null;if(databaseEnabled()){const result=await dbQuery<{data:StoredProject}>("SELECT data FROM projects WHERE id=$1 AND user_id=$2",[id,userId]);return result.rows[0]?.data??null}await ensure();try{const parsed=StoredProjectSchema.safeParse(JSON.parse(await readFile(projectPath(id),"utf8")));return parsed.success&&parsed.data.userId===userId?parsed.data:null}catch{return null}}
export async function saveProject(input:unknown,userId:string):Promise<StoredProject>{
 const parsed=ProjectSchema.safeParse(input);if(!parsed.success)throw new Error("Invalid project data: "+parsed.error.issues[0]?.message);
 const id=parsed.data.id??randomUUID();if(parsed.data.id){const existing=await readExisting(id);const fileExists=await readFile(projectPath(id),"utf8").then(()=>true).catch(()=>false);if(fileExists&&(!existing||existing.userId!==userId))throw new Error("Project not found")}
 const project:StoredProject={...parsed.data,id,userId,updatedAt:new Date().toISOString()};if(databaseEnabled()){const result=await dbQuery("INSERT INTO projects(id,user_id,data,updated_at) VALUES($1,$2,$3::jsonb,$4) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,updated_at=EXCLUDED.updated_at WHERE projects.user_id=EXCLUDED.user_id RETURNING id",[id,userId,JSON.stringify(project),project.updatedAt]);if(result.rowCount!==1)throw new Error("Project not found");return project}await ensure();const destination=projectPath(id),temporary=path.join(root,"."+id+"."+randomUUID()+".tmp");
 try{await writeFile(temporary,JSON.stringify(project,null,2),{encoding:"utf8",mode:0o600,flag:"wx"});await rename(temporary,destination)}catch(error){await unlink(temporary).catch(()=>undefined);throw error}return project;
}
async function readExisting(id:string):Promise<StoredProject|null>{try{const parsed=StoredProjectSchema.safeParse(JSON.parse(await readFile(projectPath(id),"utf8")));return parsed.success?parsed.data:null}catch{return null}}
export async function deleteProject(id:string,userId:string):Promise<boolean>{if(!uuidPattern.test(id))return false;if(databaseEnabled()){const result=await dbQuery("DELETE FROM projects WHERE id=$1 AND user_id=$2",[id,userId]);return result.rowCount===1}const project=await getProject(id,userId);if(!project)return false;try{await unlink(projectPath(id));return true}catch{return false}}
