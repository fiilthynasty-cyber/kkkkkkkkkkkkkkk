import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runScanner, scanProcurement } from "@/lib/workers/scanners";
import type { WorkspaceProfile } from "@/types/lead";

export async function GET(request: Request) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = createAdminClient();
  const { data: workspaces } = await supabase.from("workspaces").select("*");
  const results = [];
  for (const workspace of (workspaces ?? []) as WorkspaceProfile[]) {
    results.push(await runScanner(workspace, "procurement", scanProcurement));
  }
  return NextResponse.json({ scanner: "procurement", ran: results.length, results });
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get("x-cron-secret") === secret;
}
