import { fetchRssItems } from "@/lib/parsers/rss";
import { persistValidatedLead } from "@/lib/workers/insertLead";
import type { RawIntentSignal, WorkspaceProfile } from "@/types/lead";
import { createAdminClient } from "@/lib/supabase/admin";

const redditSubreddits = [
  "startups",
  "SaaS",
  "Entrepreneur",
  "smallbusiness",
  "marketing",
  "sales",
  "devops",
  "sysadmin",
  "ecommerce",
  "webdev",
  "agency",
  "operations",
];

const redditPhrases = [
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

const githubPhrases = [
  "looking for alternative",
  "recommend a tool",
  "moving away from",
  "replace our system",
  "what are people using for",
  "any solution for",
  "better than",
  "switching from",
  "recommendation for",
  "alternatives to",
];

const complaintPhrases = [
  "too expensive",
  "unreliable",
  "looking for alternative",
  "switching from",
  "tired of",
  "not scalable",
  "poor support",
  "hard to use",
];

export async function runScanner(workspace: WorkspaceProfile, scannerName: string, scanner: (workspace: WorkspaceProfile) => Promise<RawIntentSignal[]>) {
  const supabase = createAdminClient();
  const startedAt = Date.now();

  const { data: scan } = await supabase
    .from("scans")
    .insert({ workspace_id: workspace.id, scanner_name: scannerName, status: "running" })
    .select("id")
    .single();

  try {
    const found = await scanner(workspace);
    let kept = 0;

    for (const signal of found) {
      const result = await persistValidatedLead(supabase, workspace, signal);
      if (result.inserted) kept += 1;
    }

    await supabase
      .from("scans")
      .update({
        status: "success",
        finished_at: new Date().toISOString(),
        records_found: found.length,
        records_kept: kept,
        duration_ms: Date.now() - startedAt,
      })
      .eq("id", scan?.id ?? "");

    return { found: found.length, kept };
  } catch (error) {
    await supabase
      .from("scans")
      .update({
        status: "failed",
        finished_at: new Date().toISOString(),
        duration_ms: Date.now() - startedAt,
        error: error instanceof Error ? error.message : "Unknown scanner error",
      })
      .eq("id", scan?.id ?? "");
    throw error;
  }
}

export async function scanReddit(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const token = await getRedditToken();
  if (!token) return [];

  const signals: RawIntentSignal[] = [];
  const querySet = [...workspace.search_phrases.slice(0, 20), ...redditPhrases].slice(0, 30);

  for (const subreddit of redditSubreddits) {
    for (const phrase of querySet.slice(0, 8)) {
      const url = `https://oauth.reddit.com/r/${subreddit}/search?q=${encodeURIComponent(phrase)}&sort=new&limit=25&restrict_sr=1`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": process.env.REDDIT_USER_AGENT ?? "LeadRadarAI/1.0",
        },
        cache: "no-store",
      });

      if (!response.ok) continue;
      const json = await response.json();
      const posts = json?.data?.children ?? [];

      for (const post of posts) {
        const item = post?.data;
        if (!item?.url || !item?.title) continue;
        const text = `${item.title} ${item.selftext ?? ""}`.toLowerCase();
        const matched = redditPhrases.find((p) => text.includes(p)) ?? phrase;

        signals.push({
          signalType: /(alternative|moving away|replacing)/i.test(text) ? "vendor-switch" : "recommendation",
          summary: item.title,
          reason: `Matched buyer-intent phrase: ${matched}`,
          sourceUrl: `https://www.reddit.com${item.permalink}`,
          sourceTitle: `[r/${subreddit}] ${item.title}`,
          sourcePlatform: "reddit",
          detectedAt: new Date(item.created_utc * 1000).toISOString(),
          evidence: item.selftext?.slice(0, 1200) || item.title,
          rawTextExcerpt: item.selftext?.slice(0, 400) || item.title,
          confidence: 0.78,
          buyerName: item.author ? String(item.author) : null,
        });
      }
    }
  }

  return signals;
}

export async function scanGitHub(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const token = process.env.GITHUB_TOKEN;
  const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
  const queries = [...workspace.search_phrases.slice(0, 20), ...githubPhrases].slice(0, 25);
  const signals: RawIntentSignal[] = [];

  for (const phrase of queries.slice(0, 10)) {
    const url = `https://api.github.com/search/issues?q=${encodeURIComponent(`${phrase} in:title,body is:issue`)}&sort=updated&order=desc&per_page=25`;
    const response = await fetch(url, { headers, cache: "no-store" });
    if (!response.ok) continue;
    const json = await response.json();

    for (const issue of json.items ?? []) {
      const body = String(issue.body ?? "");
      const title = String(issue.title ?? "");
      const corpus = `${title} ${body}`.toLowerCase();
      const matched = githubPhrases.find((p) => corpus.includes(p)) ?? phrase;

      signals.push({
        signalType: /(alternative|moving away|replace|switching)/i.test(corpus) ? "vendor-switch" : "discussion",
        summary: title,
        reason: `GitHub intent phrase matched: ${matched}`,
        sourceUrl: issue.html_url,
        sourceTitle: `${issue.repository_url?.split("/").slice(-2).join("/") ?? "repo"}: ${title}`,
        sourcePlatform: "github",
        detectedAt: issue.updated_at,
        evidence: body.slice(0, 1200) || title,
        rawTextExcerpt: body.slice(0, 400) || title,
        confidence: 0.72,
        buyerCompany: issue.user?.login ?? null,
      });
    }
  }

  return signals;
}

export async function scanJobs(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const roleSignals = [
    "DevOps Engineer",
    "Data Engineer",
    "ML Engineer",
    "Security Engineer",
    "CRM Administrator",
    "Sales Operations",
    "Revenue Operations",
    "IT Manager",
    "Platform Engineer",
    "Compliance Manager",
    "Customer Support Operations",
  ];

  const leverBoards = csv(process.env.LEVER_COMPANIES);
  const greenhouseBoards = csv(process.env.GREENHOUSE_COMPANIES);
  const ashbyBoards = csv(process.env.ASHBY_COMPANIES);
  const signals: RawIntentSignal[] = [];

  for (const company of leverBoards) {
    const url = `https://api.lever.co/v0/postings/${company}?mode=json`;
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) continue;
    const jobs = await response.json();
    for (const job of jobs ?? []) {
      const title = String(job.text ?? "");
      if (!roleSignals.some((role) => title.toLowerCase().includes(role.toLowerCase()))) continue;

      signals.push({
        signalType: "hiring",
        summary: `${company} hiring ${title}`,
        reason: "Relevant hiring role suggests active tooling or service demand",
        sourceUrl: String(job.hostedUrl),
        sourceTitle: title,
        sourcePlatform: "jobs",
        detectedAt: new Date(job.createdAt || Date.now()).toISOString(),
        evidence: title,
        rawTextExcerpt: String(job.descriptionPlain ?? "").slice(0, 400),
        confidence: 0.71,
        buyerCompany: company,
      });
    }
  }

  for (const board of greenhouseBoards) {
    const url = `https://boards-api.greenhouse.io/v1/boards/${board}/jobs`;
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) continue;
    const json = await response.json();
    for (const job of json.jobs ?? []) {
      const title = String(job.title ?? "");
      if (!roleSignals.some((role) => title.toLowerCase().includes(role.toLowerCase()))) continue;

      signals.push({
        signalType: "hiring",
        summary: `${board} hiring ${title}`,
        reason: "Hiring pattern indicates budget and implementation demand",
        sourceUrl: String(job.absolute_url),
        sourceTitle: title,
        sourcePlatform: "jobs",
        detectedAt: job.updated_at || new Date().toISOString(),
        evidence: title,
        rawTextExcerpt: title,
        confidence: 0.7,
        buyerCompany: board,
      });
    }
  }

  for (const board of ashbyBoards) {
    const url = `https://jobs.ashbyhq.com/${board}`;
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) continue;
    const html = await response.text();
    for (const role of roleSignals) {
      if (!html.toLowerCase().includes(role.toLowerCase())) continue;
      signals.push({
        signalType: "hiring",
        summary: `${board} hiring ${role}`,
        reason: "Role demand implies purchase intent in adjacent tooling/services",
        sourceUrl: url,
        sourceTitle: `${board} careers`,
        sourcePlatform: "jobs",
        detectedAt: new Date().toISOString(),
        evidence: `${role} found on public Ashby board`,
        rawTextExcerpt: role,
        confidence: 0.66,
        buyerCompany: board,
      });
    }
  }

  return signals.filter((s) => matchesWorkspace(workspace, s));
}

export async function scanFunding(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const feeds = [
    "https://techcrunch.com/category/funding/feed/",
    "https://venturebeat.com/category/enterprise-analytics/feed/",
    "https://www.ycombinator.com/blog/feed",
  ];

  const signals: RawIntentSignal[] = [];

  for (const feed of feeds) {
    const items = await fetchRssItems(feed);
    for (const item of items) {
      const corpus = `${item.title} ${item.description}`.toLowerCase();
      if (!/(raised|seed round|series a|series b|funding announcement|strategic investment)/i.test(corpus)) continue;

      signals.push({
        signalType: "funding",
        summary: item.title,
        reason: "Funding signal may increase buying probability due to new budget",
        sourceUrl: item.link,
        sourceTitle: item.title,
        sourcePlatform: "funding",
        detectedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        evidence: item.description.slice(0, 1200),
        rawTextExcerpt: item.description.slice(0, 400),
        confidence: 0.74,
      });
    }
  }

  return signals.filter((s) => matchesWorkspace(workspace, s));
}

export async function scanComplaints(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const token = await getRedditToken();
  if (!token) return [];

  const signals: RawIntentSignal[] = [];
  for (const phrase of complaintPhrases) {
    const url = `https://oauth.reddit.com/search?q=${encodeURIComponent(phrase)}&sort=new&limit=50`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": process.env.REDDIT_USER_AGENT ?? "LeadRadarAI/1.0",
      },
      cache: "no-store",
    });

    if (!response.ok) continue;
    const json = await response.json();

    for (const post of json?.data?.children ?? []) {
      const item = post?.data;
      if (!item?.permalink) continue;
      const text = `${item.title} ${item.selftext ?? ""}`;

      signals.push({
        signalType: "complaint",
        summary: item.title,
        reason: `Detected dissatisfaction language: ${phrase}`,
        sourceUrl: `https://www.reddit.com${item.permalink}`,
        sourceTitle: item.title,
        sourcePlatform: "complaints",
        detectedAt: new Date(item.created_utc * 1000).toISOString(),
        evidence: text.slice(0, 1200),
        rawTextExcerpt: text.slice(0, 400),
        confidence: 0.76,
      });
    }
  }

  return signals.filter((s) => matchesWorkspace(workspace, s));
}

export async function scanProcurement(workspace: WorkspaceProfile): Promise<RawIntentSignal[]> {
  const sources = [
    "https://sam.gov/api/prod/opportunities/v2/search?limit=50&postedFrom=01/01/2024&sort=-modifiedDate",
    "https://www.find-tender.service.gov.uk/Notice/004050-2024?format=rss",
  ];

  const signals: RawIntentSignal[] = [];

  for (const source of sources) {
    const response = await fetch(source, { cache: "no-store" });
    if (!response.ok) continue;

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await response.json();
      for (const notice of json?.opportunitiesData ?? []) {
        const title = String(notice.title ?? "");
        if (!/(request for proposal|request for information|vendor|procurement|software|services bid)/i.test(title)) continue;

        signals.push({
          signalType: "procurement",
          summary: title,
          reason: "Public procurement notice indicates active buying process",
          sourceUrl: `https://sam.gov/opp/${notice.noticeId}/view`,
          sourceTitle: title,
          sourcePlatform: "procurement",
          detectedAt: notice.modifiedDate ? new Date(notice.modifiedDate).toISOString() : new Date().toISOString(),
          evidence: String(notice.description ?? title).slice(0, 1200),
          rawTextExcerpt: String(notice.description ?? title).slice(0, 400),
          confidence: 0.84,
          buyerCompany: String(notice.organizationType ?? ""),
        });
      }
    } else {
      const xml = await response.text();
      const items = xml.split("<item>").slice(1, 30);
      for (const item of items) {
        const title = extract(item, "title");
        const link = extract(item, "link");
        if (!title || !link) continue;
        if (!/(request for proposal|request for information|vendor|procurement|software|services bid)/i.test(title)) continue;

        signals.push({
          signalType: "procurement",
          summary: title,
          reason: "Public tender notice with relevant procurement language",
          sourceUrl: link,
          sourceTitle: title,
          sourcePlatform: "procurement",
          detectedAt: new Date().toISOString(),
          evidence: title,
          rawTextExcerpt: title,
          confidence: 0.82,
        });
      }
    }
  }

  return signals.filter((s) => matchesWorkspace(workspace, s));
}

function matchesWorkspace(workspace: WorkspaceProfile, signal: RawIntentSignal): boolean {
  const text = `${signal.summary} ${signal.reason} ${signal.evidence}`.toLowerCase();
  return workspace.search_phrases.some((p) => text.includes(p.toLowerCase()))
    || workspace.keywords.some((k) => text.includes(k.toLowerCase()))
    || workspace.industry?.toLowerCase().split(/\s+/).some((token) => token.length > 3 && text.includes(token))
    || false;
}

function csv(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function getRedditToken(): Promise<string | null> {
  const clientId = process.env.REDDIT_CLIENT_ID;
  const clientSecret = process.env.REDDIT_CLIENT_SECRET;
  const userAgent = process.env.REDDIT_USER_AGENT;

  if (!clientId || !clientSecret || !userAgent) return null;

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": userAgent,
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    cache: "no-store",
  });

  if (!response.ok) return null;
  const json = await response.json();
  return json.access_token as string;
}

function extract(xml: string, tag: string): string {
  const start = xml.indexOf(`<${tag}>`);
  const end = xml.indexOf(`</${tag}>`);
  if (start === -1 || end === -1) return "";
  return xml.slice(start + tag.length + 2, end).replace(/<!\[CDATA\[|\]\]>/g, "").trim();
}
