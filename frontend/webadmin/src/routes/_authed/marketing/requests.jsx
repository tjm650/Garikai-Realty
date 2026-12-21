"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listMarketingRequests, listMarketingPackages } from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { formatDate } from "@/lib/format";
import { humanize } from "@/components/ui-extras/StatusBadge";

const REQUEST_STATUSES = ["pending", "in_progress", "completed", "cancelled"];


export default function RequestsPage() {
  const [status, setStatus] = useState("all");

  const requestsQuery = useAsyncData({ queryKey: ["marketing-requests"], queryFn: listMarketingRequests });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const packages = packagesQuery.data || [];

  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const propertyName = (id) => properties.find((p) => p.id === id)?.name || "—";
  const packageName = (id) => packages.find((p) => p.id === id)?.package_name || "—";

  const rows = (requestsQuery.data || []).filter((request) => status === "all" || request.status === status);

  const columns = [
    {
      key: "request_date",
      header: "Request",
      sortValue: (row) => row.request_date || row.created_date,
      render: (row) => (
        <div>
          <Link href={`/marketing/requests/${row.id}`} className="font-medium text-primary hover:underline">
            Request {row.id.slice(0, 6).toUpperCase()}
          </Link>
          <p className="text-[11px] text-muted-foreground">{formatDate(row.request_date || row.created_date)}</p>
        </div>
      ),
    },
    {
      key: "provider_id",
      header: "Provider",
      sortValue: (row) => providerName(row.provider_id),
      render: (row) => providerName(row.provider_id),
    },
    {
      key: "property_id",
      header: "Intended property",
      sortValue: (row) => propertyName(row.property_id),
      render: (row) => propertyName(row.property_id),
    },
    {
      key: "package_id",
      header: "Premium Marketing Membership",
      sortValue: (row) => packageName(row.package_id),
      render: (row) => packageName(row.package_id),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/marketing/requests/${row.id}`}>Open</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Marketing Requests"
        description="Provider requests to activate a Premium Marketing Membership package for their intended property. The Admin team manages the marketing work that follows."
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={requestsQuery.isLoading || providersQuery.isLoading || propertiesQuery.isLoading}
        searchPlaceholder="Search by provider or property"
        getSearchText={(row) => `${providerName(row.provider_id)} ${propertyName(row.property_id)} ${packageName(row.package_id)}`}
        filters={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {REQUEST_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyTitle="No marketing requests match this filter"
        emptyDescription="Requests appear here when a provider requests activation of a Premium Marketing Membership package."
      />
    </>
  );
}