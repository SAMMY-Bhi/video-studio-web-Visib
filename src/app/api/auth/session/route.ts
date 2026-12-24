import {NextResponse} from "next/server";
import {getCurrentUser} from "@/lib/auth";
export const runtime="nodejs";
export async function GET(request:Request){return NextResponse.json({user:await getCurrentUser(request)},{headers:{"cache-control":"no-store"}})}
