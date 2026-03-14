import type { WorkspaceProfile } from "@/types/lead";

export function generateBuyerIntentQueries(profile: Pick<WorkspaceProfile, "keywords" | "competitors" | "industry" | "target_buyer">): string[] {
  const basePatterns = [
    "looking for software",
    "any recommendations for",
    "what tool should I use",
    "best software for",
    "alternative to",
    "moving away from",
    "what do you use for",
    "need a solution for",
    "tired of using",
    "replacing our current",
    "recommend a service",
    "who do you use for",
  ];

  const keywordQueries = profile.keywords.flatMap((keyword) => [
    `${keyword} alternative`,
    ...(profile.target_buyer ? [`best ${keyword} for ${profile.target_buyer}`] : []),
    `${keyword} recommendation`,
  ]);

  const competitorQueries = profile.competitors.map((competitor) => `switching from ${competitor}`);
  const industryContext = profile.industry ? [`${profile.industry} software recommendation`] : [];

  return Array.from(new Set([...basePatterns, ...keywordQueries, ...competitorQueries, ...industryContext])).slice(0, 60);
}
