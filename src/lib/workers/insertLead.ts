import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateLeadScore } from "@/lib/scoring/calculate";
import { validateSignal } from "@/lib/validation/lead";
import { isDuplicateLead } from "@/lib/workers/dedupeLead";
import type { RawIntentSignal, WorkspaceProfile } from "@/types/lead";

export async function persistValidatedLead(
  supabase: SupabaseClient,
  workspace: WorkspaceProfile,
  signal: RawIntentSignal,
): Promise<{ inserted: boolean; reason?: string; leadId?: string }> {
  const validation = validateSignal(signal, workspace);
  if (!validation.ok) return { inserted: false, reason: validation.reason };

  const duplicate = await isDuplicateLead(supabase, workspace.id, signal);
  if (duplicate) return { inserted: false, reason: "Duplicate" };

  const leadScore = calculateLeadScore(signal, workspace);
  if (leadScore < 75) return { inserted: false, reason: "Below relevance threshold" };

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .insert({
      workspace_id: workspace.id,
      buyer_name: signal.buyerName ?? null,
      buyer_company: signal.buyerCompany ?? null,
      buyer_role: signal.buyerRole ?? null,
      company_domain: signal.companyDomain ?? null,
      lead_score: leadScore,
      signal_type: signal.signalType,
      signal_summary: signal.summary,
      reason: signal.reason,
      source_url: signal.sourceUrl,
      source_title: signal.sourceTitle,
      source_platform: signal.sourcePlatform,
      detected_at: signal.detectedAt,
    })
    .select("id")
    .single();

  if (leadError || !lead) {
    return { inserted: false, reason: leadError?.message ?? "Insert lead failed" };
  }

  const { error: signalError } = await supabase.from("signals").insert({
    lead_id: lead.id,
    type: signal.signalType,
    evidence: signal.evidence,
    confidence: signal.confidence,
    raw_text_excerpt: signal.rawTextExcerpt,
    source_url: signal.sourceUrl,
  });

  if (signalError) {
    return { inserted: false, reason: signalError.message };
  }

  return { inserted: true, leadId: lead.id };
}
