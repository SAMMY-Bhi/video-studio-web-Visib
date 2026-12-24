import {NextResponse} from "next/server";
import {clearSession,isSameOrigin} from "@/lib/auth";
export const runtime="nodejs";
export async function POST(request:Request){if(!isSameOrigin(request))return NextResponse.json({error:"Request origin is not allowed"},{status:403});return clearSession(NextResponse.json({ok:true}))}
