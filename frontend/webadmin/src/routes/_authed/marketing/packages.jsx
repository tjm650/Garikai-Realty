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
import { listPremiumMembershipPackages, createMembershipPackage, updateMembershipPackage, deleteMembershipPackage } from "@/services/memberships";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatMoney } from "@/lib/format";

export default function MarketingPackagesPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const packagesQuery = useAsyncData({
    queryKey: ["membership-packages", "premium-marketing"],
    queryFn: listPremiumMembershipPackages,
  });

  const refreshPackages = () => queryClient.invalidateQueries({ queryKey: ["membership-packages"] });

  const save = async (values) => {
    setSaving(true);
    try {
      const premiumValues = { ...values, membership_type: "premium" };
      if (editing) {
        await updateMembershipPackage(editing.id, premiumValues);
        toast.success("Premium Marketing Membership package updated.");
      } else {
        await createMembershipPackage(premiumValues);
        toast.success("Premium Marketing Membership package created.");
      }
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: editing ? "Updated premium marketing membership package" : "Created premium marketing membership package",
        module: "Membership",
        recordRef: premiumValues.package_name,
      });
      await refreshPackages();
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error?.message || "The package could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const removePackage = async (row) => {
    const confirmed = window.confirm(
      `Delete "${row.package_name}"? This permanently removes the premium membership package.`,
    );
    if (!confirmed) return;

    setDeletingId(row.id);
    try {
      await deleteMembershipPackage(row.id);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Deleted premium marketing membership package",
        module: "Membership",
        recordRef: row.package_name,
      });
      toast.success("Premium membership package deleted.");
      setViewing(null);
      await refreshPackages();
    } catch (error) {
      toast.error(error?.message || "The package could not be deleted.");
    } finally {
      setDeletingId(null);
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
        title="Premium Marketing Membership Packages"
        description="Premium provider membership packages from the Membership catalogue. Only Premium packages are shown and managed here."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Package
          </Button>
        }
      />

      {packagesQuery.isError && (
        <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Could not load premium membership packages: {packagesQuery.error?.message || "Please try again."}
        </p>
      )}

      <DataTable
        columns={columns}
        rows={packagesQuery.data || []}
        isLoading={packagesQuery.isLoading}
        searchPlaceholder="Search premium packages"
        emptyTitle={packagesQuery.isError ? "Packages could not be loaded" : "No premium membership packages yet"}
        emptyDescription={packagesQuery.isError ? "Check your administrator session and connection, then refresh the page." : "Create a premium package in the Membership catalogue."}
        emptyAction={<Button size="sm" onClick={() => packagesQuery.refetch()}>Refresh</Button>}
      />

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{viewing?.package_name || "Premium package details"}</DialogTitle>
            <DialogDescription>Premium membership package record details and available record actions.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{viewing.package_description || "No description saved."}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">Type</dt><dd className="font-medium">Premium</dd></div>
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
            <DialogTitle>New Premium Marketing Membership package</DialogTitle>
            <DialogDescription>Package definitions are saved to the Membership catalogue as Premium packages.</DialogDescription>
          </DialogHeader>
          <MembershipPackageForm
            initial={{ membership_type: "premium" }}
            onSubmit={save}
            submitting={saving}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Premium Marketing Membership package</DialogTitle>
          </DialogHeader>
          {editing && <MembershipPackageForm initial={{ ...editing, membership_type: "premium" }} onSubmit={save} submitting={saving} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
