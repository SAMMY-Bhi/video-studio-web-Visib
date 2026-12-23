import {NextResponse} from "next/server";
export const runtime="nodejs";
const allowed=new Set(["audio/mpeg","audio/mp3","audio/wav","audio/x-wav","audio/mp4","audio/aac","audio/ogg"]);
export async function POST(request:Request){
 const endpoint=process.env.RENDER_WORKER_URL,token=process.env.RENDER_WORKER_TOKEN;
 if(!endpoint||!token)return NextResponse.json({error:"Render worker is not configured"},{status:503});
 try{const form=await request.formData(),file=form.get("file");if(!(file instanceof File))return NextResponse.json({error:"Choose an audio file first"},{status:400});if(!allowed.has(file.type.toLowerCase()))return NextResponse.json({error:"Use MP3, WAV, M4A, AAC or OGG audio"},{status:415});if(file.size<1||file.size>100*1024*1024)return NextResponse.json({error:"Audio file must be under 100 MB"},{status:413});const response=await fetch(new URL("/audio",endpoint),{method:"POST",headers:{authorization:"Bearer "+token,"content-type":file.type},body:await file.arrayBuffer(),signal:AbortSignal.timeout(60000)});const payload=await response.json().catch(()=>({}));return NextResponse.json(payload,{status:response.status})}catch{return NextResponse.json({error:"Could not upload audio to render worker"},{status:502})}
}
