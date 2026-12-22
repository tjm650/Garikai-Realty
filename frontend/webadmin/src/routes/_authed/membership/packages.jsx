"use client";

import { useState } from "react";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import MembershipPackageForm from "@/components/membership/MembershipPackageForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listMembershipPackages, createMembershipPackage, updateMembershipPackage, deleteMembershipPackage } from "@/services/memberships";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatMoney } from "@/lib/format";


export default function PackagesPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const removePackage = async (row) => {
    if (!window.confirm(`Permanently delete membership package "${row.package_name}"?`)) return;
    setDeletingId(row.id);
    try {
      await deleteMembershipPackage(row.id);
      await queryClient.invalidateQueries({ queryKey: ["membership-packages"] });
      toast.success("Membership package deleted.");
      setViewing(null);
    } catch (error) { toast.error(error?.message || "The package could not be deleted."); }
    finally { setDeletingId(null); }
  };

  const packagesQuery = useAsyncData({ queryKey: ["membership-packages"], queryFn: listMembershipPackages });

  const save = async (values) => {
    setSaving(true);
    try {
      if (editing) {
        await updateMembershipPackage(editing.id, values);
        toast.success("Membership package updated.");
      } else {
        await createMembershipPackage(values);
        toast.success("Membership package created.");
      }
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: editing ? "Updated membership package" : "Created membership package",
        module: "Membership",
        recordRef: values.package_name,
      });
      await queryClient.invalidateQueries({ queryKey: ["membership-packages"] });
      setEditing(null);
      setCreating(false);
    } catch (error) {
      toast.error(error?.message || "The package could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "package_name",
      header: "Package",
      render: (row) => (
        <div>
          <p className="font-medium text-foreground">{row.package_name}</p>
          <p className="max-w-md truncate text-[11px] text-muted-foreground">{row.package_description || "No description"}</p>
        </div>
      ),
    },
    {
      key: "membership_type",
      header: "Type",
      render: (row) => <StatusBadge value={row.membership_type} tone={row.membership_type === "premium" ? "info" : "neutral"} />,
    },
    {
      key: "package_price_usd",
      header: "Price (USD)",
      sortValue: (row) => Number(row.package_price_usd) || 0,
      render: (row) => <span className="tabular-nums">{formatMoney(row.package_price_usd, "USD")}</span>,
    },
    {
      key: "package_price_zwg",
      header: "Price (ZWG)",
      sortValue: (row) => Number(row.package_price_zwg) || 0,
      render: (row) => <span className="tabular-nums">{formatMoney(row.package_price_zwg, "ZWG")}</span>,
    },
    {
      key: "is_active",
      header: "Availability",
      render: (row) => <StatusBadge value={row.is_active ? "active" : "inactive"} label={row.is_active ? "Available" : "Unavailable"} />,
    },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="outline" className="h-7" onClick={() => setViewing(row)}>View details</Button>
          <Button size="sm" variant="outline" className="h-7" onClick={() => setEditing(row)}>Edit</Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Membership Packages"
        description="Provider membership packages as defined by the business. USD and ZWG values are kept separate; the period is recorded on each membership record."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Package
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={packagesQuery.data || []}
        isLoading={packagesQuery.isLoading}
        searchPlaceholder="Search packages"
        emptyTitle="No membership packages yet"
        emptyDescription="Create the provider membership packages the Admin team manages."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>Add Package</Button>}
      />

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{viewing?.package_name || "Membership package details"}</DialogTitle>
            <DialogDescription>Membership package record details and available record actions.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{viewing.package_description || "No description saved."}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">Type</dt><dd className="font-medium capitalize">{viewing.membership_type || "—"}</dd></div>
                <div><dt className="text-muted-foreground">Availability</dt><dd className="font-medium">{viewing.is_active ? "Available" : "Unavailable"}</dd></div>
                <div><dt className="text-muted-foreground">Price (USD)</dt><dd className="font-medium">{formatMoney(viewing.package_price_usd, "USD")}</dd></div>
                <div><dt className="text-muted-foreground">Price (ZWG)</dt><dd className="font-medium">{formatMoney(viewing.package_price_zwg, "ZWG")}</dd></div>
              </dl>
              <div className="flex justify-between border-t pt-4">
                <Button variant="destructive" onClick={() => removePackage(viewing)} disabled={deletingId === viewing.id}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete package
                </Button>
                <Button variant="outline" onClick={() => { setEditing(viewing); setViewing(null); }}>Edit package</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New membership package</DialogTitle>
            <DialogDescription>Package definitions only. Subscription activation and payments are not managed here.</DialogDescription>
          </DialogHeader>
          <MembershipPackageForm onSubmit={save} submitting={saving} />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit membership package</DialogTitle>
          </DialogHeader>
          {editing && <MembershipPackageForm initial={editing} onSubmit={save} submitting={saving} />}
        </DialogContent>
      </Dialog>
    </>
  );
}