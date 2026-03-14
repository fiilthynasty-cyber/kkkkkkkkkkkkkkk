import { createAdminClient } from "@/lib/supabase/admin";
import { runScanner, scanFunding } from "@/lib/workers/scanners";
import type { WorkspaceProfile } from "@/types/lead";

export async function runFundingScanner(workspaceId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase.from("workspaces").select("*").eq("id", workspaceId).single();
  if (!data) throw new Error("Workspace not found");
  return runScanner(data as WorkspaceProfile, "funding", scanFunding);
}

if (process.argv[2]) {
  runFundingScanner(process.argv[2]).then(console.log).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
