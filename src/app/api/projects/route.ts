import {NextResponse} from "next/server";
import {listProjects,saveProject} from "@/lib/projectStore";
export const runtime="nodejs";
export async function GET(){try{return NextResponse.json({projects:await listProjects()})}catch{return NextResponse.json({error:"Could not list projects"},{status:500})}}
export async function POST(request:Request){const body=await request.json().catch(()=>null);try{return NextResponse.json({project:await saveProject(body)},{status:201})}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid project"},{status:400})}}
export async function PUT(request:Request){const body=await request.json().catch(()=>null);if(!body?.id)return NextResponse.json({error:"Project id is required"},{status:400});try{return NextResponse.json({project:await saveProject(body)})}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid project"},{status:400})}}
