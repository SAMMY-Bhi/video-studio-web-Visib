import {NextResponse} from "next/server";
import {deleteProject,getProject} from "@/lib/projectStore";
export const runtime="nodejs";
type Ctx={params:Promise<{id:string}>};
export async function GET(_request:Request,{params}:Ctx){const {id}=await params;const project=await getProject(id);return project?NextResponse.json({project}):NextResponse.json({error:"Project not found"},{status:404})}
export async function DELETE(_request:Request,{params}:Ctx){const {id}=await params;const ok=await deleteProject(id);return ok?NextResponse.json({deleted:true}):NextResponse.json({error:"Project not found"},{status:404})}
