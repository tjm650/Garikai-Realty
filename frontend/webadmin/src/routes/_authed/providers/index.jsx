"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listProviders, providerDisplayName, deleteProvider } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { formatDate } from "@/lib/format";


export default function ProvidersPage() {
  const [verification, setVerification] = useState("all");
  const [status, setStatus] = useState("all");
  const [deletingId, setDeletingId] = useState(null);
  const queryClient = useDataInvalidator();

  const removeProvider = async (provider) => {
    if (!window.confirm(`Delete provider "${providerDisplayName(provider)}"? Linked properties and provider records may also be removed where database relationships allow it.`)) return;
    setDeletingId(provider.id);
    try {
      await deleteProvider(provider.id);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["providers"] }), queryClient.invalidateQueries({ queryKey: ["properties"] })]);
      toast.success("Provider deleted.");
    } catch (error) { toast.error(error?.message || "The provider could not be deleted."); }
    finally { setDeletingId(null); }
  };

  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });

  const properties = propertiesQuery.data || [];
  const propertyCount = (providerId) => properties.filter((p) => p.provider_id === providerId).length;

  const rows = (providersQuery.data || []).filter((provider) => {
    if (verification === "verified" && !provider.verified) return false;
    if (verification === "unverified" && provider.verified) return false;
    if (status === "active" && !provider.is_active) return false;
    if (status === "inactive" && provider.is_active) return false;
    return true;
  });

  const columns = [
    {
      key: "name",
      header: "Provider",
      sortValue: (row) => providerDisplayName(row),
      render: (row) => (
        <div>
          <Link href={`/providers/${row.id}`} className="font-medium text-primary hover:underline">
            {providerDisplayName(row)}
          </Link>
          <p className="text-[11px] text-muted-foreground">{row.business_name ? "Business account" : "Individual provider"}</p>
        </div>
      ),
    },
    {
      key: "email",
      header: "Contact",
      sortValue: (row) => row.email || row.phone_number,
      render: (row) => (
        <div>
          <p className="text-foreground">{row.email || "—"}</p>
          <p className="text-[11px] text-muted-foreground">{row.phone_number}</p>
        </div>
      ),
    },
    {
      key: "verified",
      header: "Verification",
      sortValue: (row) => (row.verified ? 1 : 0),
      render: (row) => <StatusBadge value={row.verified ? "verified" : "unverified"} />,
    },
    {
      key: "is_active",
      header: "Account",
      sortValue: (row) => (row.is_active ? 1 : 0),
      render: (row) => <StatusBadge value={row.is_active ? "active" : "inactive"} label={row.is_active ? "Active" : "Inactive"} />,
    },
    {
      key: "properties",
      header: "Properties",
      sortValue: (row) => propertyCount(row.id),
      render: (row) => <span className="tabular-nums">{propertyCount(row.id)}</span>,
    },
    {
      key: "created_date",
      header: "Date created",
      render: (row) => formatDate(row.created_date),
    },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button asChild variant="outline" size="sm" className="h-7"><Link href={`/providers/${row.id}`}>View</Link></Button>
          <Button size="sm" variant="destructive" className="h-7" disabled={deletingId === row.id} onClick={() => removeProvider(row)} aria-label={`Delete ${providerDisplayName(row)}`}><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="All Providers"
        description="Provider accounts created and managed by the Admin team. Verification is completed inside each provider record."
        actions={
          <Button asChild>
            <Link href="/providers/new">
              <Plus className="mr-2 h-4 w-4" /> Add Provider
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={providersQuery.isLoading}
        searchPlaceholder="Search by name, email or phone"
        getSearchText={(row) =>
          [providerDisplayName(row), row.email, row.phone_number, row.contact_name, row.business_name].filter(Boolean).join(" ")
        }
        filters={
          <>
            <Select value={verification} onValueChange={setVerification}>
              <SelectTrigger className="h-9 w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All verification</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="unverified">Unverified</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All accounts</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
        emptyTitle="No providers match these filters"
        emptyDescription="Adjust the filters or add a provider record."
        emptyAction={
          <Button asChild size="sm">
            <Link href="/providers/new">Add Provider</Link>
          </Button>
        }
      />
    </>
  );
}