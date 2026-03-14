import { z } from "zod";
import { generateBuyerIntentQueries } from "@/lib/workers/generateQueries";

const analyzerSchema = z.object({
  company_name: z.string(),
  product_summary: z.string(),
  industry: z.string(),
  target_buyer: z.string(),
  product_category: z.string(),
  use_cases: z.array(z.string()),
  pain_points: z.array(z.string()),
  keywords: z.array(z.string()),
  competitors: z.array(z.string()),
  buyer_roles: z.array(z.string()),
  communities: z.array(z.string()),
  high_intent_search_phrases: z.array(z.string()),
  scoring_hints: z.array(z.string()),
});

export type WebsiteAnalysis = z.infer<typeof analyzerSchema>;

export async function analyzeWebsite(website: string): Promise<WebsiteAnalysis> {
  const normalized = website.startsWith("http") ? website : `https://${website}`;
  const html = await fetch(normalized, { redirect: "follow" }).then((r) => r.text());

  const title = extractTag(html, "title") || new URL(normalized).hostname;
  const description = extractMetaDescription(html) || "";
  const extractedKeywords = keywordCandidates(`${title} ${description}`);

  const fallback: WebsiteAnalysis = {
    company_name: title,
    product_summary: description,
    industry: "",
    target_buyer: "",
    product_category: "",
    use_cases: [],
    pain_points: [],
    keywords: extractedKeywords,
    competitors: [],
    buyer_roles: [],
    communities: [],
    high_intent_search_phrases: [],
    scoring_hints: [],
  };

  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) {
    fallback.high_intent_search_phrases = generateBuyerIntentQueries({
      keywords: fallback.keywords,
      competitors: fallback.competitors,
      industry: fallback.industry,
      target_buyer: fallback.target_buyer,
    });
    return fallback;
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const prompt = `Analyze this company website context and extract structured GTM profile fields. Website: ${normalized}\nTitle: ${title}\nDescription: ${description}\nReturn strict JSON with keys: company_name, product_summary, industry, target_buyer, product_category, use_cases, pain_points, keywords, competitors, buyer_roles, communities, high_intent_search_phrases, scoring_hints.`;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openAiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: prompt,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) return fallback;

  const json = await response.json();
  const content = json.output_text as string;
  const parsed = analyzerSchema.safeParse(JSON.parse(content));
  if (!parsed.success) return fallback;

  if (parsed.data.high_intent_search_phrases.length === 0) {
    parsed.data.high_intent_search_phrases = generateBuyerIntentQueries({
      keywords: parsed.data.keywords,
      competitors: parsed.data.competitors,
      industry: parsed.data.industry,
      target_buyer: parsed.data.target_buyer,
    });
  }

  return parsed.data;
}

function extractTag(html: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, "i");
  return regex.exec(html)?.[1]?.trim() ?? "";
}

function extractMetaDescription(html: string): string {
  const regex = /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i;
  return regex.exec(html)?.[1]?.trim() ?? "";
}

function keywordCandidates(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 4);

  return Array.from(new Set(words)).slice(0, 12);
}
