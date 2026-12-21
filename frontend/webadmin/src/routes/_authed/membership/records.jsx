"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import MembershipRecordForm from "@/components/membership/MembershipRecordForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listMembershipRecords, listMembershipPackages, createMembershipRecord, updateMembershipRecord, RECORD_STATUSES } from "@/services/memberships";
import { listProviders, providerDisplayName } from "@/services/providers";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, formatMoney } from "@/lib/format";
import { humanize } from "@/components/ui-extras/StatusBadge";


export default function RecordsPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [status, setStatus] = useState("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const recordsQuery = useAsyncData({ queryKey: ["membership-records"], queryFn: listMembershipRecords });
  const packagesQuery = useAsyncData({ queryKey: ["membership-packages"], queryFn: listMembershipPackages });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });

  const providers = providersQuery.data || [];
  const packages = packagesQuery.data || [];
  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const packageName = (id) => packages.find((p) => p.id === id)?.package_name || "—";

  const rows = (recordsQuery.data || []).filter((record) => status === "all" || record.status === status);

  const save = async (values) => {
    setSaving(true);
    try {
      if (editing) {
        const { status: _ignored, ...patch } = values;
        await updateMembershipRecord(editing.id, patch);
        toast.success("Membership record updated.");
      } else {
        await createMembershipRecord(values);
        toast.success("Membership record created.");
      }
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: editing ? "Updated membership record" : "Created membership record",
        module: "Membership",
        recordRef: packageName(values.package_id),
      });
      await queryClient.invalidateQueries({ queryKey: ["membership-records"] });
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error?.message || "The membership record could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "provider_id",
      header: "Member",
      sortValue: (row) => providerName(row.provider_id),
      render: (row) => (
        <Link href={`/providers/${row.provider_id}`} className="font-medium text-primary hover:underline">
          {providerName(row.provider_id)}
        </Link>
      ),
    },
    {
      key: "package_id",
      header: "Package",
      sortValue: (row) => packageName(row.package_id),
      render: (row) => packageName(row.package_id),
    },
    {
      key: "package_period",
      header: "Period",
      render: (row) => <span className="capitalize">{row.package_period || "—"}</span>,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "total_price",
      header: "Total",
      sortValue: (row) => Number(row.total_price) || 0,
      render: (row) => <span className="tabular-nums">{formatMoney(row.total_price, row.currency_type)}</span>,
    },
    { key: "starts_at", header: "Starts", render: (row) => (row.starts_at ? formatDate(row.starts_at) : "—") },
    { key: "expires_at", header: "Expires", render: (row) => (row.expires_at ? formatDate(row.expires_at) : "—") },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button size="sm" variant="outline" className="h-7" onClick={() => setEditing(row)}>
          Edit
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Membership Records"
        description="Membership records stored by the platform. Activation and payment completion are handled by the payment process, not from this console."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Record
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={recordsQuery.isLoading || providersQuery.isLoading || packagesQuery.isLoading}
        searchPlaceholder="Search by provider or package"
        getSearchText={(row) => `${providerName(row.provider_id)} ${packageName(row.package_id)} ${row.status}`}
        filters={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {RECORD_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyTitle="No membership records match this filter"
        emptyDescription="Membership records appear here once they exist in the platform."
      />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New membership record</DialogTitle>
            <DialogDescription>Record a provider membership. New records start as pending payment.</DialogDescription>
          </DialogHeader>
          <MembershipRecordForm providers={providers} packages={packages} onSubmit={save} submitting={saving} />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit membership record</DialogTitle>
            <DialogDescription>The stored status is not changed from this console.</DialogDescription>
          </DialogHeader>
          {editing && (
            <MembershipRecordForm initial={editing} providers={providers} packages={packages} onSubmit={save} submitting={saving} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}