import Link from "next/link";
import type { LeadRecord, SignalRecord } from "@/types/lead";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function LeadDetailPanel({
  lead,
  signals,
  outreach,
}: {
  lead: LeadRecord;
  signals: SignalRecord[];
  outreach: { subject: string | null; message: string }[];
}) {
  const latestSignal = signals[0] ?? null;

  return (
    <Card>
      <CardContent className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">{lead.signal_summary ?? lead.source_title}</h1>
          <p className="mt-2 text-sm text-[#775f37]">{lead.reason}</p>
        </div>

        <div className="grid gap-3 rounded-xl border border-border p-4 text-sm">
          <p><span className="font-semibold">Source Platform:</span> {lead.source_platform}</p>
          <p><span className="font-semibold">Source Title:</span> {lead.source_title ?? "Unavailable"}</p>
          <p><span className="font-semibold">Source URL:</span> <Link href={lead.source_url} target="_blank" className="text-accent underline">Open</Link></p>
          <p><span className="font-semibold">Detected:</span> {new Date(lead.detected_at).toLocaleString()}</p>
          <p><span className="font-semibold">Buyer Context:</span> {lead.buyer_name ?? "Unknown"} / {lead.buyer_company ?? "Unknown"} / {lead.buyer_role ?? "Unknown"}</p>
        </div>

        <div className="grid gap-3 rounded-xl border border-border p-4 text-sm">
          <p className="font-semibold">Full Evidence</p>
          <p>{latestSignal?.evidence ?? "No evidence captured."}</p>
          <p className="font-semibold">Raw Text Excerpt</p>
          <p>{latestSignal?.raw_text_excerpt ?? "No excerpt available."}</p>
          <p className="font-semibold">Score Breakdown</p>
          <p>Current score: {lead.lead_score}. Priority reflects signal type, relevance fit, confidence, and freshness.</p>
        </div>

        <div className="grid gap-3 rounded-xl border border-border p-4 text-sm">
          <p className="font-semibold">AI-Generated Outreach</p>
          {outreach.length === 0 && <p>No outreach generated yet.</p>}
          {outreach.map((message, idx) => (
            <div key={`${message.subject}-${idx}`} className="rounded-lg bg-muted p-3">
              <p className="font-medium">{message.subject ?? "(No subject)"}</p>
              <pre className="mt-2 whitespace-pre-wrap font-sans">{message.message}</pre>
            </div>
          ))}
        </div>

        <Link href={`/api/leads/${lead.id}/outreach`}>
          <Button>Generate New Message</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
