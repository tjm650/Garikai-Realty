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
import { listProperties, PROPERTY_TYPES, deleteProperty } from "@/services/properties";
import { listProviders, providerDisplayName } from "@/services/providers";
import { formatDate, formatMoney } from "@/lib/format";


export default function PropertiesPage() {
  const [verification, setVerification] = useState("all");
  const [type, setType] = useState("all");
  const [providerId, setProviderId] = useState("all");
  const [deletingId, setDeletingId] = useState(null);
  const queryClient = useDataInvalidator();

  const removeProperty = async (property) => {
    if (!window.confirm(`Permanently delete property "${property.name}"?`)) return;
    setDeletingId(property.id);
    try {
      await deleteProperty(property.id);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["properties"] }), queryClient.invalidateQueries({ queryKey: ["property", property.id] })]);
      toast.success("Property deleted.");
    } catch (error) { toast.error(error?.message || "The property could not be deleted."); }
    finally { setDeletingId(null); }
  };

  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });

  const providers = providersQuery.data || [];
  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };

  const rows = (propertiesQuery.data || []).filter((property) => {
    if (verification === "verified" && !property.verified) return false;
    if (verification === "unverified" && property.verified) return false;
    if (type !== "all" && property.property_type !== type) return false;
    if (providerId !== "all" && property.provider_id !== providerId) return false;
    return true;
  });

  const columns = [
    {
      key: "name",
      header: "Property",
      render: (row) => (
        <div>
          <Link href={`/properties/${row.id}`} className="font-medium text-primary hover:underline">
            {row.name}
          </Link>
          <p className="text-[11px] text-muted-foreground">{row.property_no || "No property number"}</p>
        </div>
      ),
    },
    { key: "property_type", header: "Type", render: (row) => row.property_type || "—" },
    {
      key: "provider_id",
      header: "Provider",
      sortValue: (row) => providerName(row.provider_id),
      render: (row) => (
        <Link href={`/providers/${row.provider_id}`} className="text-primary hover:underline">
          {providerName(row.provider_id)}
        </Link>
      ),
    },
    {
      key: "address",
      header: "Location",
      sortValue: (row) => row.suburb_name || row.address || "",
      render: (row) => (
        <div>
          <p>{row.suburb_name || row.address || "—"}</p>
          <p className="text-[11px] text-muted-foreground">{row.city || ""}</p>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      sortValue: (row) => Number(row.price) || 0,
      render: (row) => <span className="tabular-nums">{formatMoney(row.price, row.currency)}</span>,
    },
    {
      key: "verified",
      header: "Verification",
      sortValue: (row) => (row.verified ? 1 : 0),
      render: (row) => <StatusBadge value={row.verified ? "verified" : "unverified"} />,
    },
    { key: "created_date", header: "Date added", render: (row) => formatDate(row.created_date) },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button asChild size="sm" variant="outline" className="h-7"><Link href={`/properties/${row.id}`}>View</Link></Button>
          <Button size="sm" variant="destructive" className="h-7" disabled={deletingId === row.id} onClick={() => removeProperty(row)} aria-label={`Delete ${row.name}`}><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="All Properties"
        description="Property records created and managed by the Admin team. Verification is completed inside each property record."
        actions={
          <Button asChild>
            <Link href="/properties/new">
              <Plus className="mr-2 h-4 w-4" /> Add Property
            </Link>
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={propertiesQuery.isLoading || providersQuery.isLoading}
        searchPlaceholder="Search by property, provider or address"
        getSearchText={(row) => [row.name, row.property_no, providerName(row.provider_id), row.address, row.suburb_name].filter(Boolean).join(" ")}
        filters={
          <>
            <Select value={verification} onValueChange={setVerification}>
              <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All verification</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="unverified">Unverified</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {PROPERTY_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={providerId} onValueChange={setProviderId}>
              <SelectTrigger className="h-9 w-[190px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All providers</SelectItem>
                {providers.map((provider) => (
                  <SelectItem key={provider.id} value={provider.id}>{providerDisplayName(provider)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        emptyTitle="No properties match these filters"
        emptyDescription="Adjust the filters or add a property record."
        emptyAction={<Button asChild size="sm"><Link href="/properties/new">Add Property</Link></Button>}
      />
    </>
  );
}