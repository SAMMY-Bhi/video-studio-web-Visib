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
    const response = await fetch(new URL("/outputs/" + id + "/output.mp4", endpoint), {
      headers: { authorization: "Bearer " + token },
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({ error: "Rendered file is not available" }));
      return NextResponse.json(payload, { status: response.status });
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        "content-type": "video/mp4",
        "content-disposition": 'attachment; filename="scriptcut-export-' + id + '.mp4"',
        "cache-control": "private, no-store",
        ...(response.headers.get("content-length")
          ? { "content-length": response.headers.get("content-length") as string }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "Could not download the rendered video" }, { status: 502 });
  }
}
