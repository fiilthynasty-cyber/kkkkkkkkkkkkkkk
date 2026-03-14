import { NextResponse } from "next/server";
import { getLeadDetail } from "@/lib/db/leads";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getLeadDetail(id);
  if (!detail.lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  return NextResponse.json(detail);
}
