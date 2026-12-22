"use client";

import { useState } from "react";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import MembershipPackageForm from "@/components/membership/MembershipPackageForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listMembershipPackages, createMembershipPackage, updateMembershipPackage } from "@/services/memberships";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatMoney } from "@/lib/format";

const listPremiumMarketingPackages = async () => {
  const packages = await listMembershipPackages();
  return packages.filter((item) => String(item.membership_type || "").toLowerCase() === "premium");
};

export default function MarketingPackagesPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const packagesQuery = useAsyncData({
    queryKey: ["membership-packages", "premium-marketing"],
    queryFn: listPremiumMarketingPackages,
  });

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
      await queryClient.invalidateQueries({ queryKey: ["membership-packages"] });
      setCreating(false);
      setEditing(null);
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
        <Button size="sm" variant="outline" className="h-7" onClick={() => setEditing(row)}>Edit</Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Premium Marketing Membership Packages"
        description="Premium provider membership packages from the Membership catalogue. Only packages classified as Premium are shown here."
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
        searchPlaceholder="Search premium packages"
        emptyTitle="No Premium Marketing Membership packages yet"
        emptyDescription="Create a premium package in the Membership catalogue."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>Add Package</Button>}
      />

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
          {editing && <MembershipPackageForm initial={editing} onSubmit={save} submitting={saving} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
