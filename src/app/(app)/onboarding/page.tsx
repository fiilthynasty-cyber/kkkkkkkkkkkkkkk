"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnalyzerResult } from "@/components/onboarding/analyzer-result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

type Workspace = { id: string; website: string };

type Analysis = {
  company_name: string;
  product_summary: string;
  target_buyer: string;
  industry: string;
  keywords: string[];
  pain_points: string[];
  competitors: string[];
  buyer_roles: string[];
  search_phrases: string[];
};

export default function OnboardingPage() {
  const [website, setWebsite] = useState("");
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const canSave = useMemo(() => Boolean(workspace && analysis), [workspace, analysis]);

  useEffect(() => {
    fetch("/api/workspaces")
      .then((r) => r.json())
      .then((json) => {
        const first = json.workspaces?.[0];
        if (!first) return;
        setWorkspace({ id: first.id, website: first.website });
        setWebsite(first.website);
        if (first.company_name) {
          setAnalysis({
            company_name: first.company_name,
            product_summary: first.product_summary,
            target_buyer: first.target_buyer,
            industry: first.industry,
            keywords: first.keywords ?? [],
            pain_points: first.pain_points ?? [],
            competitors: first.competitors ?? [],
            buyer_roles: first.buyer_roles ?? [],
            search_phrases: first.search_phrases ?? [],
          });
        }
      })
      .catch(() => undefined);
  }, []);

  async function createWorkspace() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ website }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Failed to create workspace");
      setWorkspace({ id: json.workspace.id, website: json.workspace.website });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
    } finally {
      setLoading(false);
    }
  }

  async function analyze() {
    if (!workspace) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/workspaces/${workspace.id}/analyze`, { method: "POST" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Analysis failed");
      setAnalysis(json.analysis as Analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  async function saveProfile() {
    if (!workspace || !analysis) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/workspaces/${workspace.id}/save-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(analysis),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Failed to save profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setLoading(false);
    }
  }

  async function startScan() {
    if (!workspace) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/workspaces/${workspace.id}/start-scan`, { method: "POST" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Scan failed");
      router.push(`/dashboard?workspaceId=${workspace.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3">
          <h1 className="text-2xl font-semibold">Workspace Setup</h1>
          <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://your-company.com" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={createWorkspace} disabled={loading || !website}>{loading ? "Working..." : "Create Workspace"}</Button>
            <Button variant="outline" onClick={analyze} disabled={loading || !workspace}>{loading ? "Analyzing..." : "Analyze Website"}</Button>
            <Button variant="outline" onClick={saveProfile} disabled={loading || !canSave}>Confirm & Save Workspace</Button>
            <Button onClick={startScan} disabled={loading || !workspace}>Start Scanning</Button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </CardContent>
      </Card>

      {analysis && <AnalyzerResult profile={analysis} />}
    </div>
  );
}
