import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyzeWebsite } from "@/lib/server/websiteAnalyzer";
import { generateBuyerIntentQueries } from "@/lib/workers/generateQueries";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (error || !workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const analysis = await analyzeWebsite(workspace.website);
  const searchPhrases = Array.from(new Set([
    ...analysis.high_intent_search_phrases,
    ...generateBuyerIntentQueries({
      keywords: analysis.keywords,
      competitors: analysis.competitors,
      industry: analysis.industry,
      target_buyer: analysis.target_buyer,
    }),
  ])).slice(0, 80);

  return NextResponse.json({
    analysis: {
      company_name: analysis.company_name,
      product_summary: analysis.product_summary,
      target_buyer: analysis.target_buyer,
      industry: analysis.industry,
      keywords: analysis.keywords,
      pain_points: analysis.pain_points,
      competitors: analysis.competitors,
      buyer_roles: analysis.buyer_roles,
      search_phrases: searchPhrases,
    },
  });
}
