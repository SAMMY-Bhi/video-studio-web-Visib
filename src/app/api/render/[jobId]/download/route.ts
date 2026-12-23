import {NextResponse} from "next/server";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{jobId:string}>}){
 const {jobId}=await params;const endpoint=process.env.RENDER_WORKER_URL,token=process.env.RENDER_WORKER_TOKEN;
 if(!endpoint||!token)return NextResponse.json({error:"Render worker is not configured"},{status:503});
 if(!/^[a-f0-9-]{36}$/i.test(jobId))return NextResponse.json({error:"Invalid job id"},{status:400});
 try{const url=new URL("/outputs/"+jobId+"/output.mp4",endpoint);const response=await fetch(url,{headers:{authorization:"Bearer "+token},signal:AbortSignal.timeout(60000),cache:"no-store"});if(!response.ok)return NextResponse.json({error:"Rendered file is not ready"},{status:response.status});return new NextResponse(response.body,{status:200,headers:{"content-type":"video/mp4","content-disposition":"attachment; filename=scriptcut-export.mp4","cache-control":"private, no-store"}})}catch{return NextResponse.json({error:"Could not retrieve rendered file"},{status:502})}
}
