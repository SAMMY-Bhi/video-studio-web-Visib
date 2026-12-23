import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid render job id" }, { status: 400 });
  }

  const endpoint = process.env.RENDER_WORKER_URL;
  const token = process.env.RENDER_WORKER_TOKEN;
  if (!endpoint || !token) {
    return NextResponse.json({ error: "Render worker is not configured" }, { status: 503 });
  }

  try {
    const response = await fetch(new URL("/jobs/" + id, endpoint), {
      headers: { authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json().catch(() => ({ error: "Invalid response from render worker" }));
    return NextResponse.json(payload, {
      status: response.status,
      headers: { "cache-control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Render worker could not be reached" }, { status: 502 });
  }
}
