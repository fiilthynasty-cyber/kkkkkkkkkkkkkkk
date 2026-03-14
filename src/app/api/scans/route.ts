import { NextResponse } from "next/server";
import { listScans } from "@/lib/db/scans";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId");
  if (!workspaceId) return NextResponse.json({ error: "workspaceId is required" }, { status: 400 });

  const scans = await listScans(workspaceId);
  return NextResponse.json({ scans });
}

export async function POST(request: Request) {
  const { workspaceId } = (await request.json()) as { workspaceId?: string };
  if (!workspaceId) return NextResponse.json({ error: "workspaceId is required" }, { status: 400 });

  const endpoint = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/workspaces/${workspaceId}/start-scan`;
  const response = await fetch(endpoint, { method: "POST" });

  if (!response.ok) {
    const error = await response.text();
    return NextResponse.json({ error }, { status: response.status });
  }

  return NextResponse.json(await response.json());
}
