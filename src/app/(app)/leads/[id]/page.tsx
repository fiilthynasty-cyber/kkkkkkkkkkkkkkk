import { notFound } from "next/navigation";
import { LeadDetailPanel } from "@/components/dashboard/lead-detail-panel";
import { createClient } from "@/lib/supabase/server";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: lead }, { data: signals }, { data: outreach }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).single(),
    supabase.from("signals").select("*").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("outreach_messages").select("subject,message").eq("lead_id", id).order("created_at", { ascending: false }).limit(5),
  ]);

  if (!lead) notFound();

  return <LeadDetailPanel lead={lead} signals={signals ?? []} outreach={outreach ?? []} />;
}
