export type SignalPlatform = "reddit" | "github" | "jobs" | "funding" | "complaints" | "procurement";

export type LeadTemperature = "hot" | "warm" | "cold";

export interface WorkspaceProfile {
  id: string;
  user_id: string;
  website: string;
  company_name: string | null;
  product_summary: string | null;
  target_buyer: string | null;
  industry: string | null;
  keywords: string[];
  pain_points: string[];
  competitors: string[];
  buyer_roles: string[];
  search_phrases: string[];
  created_at: string;
  updated_at: string;
}

export interface LeadRecord {
  id: string;
  workspace_id: string;
  buyer_name: string | null;
  buyer_company: string | null;
  buyer_role: string | null;
  company_domain: string | null;
  lead_score: number;
  signal_type: string;
  signal_summary: string | null;
  reason: string | null;
  source_url: string;
  source_title: string | null;
  source_platform: SignalPlatform;
  detected_at: string;
  status: "new" | "contacted" | "ignored";
  created_at: string;
}

export interface SignalRecord {
  id: string;
  lead_id: string;
  type: string;
  evidence: string | null;
  confidence: number;
  raw_text_excerpt: string | null;
  source_url: string | null;
  created_at: string;
}

export interface ScanRecord {
  id: string;
  workspace_id: string;
  scanner_name: string;
  started_at: string;
  finished_at: string | null;
  records_found: number;
  records_kept: number;
  duration_ms: number | null;
  status: "running" | "success" | "failed";
  error: string | null;
}

export interface RawIntentSignal {
  signalType: string;
  summary: string;
  reason: string;
  sourceUrl: string;
  sourceTitle: string;
  sourcePlatform: SignalPlatform;
  detectedAt: string;
  evidence: string;
  rawTextExcerpt: string;
  confidence: number;
  buyerName?: string | null;
  buyerCompany?: string | null;
  buyerRole?: string | null;
  companyDomain?: string | null;
}
