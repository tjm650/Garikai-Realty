"use client";

import Link from "next/link";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listCampaigns, listCampaignHistory, listMarketingPackages } from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { formatDate, formatDateTime } from "@/lib/format";


export default function CampaignHistoryPage() {
  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });
  const historyQuery = useAsyncData({ queryKey: ["campaign-history"], queryFn: listCampaignHistory });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const campaigns = campaignsQuery.data || [];
  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const packages = packagesQuery.data || [];

  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const propertyName = (id) => properties.find((p) => p.id === id)?.name || "—";
  const campaignName = (id) => campaigns.find((c) => c.id === id)?.campaign_name || "—";

  const completed = campaigns.filter((campaign) => ["completed", "cancelled"].includes(campaign.status));

  const columns = [
    {
      key: "campaign_name",
      header: "Campaign",
      render: (row) => (
        <Link href={`/marketing/campaigns/${row.id}`} className="font-medium text-primary hover:underline">
          {row.campaign_name}
        </Link>
      ),
    },
    { key: "provider_id", header: "Provider", sortValue: (row) => providerName(row.provider_id), render: (row) => providerName(row.provider_id) },
    { key: "property_id", header: "Intended property", sortValue: (row) => propertyName(row.property_id), render: (row) => propertyName(row.property_id) },
    {
      key: "package_id",
      header: "Membership package",
      render: (row) => packages.find((p) => p.id === row.package_id)?.package_name || "—",
    },
    {
      key: "period",
      header: "Campaign period",
      sortValue: (row) => row.starts_at || "",
      render: (row) => (
        <span className="whitespace-nowrap text-[12px]">
          {row.starts_at ? formatDate(row.starts_at) : "—"} – {row.ends_at ? formatDate(row.ends_at) : "—"}
        </span>
      ),
    },
    {
      key: "channels",
      header: "Channels",
      render: (row) => (Array.isArray(row.channels) && row.channels.length ? row.channels.join(", ") : "—"),
    },
    { key: "status", header: "Completion status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/marketing/campaigns/${row.id}`}>Review</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Campaign History"
        description="Completed and cancelled marketing campaigns, with the recorded status change history."
      />

      <DataTable
        columns={columns}
        rows={completed}
        isLoading={campaignsQuery.isLoading || providersQuery.isLoading || propertiesQuery.isLoading}
        searchPlaceholder="Search historical campaigns"
        getSearchText={(row) => `${row.campaign_name} ${providerName(row.provider_id)} ${propertyName(row.property_id)}`}
        emptyTitle="No completed campaigns yet"
        emptyDescription="Campaigns appear here once they are marked completed or cancelled."
      />

      <div className="mt-6">
        <h3 className="mb-2 font-heading text-sm font-semibold">Recorded status changes</h3>
        <p className="mb-3 text-[12px] text-muted-foreground">
          Only status changes actually recorded by the console are listed. History is never inferred.
        </p>
        <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                {["Campaign", "Previous status", "New status", "Changed by", "Notes", "Recorded"].map((label) => (
                  <TableHead key={label} className="whitespace-nowrap text-[11px] uppercase tracking-wide">{label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(historyQuery.data || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-[13px] text-muted-foreground">
                    No campaign status changes have been recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                historyQuery.data.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-[13px] font-medium">{campaignName(entry.campaign_id)}</TableCell>
                    <TableCell className="text-[13px] capitalize">{entry.previous_status || "—"}</TableCell>
                    <TableCell className="text-[13px] capitalize">{entry.new_status}</TableCell>
                    <TableCell className="text-[13px]">{entry.changed_by || "—"}</TableCell>
                    <TableCell className="max-w-xs truncate text-[13px] text-muted-foreground">{entry.change_notes || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap text-[13px]">{formatDateTime(entry.created_date)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}