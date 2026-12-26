"use client";

import { useEffect, useState } from "react";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import AdminAccountForm from "@/components/administration/AdminAccountForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listAdminAccounts, createAdminAccount, updateAdminAccount, recordAudit, ROLE_LABELS } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, formatDateTime } from "@/lib/format";


export default function AdminAccountsPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const accountsQuery = useAsyncData({ queryKey: ["admin-accounts"], queryFn: listAdminAccounts });

  useEffect(() => {
    const refreshAccounts = () => {
      if (document.visibilityState === "visible") void accountsQuery.refetch();
    };
    window.addEventListener("focus", refreshAccounts);
    document.addEventListener("visibilitychange", refreshAccounts);
    return () => {
      window.removeEventListener("focus", refreshAccounts);
      document.removeEventListener("visibilitychange", refreshAccounts);
    };
  }, [accountsQuery.refetch]);

  const save = async (values) => {
    setSaving(true);
    try {
      if (editing) {
        await updateAdminAccount(editing.id, values);
        toast.success("Administrator updated.");
      } else {
        await createAdminAccount(values);
        toast.success("Administrator created.");
      }
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: editing ? "Updated administrator account" : "Created administrator account",
        module: "Administration",
        recordRef: values.admin_id,
        details: `Role: ${ROLE_LABELS[values.role] || values.role}`,
      });
      await queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error?.message || "The administrator account could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "admin_id",
      header: "Admin ID",
      render: (row) => <span className="font-mono text-[12px] font-medium text-foreground">{row.admin_id}</span>,
    },
    {
      key: "name",
      header: "Name",
      sortValue: (row) => `${row.surname} ${row.first_name}`,
      render: (row) => (
        <div>
          <p className="font-medium text-foreground">{[row.first_name, row.surname].filter(Boolean).join(" ")}</p>
          <p className="text-[11px] text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    { key: "phone_number", header: "Phone", render: (row) => row.phone_number || "—" },
    {
      key: "role",
      header: "Role",
      sortValue: (row) => row.role,
      render: (row) => <StatusBadge value={row.role} tone={row.role === "executive" ? "brand" : "neutral"} label={ROLE_LABELS[row.role] || row.role} />,
    },
    {
      key: "is_active",
      header: "Status",
      render: (row) => <StatusBadge value={row.is_active ? "active" : "inactive"} label={row.is_active ? "Active" : "Deactivated"} />,
    },
    {
      key: "last_login_at",
      header: "Last login",
      sortValue: (row) => row.last_login_at || "",
      render: (row) => (row.last_login_at ? formatDateTime(row.last_login_at) : "Never"),
    },
    { key: "created_date", header: "Created", render: (row) => formatDate(row.created_date) },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <>
          {!(session.role === "executive" && row.role === "executive" && row.admin_id !== session.adminId) ? (
            <Button size="sm" variant="outline" className="h-7" onClick={() => setEditing(row)}>Edit</Button>
          ) : <span className="text-xs text-muted-foreground">Restricted</span>}
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Admin Accounts"
        description="Administrative accounts for the Garikai Realty Admin team. Executive Admins can manage accounts except other Executive Admins. Super Administrators can manage all accounts."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Administrator
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={accountsQuery.data || []}
        isLoading={accountsQuery.isLoading}
        searchPlaceholder="Search administrators"
        getSearchText={(row) => `${row.admin_id} ${row.first_name} ${row.surname} ${row.email} ${row.role}`}
        emptyTitle="No administrator accounts yet"
        emptyDescription="Create administrator accounts for the Admin team."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>Add Administrator</Button>}
      />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New administrator</DialogTitle>
            <DialogDescription>
              Set the administrator’s initial password. Supabase Auth securely stores and verifies it; the admin profile stores no password.
            </DialogDescription>
          </DialogHeader>
          <AdminAccountForm onSubmit={save} submitting={saving} />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit administrator</DialogTitle>
            <DialogDescription>Use the active checkbox to deactivate an account.</DialogDescription>
          </DialogHeader>
          {editing && <AdminAccountForm initial={editing} onSubmit={save} submitting={saving} />}
        </DialogContent>
      </Dialog>
    </>
  );
}