import {NextResponse} from "next/server";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{jobId:string}>}){
 const {jobId}=await params;const endpoint=process.env.RENDER_WORKER_URL,token=process.env.RENDER_WORKER_TOKEN;
 if(!endpoint||!token)return NextResponse.json({error:"Render worker is not configured"},{status:503});
 if(!/^[a-zA-Z0-9_-]{1,128}$/.test(jobId))return NextResponse.json({error:"Invalid job id"},{status:400});
 try{const response=await fetch(new URL("/jobs/"+encodeURIComponent(jobId),endpoint),{headers:{authorization:"Bearer "+token},signal:AbortSignal.timeout(10000),cache:"no-store"});return NextResponse.json(await response.json().catch(()=>({})),{status:response.status})}catch{return NextResponse.json({error:"Render worker could not be reached"},{status:502})}
}
