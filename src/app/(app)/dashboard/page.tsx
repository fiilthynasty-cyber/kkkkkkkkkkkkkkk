import { EmptyState } from "@/components/common/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { LeadCard } from "@/components/dashboard/lead-card";
import { ScanStatusPanel } from "@/components/dashboard/scan-status-panel";
import { StatCards } from "@/components/dashboard/stat-cards";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ workspaceId?: string; filter?: string }>;
}) {
  const params = await searchParams;
  const workspaceId = params.workspaceId;
  const filter = params.filter;
  const supabase = await createClient();
  const currentTs = new Date().getTime();
  const last24hIso = new Date(currentTs - 24 * 3600 * 1000).toISOString();

  if (!workspaceId) {
    return <EmptyState title="No workspace selected" body="Create or select a workspace in onboarding to start scanning buyer-intent sources." />;
  }

  let query = supabase.from("leads").select("*").eq("workspace_id", workspaceId).order("detected_at", { ascending: false });
  if (filter === "Hot") query = query.gte("lead_score", 90).gte("detected_at", last24hIso);
  if (filter === "Warm") query = query.gte("lead_score", 75).lt("lead_score", 90);
  if (filter === "Last 24h") query = query.gte("detected_at", last24hIso);

  const map: Record<string, string> = {
    Reddit: "reddit",
    GitHub: "github",
    Jobs: "jobs",
    Funding: "funding",
    Complaints: "complaints",
    Procurement: "procurement",
  };
  if (filter && map[filter]) query = query.eq("source_platform", map[filter]);

  const [{ data: leads }, { data: scans }] = await Promise.all([
    query,
    supabase.from("scans").select("*").eq("workspace_id", workspaceId).order("started_at", { ascending: false }).limit(20),
  ]);

  const leadsToday = (leads ?? []).filter((lead) => lead.detected_at >= last24hIso).length;
  const hotLeads = (leads ?? []).filter((lead) => lead.lead_score >= 90 && lead.detected_at >= last24hIso).length;
  const scansRunning = (scans ?? []).filter((scan) => scan.status === "running").length;
  const sourcesScanned = new Set((scans ?? []).map((scan) => scan.scanner_name)).size;

  return (
    <div className="space-y-4">
      <StatCards stats={{ leadsToday, hotLeads, scansRunning, sourcesScanned }} />
      <FilterBar />

      {(!leads || leads.length === 0) ? (
        <EmptyState
          title="No verified leads found yet"
          body="We have not found real verified buyer-intent leads yet. Keep scans running or expand your search phrases and source coverage."
        />
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => <LeadCard key={lead.id} lead={lead} />)}
        </div>
      )}

      <ScanStatusPanel scans={scans ?? []} />
    </div>
  );
}
