import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";

async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStaff();
  return (
    <AdminShell staffName={session.fullName} roleId={session.roleId}>
      {children}
    </AdminShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F3F6FB] text-sm text-zinc-500">
          Loading Gulzar Books Admin...
        </div>
      }
    >
      <AuthenticatedLayout>{children}</AuthenticatedLayout>
    </Suspense>
  );
}
