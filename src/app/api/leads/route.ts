import { NextResponse } from "next/server";
import { listLeads } from "@/lib/db/leads";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId");
  const filter = searchParams.get("filter") ?? undefined;

  if (!workspaceId) {
    return NextResponse.json({ error: "workspaceId is required" }, { status: 400 });
  }

  const leads = await listLeads(workspaceId, filter);
  return NextResponse.json({ leads });
}
