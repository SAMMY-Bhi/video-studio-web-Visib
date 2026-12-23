import {NextResponse} from "next/server";
import {getCurrentUser,isSameOrigin} from "@/lib/auth";
import {deleteProject,getProject} from "@/lib/projectStore";
export const runtime="nodejs";
type Ctx={params:Promise<{id:string}>};
export async function GET(request:Request,{params}:Ctx){const user=await getCurrentUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});const {id}=await params;const project=await getProject(id,user.id);return project?NextResponse.json({project},{headers:{"cache-control":"private, no-store"}}):NextResponse.json({error:"Project not found"},{status:404})}
export async function DELETE(request:Request,{params}:Ctx){const user=await getCurrentUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});const {id}=await params;const ok=await deleteProject(id,user.id);return ok?NextResponse.json({deleted:true}):NextResponse.json({error:"Project not found"},{status:404})}
