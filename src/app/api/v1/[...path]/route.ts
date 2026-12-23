import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function proxyToBackend(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const backendUrl = process.env.BACKEND_INTERNAL_URL?.trim();
  if (!backendUrl) {
    return NextResponse.json(
      {
        error:
          "Express backend is not connected to this deployment. Deploy server/ (e.g. Render) and set BACKEND_INTERNAL_URL in Vercel Environment Variables (Production), then redeploy.",
        code: "BACKEND_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const { path } = await context.params;
  const normalizedBase = backendUrl.replace(/\/+$/, "");
  const targetUrl = `${normalizedBase}/api/v1/${path.join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const name of ["content-type", "cookie", "authorization", "user-agent", "accept"]) {
    const val = request.headers.get(name);
    if (val) headers.set(name, val);
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? body : undefined,
      redirect: "manual",
      cache: "no-store",
    });

    const outHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) outHeaders.set("content-type", contentType);
    const corp = upstream.headers.get("cross-origin-resource-policy");
    if (corp) outHeaders.set("cross-origin-resource-policy", corp);

    const setCookies = upstream.headers.getSetCookie?.() ?? [];
    for (const sc of setCookies) {
      outHeaders.append("set-cookie", sc);
    }

    const buf = await upstream.arrayBuffer();
    return new NextResponse(buf, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Could not reach Express backend (${err.message}).`
            : "Could not reach Express backend.",
        code: "BACKEND_UNREACHABLE",
      },
      { status: 502 }
    );
  }
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PUT = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;
