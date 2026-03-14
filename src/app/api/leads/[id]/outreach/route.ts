import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateOutreachMessage } from "@/lib/server/outreach";
import type { LeadRecord, SignalRecord } from "@/types/lead";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const { data: signal } = await supabase.from("signals").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const generated = await generateOutreachMessage(lead as LeadRecord, signal as SignalRecord | null);

  const { data: message, error } = await supabase
    .from("outreach_messages")
    .insert({ lead_id: id, subject: generated.subject, message: generated.message })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ outreach: message });
}
