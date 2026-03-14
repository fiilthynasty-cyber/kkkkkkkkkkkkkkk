import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { WorkspaceProfile } from "@/types/lead";
import {
  runScanner,
  scanComplaints,
  scanFunding,
  scanGitHub,
  scanJobs,
  scanProcurement,
  scanReddit,
} from "@/lib/workers/scanners";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: workspace } = await supabase.from("workspaces").select("*").eq("id", id).eq("user_id", auth.user.id).single();
  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const profile = workspace as WorkspaceProfile;

  const [reddit, github, jobs, funding, complaints, procurement] = await Promise.all([
    runScanner(profile, "reddit", scanReddit),
    runScanner(profile, "github", scanGitHub),
    runScanner(profile, "jobs", scanJobs),
    runScanner(profile, "funding", scanFunding),
    runScanner(profile, "complaints", scanComplaints),
    runScanner(profile, "procurement", scanProcurement),
  ]);

  return NextResponse.json({ reddit, github, jobs, funding, complaints, procurement });
}
