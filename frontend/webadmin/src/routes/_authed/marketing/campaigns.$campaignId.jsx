"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { FileText, Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import DetailRow from "@/components/ui-extras/DetailRow";
import EmptyState from "@/components/ui-extras/EmptyState";
import CampaignForm from "@/components/marketing/CampaignForm";
import PerformanceEntryForm from "@/components/marketing/PerformanceEntryForm";
import ReportForm from "@/components/marketing/ReportForm";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  getCampaign,
  updateCampaign,
  listCampaignHistoryByCampaign,
  listPerformanceByCampaign,
  createPerformance,
  listMarketingRequests,
  listMarketingPackages,
  createReport,
  METRIC_KEYS,
} from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { humanize } from "@/components/ui-extras/StatusBadge";


export default function CampaignDetailPage() {
  const { campaignId } = useParams();
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recording, setRecording] = useState(false);
  const [savingMetric, setSavingMetric] = useState(false);
  const [creatingReport, setCreatingReport] = useState(false);
  const [savingReport, setSavingReport] = useState(false);

  const campaignQuery = useAsyncData({ queryKey: ["campaign", campaignId], queryFn: () => getCampaign(campaignId) });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const requestsQuery = useAsyncData({ queryKey: ["marketing-requests"], queryFn: listMarketingRequests });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });
  const performanceQuery = useAsyncData({
    queryKey: ["performance", campaignId],
    queryFn: () => listPerformanceByCampaign(campaignId),
  });
  const historyQuery = useAsyncData({
    queryKey: ["campaign-history", campaignId],
    queryFn: () => listCampaignHistoryByCampaign(campaignId),
  });

  const campaign = campaignQuery.data;
  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const provider = providers.find((p) => p.id === campaign?.provider_id);
  const property = properties.find((p) => p.id === campaign?.property_id);
  const packageRecord = (packagesQuery.data || []).find((p) => p.id === campaign?.package_id);
  const performance = performanceQuery.data || [];

  const totals = METRIC_KEYS.reduce((acc, key) => {
    acc[key] = performance.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
    return acc;
  }, {});

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await updateCampaign(campaign.id, values, { previousStatus: campaign.status, adminName: session.displayName });
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Updated campaign",
        module: "Marketing",
        recordRef: campaign.campaign_name,
        details: values.status !== campaign.status ? `Status: ${campaign.status} → ${values.status}` : undefined,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] }),
        queryClient.invalidateQueries({ queryKey: ["campaigns"] }),
        queryClient.invalidateQueries({ queryKey: ["campaign-history"] }),
        queryClient.invalidateQueries({ queryKey: ["campaign-history", campaignId] }),
      ]);
      setEditing(false);
      toast.success("Campaign updated.");
    } catch (error) {
      toast.error(error?.message || "The campaign could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleMetric = async (values) => {
    setSavingMetric(true);
    try {
      await createPerformance({ ...values, campaign_id: campaignId, property_id: campaign.property_id });
      await queryClient.invalidateQueries({ queryKey: ["performance", campaignId] });
      setRecording(false);
      toast.success("Performance metrics recorded.");
    } catch (error) {
      toast.error(error?.message || "The metrics could not be recorded.");
    } finally {
      setSavingMetric(false);
    }
  };

  const handleReport = async (values) => {
    setSavingReport(true);
    try {
      const created = await createReport(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Generated performance report",
        module: "Marketing",
        recordRef: values.title,
      });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      setCreatingReport(false);
      toast.success("Report generated.");
      router.push(`/marketing/reports/${created.id}`);
    } catch (error) {
      toast.error(error?.message || "The report could not be generated.");
    } finally {
      setSavingReport(false);
    }
  };

  if (campaignQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (campaignQuery.isError || !campaign) {
    return (
      <EmptyState
        title="Campaign not available"
        description="The campaign may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/marketing/campaigns")}>Back to campaigns</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={campaign.campaign_name}
        description={`${provider ? providerDisplayName(provider) : "Provider"} · ${property?.name || "Property"}`}
        meta={<div className="mt-2"><StatusBadge value={campaign.status} /></div>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setRecording(true)}>
              <Plus className="mr-2 h-4 w-4" /> Record metrics
            </Button>
            <Button size="sm" onClick={() => setCreatingReport(true)}>
              <FileText className="mr-2 h-4 w-4" /> Create report
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Campaign details</h3>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <DetailRow label="Provider">
                <Link href={`/providers/${campaign.provider_id}`} className="text-primary hover:underline">
                  {provider ? providerDisplayName(provider) : "—"}
                </Link>
              </DetailRow>
              <DetailRow label="Intended property">
                <Link href={`/properties/${campaign.property_id}`} className="text-primary hover:underline">
                  {property?.name || "—"}
                </Link>
              </DetailRow>
              <DetailRow label="Membership package">{packageRecord?.package_name || "Not linked"}</DetailRow>
              <DetailRow label="Objective">{campaign.objectives}</DetailRow>
              <DetailRow label="Start date">{campaign.starts_at ? formatDate(campaign.starts_at) : null}</DetailRow>
              <DetailRow label="End date">{campaign.ends_at ? formatDate(campaign.ends_at) : null}</DetailRow>
              <DetailRow label="Budget">{formatMoney(campaign.budget_amount, campaign.currency_type || "USD")}</DetailRow>
              <DetailRow label="Channels">
                {Array.isArray(campaign.channels) && campaign.channels.length ? campaign.channels.join(", ") : null}
              </DetailRow>
              <DetailRow label="Progress">
                <div className="mt-1 flex items-center gap-2">
                  <Progress value={Number(campaign.progress) || 0} className="h-1.5 w-24" />
                  <span className="text-[11px]">{campaign.progress || 0}%</span>
                </div>
              </DetailRow>
            </dl>
            {campaign.campaign_description && (
              <p className="mt-3 rounded-md bg-muted/50 p-3 text-[13px] text-foreground">{campaign.campaign_description}</p>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Planned activities</p>
                <p className="mt-1 whitespace-pre-wrap text-[13px]">{campaign.planned_activities || "Not recorded"}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Actual activities</p>
                <p className="mt-1 whitespace-pre-wrap text-[13px]">{campaign.actual_activities || "Not recorded"}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold">Recorded performance</h3>
              <Button size="sm" variant="outline" onClick={() => setRecording(true)}>
                <Plus className="mr-2 h-3.5 w-3.5" /> Record metrics
              </Button>
            </div>
            {performance.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No performance metrics have been recorded for this campaign yet. Metrics are recorded by the Admin team and are never invented.
              </p>
            ) : (
              <div className="w-full overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="text-[11px] uppercase">Date</TableHead>
                      <TableHead className="text-[11px] uppercase">Source</TableHead>
                      {METRIC_KEYS.slice(0, 6).map((key) => (
                        <TableHead key={key} className="text-right text-[11px] uppercase">{humanize(key)}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {performance.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="whitespace-nowrap text-[12px]">{formatDate(row.metric_date)}</TableCell>
                        <TableCell className="text-[12px]">{row.source || "—"}</TableCell>
                        {METRIC_KEYS.slice(0, 6).map((key) => (
                          <TableCell key={key} className="text-right text-[12px] tabular-nums">{formatNumber(row[key])}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {performance.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {METRIC_KEYS.map((key) => (
                  <div key={key} className="rounded-md bg-muted/50 p-2">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{humanize(key)}</p>
                    <p className="font-heading text-sm font-bold">{formatNumber(totals[key])}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Status history</h3>
            {(historyQuery.data || []).length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No status changes recorded.</p>
            ) : (
              <ul className="space-y-3">
                {historyQuery.data.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-primary/30 pl-3">
                    <p className="text-[12px] font-medium capitalize">
                      {entry.previous_status ? `${entry.previous_status} → ` : ""}{entry.new_status}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {entry.changed_by || "Admin team"} · {formatDateTime(entry.created_date)}
                    </p>
                    {entry.change_notes && <p className="mt-0.5 text-[11px] text-muted-foreground">{entry.change_notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-2 font-heading text-sm font-semibold">Related request</h3>
            {campaign.request_id ? (
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link href={`/marketing/requests/${campaign.request_id}`}>Open marketing request</Link>
              </Button>
            ) : (
              <p className="text-[13px] text-muted-foreground">This campaign is not linked to a marketing request.</p>
            )}
          </div>
        </div>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit campaign</DialogTitle>
          </DialogHeader>
          <CampaignForm
            initial={campaign}
            providers={providers}
            properties={properties}
            requests={requestsQuery.data || []}
            packages={packagesQuery.data || []}
            onSubmit={handleSave}
            submitting={saving}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={recording} onOpenChange={setRecording}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record performance metrics</DialogTitle>
            <DialogDescription>Enter only metrics the Admin team has actually collected for this campaign.</DialogDescription>
          </DialogHeader>
          <PerformanceEntryForm onSubmit={handleMetric} submitting={savingMetric} />
        </DialogContent>
      </Dialog>

      <Dialog open={creatingReport} onOpenChange={setCreatingReport}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate performance report</DialogTitle>
            <DialogDescription>The campaign, provider and property are pre-filled.</DialogDescription>
          </DialogHeader>
          <ReportForm
            providers={providers}
            properties={properties}
            campaigns={[campaign]}
            packages={packagesQuery.data || []}
            preparedBy={session.displayName}
            onSubmit={handleReport}
            submitting={savingReport}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}