import { createAdminClient } from "@/lib/supabase/admin";
import { runScanner, scanComplaints } from "@/lib/workers/scanners";
import type { WorkspaceProfile } from "@/types/lead";

export async function runComplaintScanner(workspaceId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase.from("workspaces").select("*").eq("id", workspaceId).single();
  if (!data) throw new Error("Workspace not found");
  return runScanner(data as WorkspaceProfile, "complaints", scanComplaints);
}

if (process.argv[2]) {
  runComplaintScanner(process.argv[2]).then(console.log).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
