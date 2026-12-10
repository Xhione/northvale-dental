import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getViewer } from "@/auth";
import { logout } from "../actions";
import { Sidebar } from "@/components/admin/sidebar";
import { Skeleton } from "@/components/admin/ui";

// Every page inside (panel) is protected: no session -> login page.
async function Guarded({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Sidebar logoutAction={logout} user={{ name: viewer.name, role: viewer.role }} />
      <div className="min-w-0 flex-1">
        {viewer.role === "DEMO" && (
          <div className="bg-amber-50 px-6 py-2 text-center text-sm text-amber-900">
            Demo mode: sample data for a fictional clinic. Feel free to click around, change statuses and upload documents.
          </div>
        )}
        <main className="mx-auto max-w-6xl px-5 py-8 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-10 py-10">
          <Skeleton rows={5} />
        </div>
      }
    >
      <Guarded>{children}</Guarded>
    </Suspense>
  );
}
