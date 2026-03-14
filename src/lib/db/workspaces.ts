import { createClient } from "@/lib/supabase/server";
import type { WorkspaceProfile } from "@/types/lead";

export async function getWorkspaceById(id: string): Promise<WorkspaceProfile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("workspaces").select("*").eq("id", id).single();
  if (error || !data) return null;
  return data as WorkspaceProfile;
}

export async function listWorkspacesForCurrentUser(): Promise<WorkspaceProfile[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("workspaces").select("*").order("created_at", { ascending: false });
  return (data ?? []) as WorkspaceProfile[];
}
