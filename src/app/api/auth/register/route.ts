import {NextResponse} from "next/server";
import {attachSession,isSameOrigin,registerUser} from "@/lib/auth";
export const runtime="nodejs";
export async function POST(request:Request){
 if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});
 const body=await request.json().catch(()=>null);if(!body||typeof body.email!=="string"||typeof body.password!=="string")return NextResponse.json({error:"Email and password are required"},{status:400});
 try{const user=await registerUser(body.email,body.password);return attachSession(NextResponse.json({user},{status:201}),user.id)}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not create account"},{status:400})}
}
