import { createAdminClient } from "@/lib/supabase/admin";
import { runScanner, scanProcurement } from "@/lib/workers/scanners";
import type { WorkspaceProfile } from "@/types/lead";

export async function runProcurementScanner(workspaceId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase.from("workspaces").select("*").eq("id", workspaceId).single();
  if (!data) throw new Error("Workspace not found");
  return runScanner(data as WorkspaceProfile, "procurement", scanProcurement);
}

if (process.argv[2]) {
  runProcurementScanner(process.argv[2]).then(console.log).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
