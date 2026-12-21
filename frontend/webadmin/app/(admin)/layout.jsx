"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/layout/AdminShell";
import { Toaster } from "@/components/ui/sonner";
import { useAdminSession } from "@/lib/useAdminSession";

export default function AdminLayout({ children }) {
  const router = useRouter();
  const session = useAdminSession();

  useEffect(() => {
    if (!session.loading && !session.admin) router.replace("/signin");
  }, [router, session.loading, session.admin]);

  if (session.loading || !session.admin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Verifying administrator session...
        </div>
      </main>
    );
  }

  return (
    <>
      <AdminShell
        role={session.role}
        adminName={session.displayName}
        onSignOut={session.signOut}
      >
        {children}
      </AdminShell>
      <Toaster richColors />
    </>
  );
}
