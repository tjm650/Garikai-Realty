"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge, { humanize } from "@/components/ui-extras/StatusBadge";
import CampaignForm from "@/components/marketing/CampaignForm";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listCampaigns, listMarketingRequests, listMarketingPackages, createCampaign, CAMPAIGN_STATUSES } from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate } from "@/lib/format";


export default function CampaignsPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [status, setStatus] = useState("live");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const requestsQuery = useAsyncData({ queryKey: ["marketing-requests"], queryFn: listMarketingRequests });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const propertyName = (id) => properties.find((p) => p.id === id)?.name || "—";

  const rows = (campaignsQuery.data || []).filter((campaign) => {
    if (status === "live") return ["draft", "scheduled", "active", "paused"].includes(campaign.status);
    if (status === "all") return true;
    return campaign.status === status;
  });

  const handleCreate = async (values) => {
    setSaving(true);
    try {
      const created = await createCampaign(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Created campaign",
        module: "Marketing",
        recordRef: values.campaign_name,
      });
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Campaign created.");
      setCreating(false);
      return created;
    } catch (error) {
      toast.error(error?.message || "The campaign could not be created.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "campaign_name",
      header: "Campaign",
      render: (row) => (
        <div>
          <Link href={`/marketing/campaigns/${row.id}`} className="font-medium text-primary hover:underline">
            {row.campaign_name}
          </Link>
          <p className="text-[11px] text-muted-foreground">{propertyName(row.property_id)}</p>
        </div>
      ),
    },
    {
      key: "provider_id",
      header: "Provider",
      sortValue: (row) => providerName(row.provider_id),
      render: (row) => providerName(row.provider_id),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "progress",
      header: "Progress",
      sortValue: (row) => Number(row.progress) || 0,
      render: (row) => (
        <div className="flex w-32 items-center gap-2">
          <Progress value={Number(row.progress) || 0} className="h-1.5" />
          <span className="text-[11px] tabular-nums text-muted-foreground">{row.progress || 0}%</span>
        </div>
      ),
    },
    {
      key: "starts_at",
      header: "Period",
      sortValue: (row) => row.starts_at || "",
      render: (row) => (
        <span className="whitespace-nowrap text-[12px]">
          {row.starts_at ? formatDate(row.starts_at) : "—"} – {row.ends_at ? formatDate(row.ends_at) : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/marketing/campaigns/${row.id}`}>Open</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Active Campaigns"
        description="Marketing work delivered by the Admin team for providers' intended properties."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> New Campaign
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={campaignsQuery.isLoading || providersQuery.isLoading || propertiesQuery.isLoading}
        searchPlaceholder="Search campaigns"
        getSearchText={(row) => `${row.campaign_name} ${providerName(row.provider_id)} ${propertyName(row.property_id)}`}
        filters={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="live">Live campaigns</SelectItem>
              <SelectItem value="all">All campaigns</SelectItem>
              {CAMPAIGN_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyTitle="No campaigns match this filter"
        emptyDescription="Create a campaign for a provider's intended property."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>New Campaign</Button>}
      />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New marketing campaign</DialogTitle>
            <DialogDescription>Link the campaign to the provider and the property being marketed.</DialogDescription>
          </DialogHeader>
          <CampaignForm
            providers={providers}
            properties={properties}
            requests={requestsQuery.data || []}
            packages={packagesQuery.data || []}
            onSubmit={handleCreate}
            submitting={saving}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}