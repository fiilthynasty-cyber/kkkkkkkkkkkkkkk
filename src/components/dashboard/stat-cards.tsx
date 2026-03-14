import { Card, CardContent } from "@/components/ui/card";

export function StatCards({
  stats,
}: {
  stats: { leadsToday: number; hotLeads: number; scansRunning: number; sourcesScanned: number };
}) {
  const items = [
    { label: "Leads Found Today", value: stats.leadsToday },
    { label: "Hot Leads", value: stats.hotLeads },
    { label: "Scans Running", value: stats.scansRunning },
    { label: "Sources Scanned", value: stats.sourcesScanned },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent>
            <p className="text-sm text-[#7f6a45]">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold">{item.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
