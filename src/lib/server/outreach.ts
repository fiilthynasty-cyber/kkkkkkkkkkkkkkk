import type { LeadRecord, SignalRecord } from "@/types/lead";

export async function generateOutreachMessage(lead: LeadRecord, signal: SignalRecord | null): Promise<{ subject: string; message: string }> {
  const openAiKey = process.env.OPENAI_API_KEY;
  const context = {
    signal_type: lead.signal_type,
    source_platform: lead.source_platform,
    source_title: lead.source_title,
    source_url: lead.source_url,
    summary: lead.signal_summary,
    reason: lead.reason,
    evidence: signal?.evidence,
    excerpt: signal?.raw_text_excerpt,
    buyer_company: lead.buyer_company,
    buyer_role: lead.buyer_role,
  };

  if (!openAiKey) {
    const subject = `Noticed your ${lead.signal_type} signal`;
    const message = [
      `Hi${lead.buyer_name ? ` ${lead.buyer_name}` : ""},`,
      "",
      `I came across your public signal (${lead.source_platform}) about ${lead.signal_summary ?? "a related challenge"}.`,
      `${lead.reason ?? "It looked like your team is evaluating options."}`,
      "",
      "If helpful, I can share a concise approach that maps to this exact need.",
    ].join("\n");

    return { subject, message };
  }

  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  const prompt = `Write concise B2B outreach. Use only this factual context, do not invent details: ${JSON.stringify(context)}. Style: human, specific, non-spammy, useful. Return JSON with subject and message.`;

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

  if (!response.ok) {
    return {
      subject: `Noticed your ${lead.signal_type} signal`,
      message: `I noticed your public signal and thought this might be useful. Source: ${lead.source_url}`,
    };
  }

  const json = await response.json();
  const parsed = JSON.parse(json.output_text as string) as { subject: string; message: string };
  return {
    subject: parsed.subject,
    message: parsed.message,
  };
}
