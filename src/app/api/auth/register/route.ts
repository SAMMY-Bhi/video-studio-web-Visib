import {NextResponse} from "next/server";
import {attachSession,isSameOrigin,registerUser} from "@/lib/auth";
export const runtime="nodejs";
const registrations=new Map<string,{count:number;until:number}>();
export async function POST(request:Request){
 if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});
 const ip=(request.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim(),now=Date.now(),entry=registrations.get(ip);if(entry&&entry.until>now&&entry.count>=5)return NextResponse.json({error:"Too many account creation attempts. Try again later."},{status:429});if(!entry||entry.until<=now)registrations.set(ip,{count:1,until:now+60*60*1000});else entry.count++;
 const body=await request.json().catch(()=>null);if(!body||typeof body.email!=="string"||typeof body.password!=="string")return NextResponse.json({error:"Email and password are required"},{status:400});
 try{const user=await registerUser(body.email,body.password);return attachSession(NextResponse.json({user},{status:201}),user.id)}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not create account"},{status:400})}
}
