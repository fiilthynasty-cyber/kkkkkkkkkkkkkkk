import { differenceInHours } from "date-fns";
import type { RawIntentSignal, WorkspaceProfile } from "@/types/lead";

const baseWeights: Record<string, number> = {
  procurement: 99,
  "vendor-switch": 97,
  recommendation: 94,
  complaint: 92,
  funding: 90,
  hiring: 85,
  discussion: 70,
};

export function calculateLeadScore(signal: RawIntentSignal, workspace: WorkspaceProfile): number {
  const base = baseWeights[signal.signalType] ?? 70;
  const text = `${signal.summary} ${signal.reason} ${signal.evidence}`.toLowerCase();

  const keywordMatches = workspace.keywords.filter((k) => text.includes(k.toLowerCase())).length;
  const competitorMentions = workspace.competitors.filter((c) => text.includes(c.toLowerCase())).length;
  const roleMatches = workspace.buyer_roles.filter((r) => text.includes(r.toLowerCase())).length;

  const freshnessHours = Math.max(0, differenceInHours(new Date(), new Date(signal.detectedAt)));
  const freshnessBoost = freshnessHours <= 24 ? 8 : freshnessHours <= 72 ? 3 : -5;
  const urgencyBoost = /(urgent|asap|need now|immediately|blocked|replacing|switching)/i.test(text) ? 6 : 0;
  const replacementBoost = /(alternative|moving away|switching from|replace)/i.test(text) ? 7 : 0;

  const fitBoost = Math.min(12, keywordMatches * 3 + roleMatches * 2 + competitorMentions * 2);
  const confidenceBoost = Math.round((signal.confidence - 0.5) * 20);

  const score = base + freshnessBoost + urgencyBoost + replacementBoost + fitBoost + confidenceBoost;
  return Math.max(0, Math.min(100, score));
}

export function temperatureFromScore(score: number, detectedAt: string): "hot" | "warm" | "cold" {
  const hoursOld = Math.max(0, differenceInHours(new Date(), new Date(detectedAt)));
  if (score >= 90 && hoursOld <= 24) return "hot";
  if (score >= 75) return "warm";
  return "cold";
}
