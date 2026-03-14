"use client";

import { useState } from "react";
import Link from "next/link";
import type { LeadRecord } from "@/types/lead";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function LeadCard({ lead }: { lead: LeadRecord }) {
  const [loading, setLoading] = useState(false);

  async function generateMessage() {
    setLoading(true);
    try {
      await fetch(`/api/leads/${lead.id}/outreach`, { method: "POST" });
      window.location.href = `/leads/${lead.id}`;
    } finally {
      setLoading(false);
    }
  }

  const temperature = lead.lead_score >= 90 && Date.now() - new Date(lead.detected_at).getTime() <= 24 * 3600 * 1000
    ? "Hot"
    : lead.lead_score >= 75
      ? "Warm"
      : "Cold";

  return (
    <Card className="transition hover:-translate-y-0.5 hover:shadow-lg">
      <CardContent>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">{lead.signal_summary ?? lead.source_title ?? "Untitled signal"}</p>
            <p className="mt-1 text-sm text-[#7c6540]">{lead.reason}</p>
            <p className="mt-1 text-xs text-[#8d7751]">
              {lead.buyer_name ?? "Unknown buyer"} · {lead.buyer_company ?? "Unknown company"} · {lead.buyer_role ?? "Role unknown"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{temperature}</Badge>
            <Badge>Score {lead.lead_score}</Badge>
            <Badge className="capitalize">{lead.signal_type}</Badge>
          </div>
        </div>
        <div className="mt-4 grid gap-2 text-sm text-[#735f3b]">
          <p><span className="font-medium">Platform:</span> {lead.source_platform}</p>
          <p><span className="font-medium">Source:</span> {lead.source_title ?? "Source title unavailable"}</p>
          <p><span className="font-medium">Detected:</span> {new Date(lead.detected_at).toLocaleString()}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={lead.source_url} target="_blank" rel="noreferrer">
            <Button variant="outline">Open Source</Button>
          </Link>
          <Button onClick={generateMessage} disabled={loading}>{loading ? "Generating..." : "Generate Message"}</Button>
          <Link href={`/leads/${lead.id}`}>
            <Button variant="ghost">View Detail</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
