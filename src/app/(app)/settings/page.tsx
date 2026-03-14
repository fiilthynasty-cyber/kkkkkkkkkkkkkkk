"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Workspace = {
  id: string;
  website: string;
  product_summary: string | null;
  target_buyer: string | null;
  keywords: string[];
  search_phrases: string[];
};

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/workspaces")
      .then((r) => r.json())
      .then((json) => setWorkspace(json.workspaces?.[0] ?? null));
  }, []);

  async function saveSettings() {
    if (!workspace) return;
    setSaving(true);
    setMessage(null);

    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: workspace.id,
        website: workspace.website,
        product_summary: workspace.product_summary,
        target_buyer: workspace.target_buyer,
        keywords: workspace.keywords,
        search_phrases: workspace.search_phrases,
      }),
    });

    const json = await response.json();
    setSaving(false);
    setMessage(response.ok ? "Settings saved." : json.error ?? "Save failed.");
  }

  async function refreshScans() {
    if (!workspace) return;
    setSaving(true);
    const response = await fetch("/api/scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId: workspace.id }),
    });
    setSaving(false);
    setMessage(response.ok ? "Scans refreshed." : "Failed to refresh scans.");
  }

  if (!workspace) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <h2 className="text-xl font-semibold">No workspace configured yet</h2>
          <p className="mt-2 text-sm text-[#7f6942]">Set up a workspace from onboarding first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <h1 className="text-2xl font-semibold">Settings</h1>

        <div>
          <p className="mb-1 text-sm font-medium">Workspace website</p>
          <Input value={workspace.website} onChange={(e) => setWorkspace({ ...workspace, website: e.target.value })} />
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Product summary</p>
          <Textarea value={workspace.product_summary ?? ""} onChange={(e) => setWorkspace({ ...workspace, product_summary: e.target.value })} />
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Target buyer</p>
          <Input value={workspace.target_buyer ?? ""} onChange={(e) => setWorkspace({ ...workspace, target_buyer: e.target.value })} />
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Keywords (comma separated)</p>
          <Textarea
            value={workspace.keywords.join(", ")}
            onChange={(e) => setWorkspace({ ...workspace, keywords: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) })}
          />
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Search phrases (comma separated)</p>
          <Textarea
            value={workspace.search_phrases.join(", ")}
            onChange={(e) => setWorkspace({ ...workspace, search_phrases: e.target.value.split(",").map((v) => v.trim()).filter(Boolean) })}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={saveSettings} disabled={saving}>{saving ? "Saving..." : "Save settings"}</Button>
          <Button variant="outline" onClick={refreshScans} disabled={saving}>Refresh scans</Button>
        </div>

        {message && <p className="text-sm text-[#755f39]">{message}</p>}
      </CardContent>
    </Card>
  );
}
