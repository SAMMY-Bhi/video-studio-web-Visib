import {mkdir,readFile,writeFile,readdir} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {OrientationSchema,ScriptSegmentSchema,ClipCandidateSchema} from "./types";
const ProjectSchema=z.object({id:z.string().uuid().optional(),name:z.string().min(1).max(120),script:z.string().max(50000),wpm:z.number().int().min(60).max(300),orientation:OrientationSchema,segments:z.array(ScriptSegmentSchema).max(300),clips:z.record(z.array(ClipCandidateSchema)).default({}),audioId:z.string().uuid().optional()});
export type StoredProject=z.infer<typeof ProjectSchema>&{id:string;updatedAt:string};
const root=path.join(process.cwd(),"data","projects");
async function ensure(){await mkdir(root,{recursive:true})}
export async function listProjects():Promise<StoredProject[]>{await ensure();const names=await readdir(root).catch(()=>[]);const rows=await Promise.all(names.filter(n=>n.endsWith(".json")).map(async n=>{try{return JSON.parse(await readFile(path.join(root,n),"utf8")) as StoredProject}catch{return null}}));return rows.filter((p):p is StoredProject=>!!p).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))}
export async function getProject(id:string){if(!/^[0-9a-f-]{36}$/i.test(id))return null;await ensure();try{return JSON.parse(await readFile(path.join(root,id+".json"),"utf8")) as StoredProject}catch{return null}}
export async function saveProject(input:unknown){const parsed=ProjectSchema.safeParse(input);if(!parsed.success)throw new Error("Invalid project data: "+parsed.error.issues[0]?.message);const id=parsed.data.id??randomUUID();const project:StoredProject={...parsed.data,id,updatedAt:new Date().toISOString()};await ensure();await writeFile(path.join(root,id+".json"),JSON.stringify(project,null,2),"utf8");return project}
export async function deleteProject(id:string){if(!/^[0-9a-f-]{36}$/i.test(id))return false;await ensure();try{const {unlink}=await import("node:fs/promises");await unlink(path.join(root,id+".json"));return true}catch{return false}}
