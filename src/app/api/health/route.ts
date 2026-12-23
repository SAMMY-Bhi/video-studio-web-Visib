import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { ok: true, service: "scriptcut-studio-web", timestamp: new Date().toISOString() },
    { status: 200, headers: { "cache-control": "no-store" } },
  );
}
