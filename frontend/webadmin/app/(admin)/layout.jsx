"use client";

import AdminShell from "@/components/layout/AdminShell";
import { Toaster } from "@/components/ui/sonner";
import { useAdminSession } from "@/lib/useAdminSession";

export default function AdminLayout({ children }) {
  const session = useAdminSession();

  return (
    <>
      <AdminShell role={session.role} adminName={session.displayName}>
        {children}
      </AdminShell>
      <Toaster richColors />
    </>
  );
}
