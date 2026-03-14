import type { SupabaseClient } from "@supabase/supabase-js";
import type { RawIntentSignal } from "@/types/lead";

export async function isDuplicateLead(
  supabase: SupabaseClient,
  workspaceId: string,
  signal: RawIntentSignal,
): Promise<boolean> {
  const { data: byUrl } = await supabase
    .from("leads")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("source_url", signal.sourceUrl)
    .limit(1);

  if (byUrl && byUrl.length > 0) return true;

  if (signal.buyerCompany) {
    const dateBucket = new Date(signal.detectedAt);
    dateBucket.setMinutes(0, 0, 0);
    const minTime = new Date(dateBucket.getTime() - 60 * 60 * 1000).toISOString();
    const maxTime = new Date(dateBucket.getTime() + 60 * 60 * 1000).toISOString();

    const { data: byCompanyType } = await supabase
      .from("leads")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("buyer_company", signal.buyerCompany)
      .eq("signal_type", signal.signalType)
      .gte("detected_at", minTime)
      .lte("detected_at", maxTime)
      .limit(1);

    if (byCompanyType && byCompanyType.length > 0) return true;
  }

  const normalizedThread = normalizeThreadUrl(signal.sourceUrl);
  const { data: existing } = await supabase
    .from("leads")
    .select("id, source_url")
    .eq("workspace_id", workspaceId)
    .in("source_platform", ["reddit", "github"])
    .limit(1000);

  return (existing ?? []).some((lead) => normalizeThreadUrl(lead.source_url) === normalizedThread);
}

function normalizeThreadUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return url;
  }
}
