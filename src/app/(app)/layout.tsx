import { Sidebar } from "@/components/layout/sidebar";
import { requireUser } from "@/lib/server/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-4 p-4 md:flex-row md:p-6">
      <Sidebar />
      <section className="flex-1">{children}</section>
    </main>
  );
}
