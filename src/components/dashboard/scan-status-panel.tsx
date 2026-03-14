import { Card, CardContent } from "@/components/ui/card";
import type { ScanRecord } from "@/types/lead";

export function ScanStatusPanel({ scans }: { scans: ScanRecord[] }) {
  return (
    <Card>
      <CardContent>
        <h3 className="text-lg font-semibold">Recent Scans</h3>
        <div className="mt-3 space-y-2">
          {scans.slice(0, 8).map((scan) => (
            <div key={scan.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
              <div>
                <p className="font-medium capitalize">{scan.scanner_name}</p>
                <p className="text-[#7d6742]">{new Date(scan.started_at).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="capitalize">{scan.status}</p>
                <p className="text-[#7d6742]">{scan.records_kept}/{scan.records_found}</p>
              </div>
            </div>
          ))}
          {scans.length === 0 && <p className="text-sm text-[#7d6742]">No scans have run yet.</p>}
        </div>
      </CardContent>
    </Card>
  );
}
