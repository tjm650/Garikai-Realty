"use client";

import Link from "next/link";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Button } from "@/components/ui/button";
import { listMarketingRequests, listPremiumMembershipRequests, listMarketingPackages } from "@/services/marketing";
import { listMembershipPackages } from "@/services/memberships";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { formatDate } from "@/lib/format";

export default function RequestsPage() {
  const membershipRequestsQuery = useAsyncData({ queryKey: ["premium-membership-requests"], queryFn: listPremiumMembershipRequests });
  const serviceRequestsQuery = useAsyncData({ queryKey: ["other-service-requests"], queryFn: listMarketingRequests });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const membershipPackagesQuery = useAsyncData({ queryKey: ["membership-packages"], queryFn: listMembershipPackages });
  const marketingPackagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const membershipPackages = membershipPackagesQuery.data || [];
  const marketingPackages = marketingPackagesQuery.data || [];

  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const propertyName = (id) => properties.find((p) => p.id === id)?.name || "—";
  const membershipPackageName = (id) => membershipPackages.find((p) => p.id === id)?.package_name || "—";
  const marketingPackageName = (id) => marketingPackages.find((p) => p.id === id)?.package_name || "—";

  const membershipColumns = [
    {
      key: "request",
      header: "Request",
      sortValue: (row) => row.created_date || "",
      render: (row) => (
        <div>
          <Link href={`/marketing/requests/${row.id}?source=membership`} className="font-medium text-primary hover:underline">
            Request {row.id.slice(0, 6).toUpperCase()}
          </Link>
          <p className="text-[11px] text-muted-foreground">{formatDate(row.created_date)}</p>
        </div>
      ),
    },
    { key: "provider_id", header: "Provider", render: (row) => providerName(row.provider_id) },
    { key: "package_id", header: "Membership package", render: (row) => membershipPackageName(row.package_id) },
    { key: "request_type", header: "Request type", render: (row) => row.request_type || "—" },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => <Button asChild size="sm" variant="outline" className="h-7"><Link href={`/marketing/requests/${row.id}?source=membership`}>Open</Link></Button>,
    },
  ];

  const serviceColumns = [
    {
      key: "request",
      header: "Request",
      sortValue: (row) => row.created_date || "",
      render: (row) => (
        <div>
          <Link href={`/marketing/requests/${row.id}?source=service`} className="font-medium text-primary hover:underline">
            {row.request_type || "Service request"}
          </Link>
          <p className="text-[11px] text-muted-foreground">{formatDate(row.created_date)}</p>
        </div>
      ),
    },
    { key: "provider_id", header: "Provider", render: (row) => providerName(row.provider_id) },
    { key: "property_id", header: "Property", render: (row) => propertyName(row.property_id) },
    { key: "provider_email", header: "Provider email", render: (row) => row.provider_email || "—" },
    { key: "details", header: "Details", render: (row) => <span className="block max-w-sm truncate text-[12px] text-muted-foreground">{row.details || "—"}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => <Button asChild size="sm" variant="outline" className="h-7"><Link href={`/marketing/requests/${row.id}?source=service`}>Open</Link></Button>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Membership & Service Requests"
        description="Premium membership requests and other provider service requests are tracked separately using their existing Supabase records."
      />

      <section className="mb-8 space-y-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">Premium Membership Requests</h2>
          <p className="text-sm text-muted-foreground">Requests recorded in provider_membership_requests.</p>
        </div>
        <DataTable
          columns={membershipColumns}
          rows={membershipRequestsQuery.data || []}
          isLoading={membershipRequestsQuery.isLoading || providersQuery.isLoading || membershipPackagesQuery.isLoading}
          searchPlaceholder="Search membership requests"
          getSearchText={(row) => `${providerName(row.provider_id)} ${membershipPackageName(row.package_id)} ${row.request_type} ${row.status}`}
          emptyTitle="No premium membership requests"
          emptyDescription="New provider membership requests will appear here."
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">Other Service Requests</h2>
          <p className="text-sm text-muted-foreground">Requests recorded in provider_service_requests.</p>
        </div>
        <DataTable
          columns={serviceColumns}
          rows={serviceRequestsQuery.data || []}
          isLoading={serviceRequestsQuery.isLoading || providersQuery.isLoading || propertiesQuery.isLoading}
          searchPlaceholder="Search service requests"
          getSearchText={(row) => `${providerName(row.provider_id)} ${propertyName(row.property_id)} ${row.request_type} ${row.provider_email} `}
          emptyTitle="No other service requests"
          emptyDescription="Provider service requests will appear here."
        />
      </section>
    </>
  );
}
