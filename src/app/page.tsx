import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-20">
      <div className="rounded-3xl border border-border bg-card p-10 shadow-soft">
        <p className="text-xs uppercase tracking-[0.26em] text-[#856c3f]">Lead Radar AI</p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
          Find real buyers already looking for what you sell
        </h1>
        <p className="mt-6 max-w-3xl text-lg text-[#735f39]">
          Paste your website and Lead Radar AI will analyze your business, scan real public buyer-intent signals across the web, and surface verified leads with evidence and outreach ready to send.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/auth"><Button className="h-12 px-6">Start scanning</Button></Link>
          <Link href="/onboarding"><Button variant="outline" className="h-12 px-6">See how it works</Button></Link>
        </div>
      </div>
    </main>
  );
}
