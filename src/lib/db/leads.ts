import { createClient } from "@/lib/supabase/server";
import type { LeadRecord, SignalRecord } from "@/types/lead";

export async function listLeads(workspaceId: string, filter?: string): Promise<LeadRecord[]> {
  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("detected_at", { ascending: false });

  if (filter === "Hot") {
    query = query.gte("lead_score", 90).gte("detected_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  }

  if (filter === "Warm") {
    query = query.gte("lead_score", 75).lt("lead_score", 90);
  }

  if (filter === "Last 24h") {
    query = query.gte("detected_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
  }

  const platformFilters: Record<string, string> = {
    Reddit: "reddit",
    GitHub: "github",
    Jobs: "jobs",
    Funding: "funding",
    Complaints: "complaints",
    Procurement: "procurement",
  };

  if (filter && platformFilters[filter]) {
    query = query.eq("source_platform", platformFilters[filter]);
  }

  const { data } = await query;
  return (data ?? []) as LeadRecord[];
}

export async function getLeadDetail(id: string): Promise<{ lead: LeadRecord | null; signals: SignalRecord[] }> {
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!lead) return { lead: null, signals: [] };

  const { data: signals } = await supabase.from("signals").select("*").eq("lead_id", id).order("created_at", { ascending: false });
  return { lead: lead as LeadRecord, signals: (signals ?? []) as SignalRecord[] };
}
