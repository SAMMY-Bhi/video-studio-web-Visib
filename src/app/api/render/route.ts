import {NextResponse} from "next/server";
import {z} from "zod";
import {getCurrentUser,isSameOrigin} from "@/lib/auth";
import {getProject} from "@/lib/projectStore";
import {claimResource,ownsResource} from "@/lib/resourceOwnership";
const RequestSchema=z.object({projectId:z.union([z.string().uuid(),z.literal("")]).optional(),project:z.record(z.unknown()),testFixture:z.boolean().optional()});
export const runtime="nodejs";
export async function POST(request:Request){
 const user=await getCurrentUser(request);if(!user)return NextResponse.json({error:"Sign in required"},{status:401});if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});
 const parsed=RequestSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid render request"},{status:400});
 if(parsed.data.projectId&&!await getProject(parsed.data.projectId,user.id))return NextResponse.json({error:"Project not found"},{status:404});\n const audioId=parsed.data.project.audioId;if(typeof audioId==="string"&&!await ownsResource("audio",audioId,user.id))return NextResponse.json({error:"Audio resource not found"},{status:404});
 const endpoint=process.env.RENDER_WORKER_URL,token=process.env.RENDER_WORKER_TOKEN;if(!endpoint||!token)return NextResponse.json({error:"Render worker is not configured"},{status:503});
 try{if(parsed.data.testFixture&&process.env.ENABLE_TEST_FIXTURES!=="true")return NextResponse.json({error:"Render test fixtures are disabled"},{status:403});const url=new URL(parsed.data.testFixture?"/__test/render":"/jobs",endpoint);const response=await fetch(url,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify(parsed.data.testFixture?{}:{projectId:parsed.data.projectId,project:parsed.data.project}),signal:AbortSignal.timeout(15000)});const payload=await response.json().catch(()=>({}));if(!response.ok)return NextResponse.json(payload,{status:response.status});const jobId=payload?.job?.id;if(typeof jobId!=="string")return NextResponse.json({error:"Render worker returned an invalid job"},{status:502});await claimResource("render",jobId,user.id);return NextResponse.json(payload,{status:response.status})}catch{return NextResponse.json({error:"Render worker could not be reached"},{status:502})}
}
