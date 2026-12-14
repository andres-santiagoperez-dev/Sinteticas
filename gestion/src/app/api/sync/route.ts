import { NextRequest, NextResponse } from "next/server";
import { applySyncAction, readSharedStore, SyncAction } from "@/lib/shared-file-store";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  const store = await readSharedStore();
  return NextResponse.json({ ok: true, store }, { headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { action?: SyncAction };
    if (!body?.action || typeof body.action.type !== "string") {
      return NextResponse.json(
        { ok: false, error: "Acción inválida" },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    const store = await applySyncAction(body.action);
    return NextResponse.json({ ok: true, store }, { headers: CORS_HEADERS });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Error interno" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
