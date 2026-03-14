"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";

const filters = ["All", "Hot", "Warm", "Reddit", "GitHub", "Jobs", "Funding", "Complaints", "Procurement", "Last 24h"];

export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();
  const selected = params.get("filter") ?? "All";

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <Button
          key={filter}
          variant={selected === filter ? "default" : "outline"}
          onClick={() => {
            const next = new URLSearchParams(params.toString());
            if (filter === "All") next.delete("filter");
            else next.set("filter", filter);
            router.push(`?${next.toString()}`);
          }}
        >
          {filter}
        </Button>
      ))}
    </div>
  );
}
