import {NextResponse} from "next/server";
import {attachSession,authenticateUser,isSameOrigin} from "@/lib/auth";
export const runtime="nodejs";
const attempts=new Map<string,{count:number;until:number}>();
export async function POST(request:Request){
 if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});
 const key=(request.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();const now=Date.now(),entry=attempts.get(key);
 if(entry&&entry.until>now&&entry.count>=10)return NextResponse.json({error:"Too many sign-in attempts. Try again later."},{status:429});
 const body=await request.json().catch(()=>null);if(!body||typeof body.email!=="string"||typeof body.password!=="string")return NextResponse.json({error:"Email and password are required"},{status:400});
 const user=await authenticateUser(body.email,body.password);
 if(!user){if(!entry||entry.until<=now)attempts.set(key,{count:1,until:now+15*60*1000});else entry.count++;return NextResponse.json({error:"Email or password is incorrect"},{status:401})}
 attempts.delete(key);return attachSession(NextResponse.json({user}),user.id);
}
