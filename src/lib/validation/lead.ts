import { z } from "zod";
import type { RawIntentSignal, WorkspaceProfile } from "@/types/lead";

const leadSignalSchema = z.object({
  sourceUrl: z.string().url(),
  sourceTitle: z.string().min(1).optional(),
  evidence: z.string().min(1).optional(),
  detectedAt: z.string().datetime(),
  confidence: z.number().min(0).max(1),
});

export function validateSignal(signal: RawIntentSignal, workspace: WorkspaceProfile): { ok: boolean; reason?: string } {
  const parsed = leadSignalSchema.safeParse({
    sourceUrl: signal.sourceUrl,
    sourceTitle: signal.sourceTitle,
    evidence: signal.evidence,
    detectedAt: signal.detectedAt,
    confidence: signal.confidence,
  });

  if (!parsed.success) {
    return { ok: false, reason: "Schema validation failed" };
  }

  if (!signal.sourceTitle && !signal.evidence) {
    return { ok: false, reason: "Missing source title and evidence" };
  }

  if (signal.confidence < 0.6) {
    return { ok: false, reason: "Confidence below threshold" };
  }

  const corpus = `${signal.summary} ${signal.reason} ${signal.evidence}`.toLowerCase();
  const relevance = workspace.search_phrases.some((phrase) => corpus.includes(phrase.toLowerCase()))
    || workspace.keywords.some((keyword) => corpus.includes(keyword.toLowerCase()));

  if (!relevance) {
    return { ok: false, reason: "Low relevance to workspace" };
  }

  return { ok: true };
}
