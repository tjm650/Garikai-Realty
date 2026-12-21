import AdminShell from "@/components/layout/AdminShell";
import { Toaster } from "@/components/ui/sonner";

export default function AdminLayout({ children }) {
  return (
    <>
      <AdminShell role="executive" adminName="Local preview">
        {children}
      </AdminShell>
      <Toaster richColors />
    </>
  );
}
