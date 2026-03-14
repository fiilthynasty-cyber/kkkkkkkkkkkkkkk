import { createClient } from "@/lib/supabase/server";
import type { ScanRecord } from "@/types/lead";

export async function listScans(workspaceId: string): Promise<ScanRecord[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("scans").select("*").eq("workspace_id", workspaceId).order("started_at", { ascending: false }).limit(50);
  return (data ?? []) as ScanRecord[];
}
