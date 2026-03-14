"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/onboarding", label: "Onboarding" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/settings", label: "Settings" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full rounded-2xl border border-border bg-card p-4 shadow-soft md:w-64">
      <div className="mb-5 px-2">
        <p className="text-xs uppercase tracking-[0.2em] text-[#7e6840]">Lead Radar AI</p>
        <p className="mt-1 text-lg font-semibold">Buyer Intent Intelligence</p>
      </div>
      <nav className="space-y-1">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "block rounded-xl px-3 py-2 text-sm transition",
              pathname.startsWith(item.href)
                ? "bg-muted text-foreground"
                : "text-[#745f39] hover:bg-muted/60",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
