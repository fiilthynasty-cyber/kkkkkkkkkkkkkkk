import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("workspaces")
    .update({
      company_name: body.company_name,
      product_summary: body.product_summary,
      target_buyer: body.target_buyer,
      industry: body.industry,
      keywords: body.keywords,
      pain_points: body.pain_points,
      competitors: body.competitors,
      buyer_roles: body.buyer_roles,
      search_phrases: body.search_phrases,
    })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ workspace: data });
}
