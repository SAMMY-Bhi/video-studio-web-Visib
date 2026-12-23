import {NextResponse} from "next/server";
import {z} from "zod";
const RequestSchema=z.object({projectId:z.string().optional(),project:z.record(z.unknown()),testFixture:z.boolean().optional()});
export const runtime="nodejs";
export async function POST(request:Request){
 const parsed=RequestSchema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Invalid render request"},{status:400});
 const endpoint=process.env.RENDER_WORKER_URL,token=process.env.RENDER_WORKER_TOKEN;
 if(!endpoint||!token)return NextResponse.json({error:"Render worker is not configured. Set RENDER_WORKER_URL and RENDER_WORKER_TOKEN on the server."},{status:503});
 try{
  if(parsed.data.testFixture&&process.env.ENABLE_TEST_FIXTURES!=="true")return NextResponse.json({error:"Render test fixtures are disabled"},{status:403});
  const url=new URL(parsed.data.testFixture?"/__test/render":"/jobs",endpoint);
  const response=await fetch(url,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+token},body:JSON.stringify(parsed.data.testFixture?{}:{projectId:parsed.data.projectId,project:parsed.data.project}),signal:AbortSignal.timeout(15000)});
  const payload=await response.json().catch(()=>({}));
  return NextResponse.json(payload,{status:response.status});
 }catch{return NextResponse.json({error:"Render worker could not be reached"},{status:502})}
}
