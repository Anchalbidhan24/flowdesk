import { NextResponse } from "next/server";

function backendUnavailableResponse() {
  return NextResponse.json(
    {
      error:
        "Express backend is not connected to this deployment. Deploy the server/ directory (e.g. Render or Railway) and set BACKEND_INTERNAL_URL in Vercel Environment Variables.",
      code: "BACKEND_NOT_CONFIGURED",
    },
    { status: 503 }
  );
}

export function GET() {
  return backendUnavailableResponse();
}

export function POST() {
  return backendUnavailableResponse();
}

export function PUT() {
  return backendUnavailableResponse();
}

export function PATCH() {
  return backendUnavailableResponse();
}

export function DELETE() {
  return backendUnavailableResponse();
}
