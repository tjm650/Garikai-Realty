"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { CheckCircle2, Loader2, Mail, Printer } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import EmptyState from "@/components/ui-extras/EmptyState";
import PerformanceReportPreview from "@/components/marketing/PerformanceReportPreview";
import EmailComposer from "@/components/email/EmailComposer";
import { Button } from "@/components/ui/button";
import {
  getReport,
  updateReport,
  listPerformanceByCampaign,
  listMarketingPackages,
  listCampaigns,
  METRIC_KEYS,
} from "@/services/marketing";
import { listProviders } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate } from "@/lib/format";


export default function ReportDetailPage() {
  const { reportId } = useParams();
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [composing, setComposing] = useState(false);
  const [finalising, setFinalising] = useState(false);

  const reportQuery = useAsyncData({ queryKey: ["report", reportId], queryFn: () => getReport(reportId) });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const report = reportQuery.data;
  const performanceQuery = useAsyncData({
    queryKey: ["performance", report?.campaign_id],
    queryFn: () => listPerformanceByCampaign(report.campaign_id),
    enabled: Boolean(report?.campaign_id),
  });

  const provider = (providersQuery.data || []).find((p) => p.id === report?.provider_id);
  const property = (propertiesQuery.data || []).find((p) => p.id === report?.property_id);
  const campaign = (campaignsQuery.data || []).find((c) => c.id === report?.campaign_id);
  const packageRecord = (packagesQuery.data || []).find((p) => p.id === report?.package_id);

  const inPeriod = (report?.campaign_id ? performanceQuery.data || [] : []).filter((row) => {
    if (report.period_start && row.metric_date < report.period_start) return false;
    if (report.period_end && row.metric_date > report.period_end) return false;
    return true;
  });

  const totals = METRIC_KEYS.reduce((acc, key) => {
    acc[key] = inPeriod.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
    return acc;
  }, {});

  const handleFinalise = async () => {
    setFinalising(true);
    try {
      await updateReport(report.id, { status: "final" });
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Marked report final",
        module: "Marketing",
        recordRef: report.title,
      });
      await queryClient.invalidateQueries({ queryKey: ["report", reportId] });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success("Report marked as final.");
    } catch (error) {
      toast.error(error?.message || "The report could not be updated.");
    } finally {
      setFinalising(false);
    }
  };

  const handleEmailed = async () => {
    await updateReport(report.id, { emailed_at: new Date().toISOString() });
    await queryClient.invalidateQueries({ queryKey: ["report", reportId] });
    await queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  if (reportQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (reportQuery.isError || !report) {
    return (
      <EmptyState
        title="Report not available"
        description="The report may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/marketing/reports")}>Back to reports</Button>}
      />
    );
  }

  const defaultEmailBody = `Dear ${provider?.contact_name || provider?.business_name || "Provider"},

Please find below the marketing performance summary for ${property?.name || "your property"}${report.period_start || report.period_end ? ` for the period ${report.period_start ? formatDate(report.period_start) : "start"} to ${report.period_end ? formatDate(report.period_end) : "date"}` : ""}.

${report.activities ? `Marketing activities delivered:\n${report.activities}\n\n` : ""}${report.observations ? `Results and observations:\n${report.observations}\n\n` : ""}A printable copy of the full report is available on request.

Kind regards,
${session.displayName}
Garikai Realty Admin team`;

  return (
    <>
      <PageHeader
        title={report.title}
        description={`${provider?.business_name || provider?.contact_name || "Provider"} · ${property?.name || "Property"}`}
        meta={<div className="mt-2"><StatusBadge value={report.status} /></div>}
        actions={
          <>
            {report.status !== "final" && (
              <Button variant="outline" size="sm" onClick={handleFinalise} disabled={finalising}>
                {finalising ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                Mark final
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
            <Button size="sm" onClick={() => setComposing(true)} disabled={!provider?.email}>
              <Mail className="mr-2 h-4 w-4" /> Email provider
            </Button>
          </>
        }
      />

      {!provider?.email && (
        <p className="mb-4 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-[12px] text-warning">
          This provider has no saved email address, so the report cannot be emailed until one is added to the provider record.
        </p>
      )}

      <PerformanceReportPreview
        report={report}
        provider={provider}
        property={property}
        campaign={campaign}
        packageRecord={packageRecord}
        totals={totals}
        entryCount={inPeriod.length}
      />

      <EmailComposer
        open={composing}
        onOpenChange={setComposing}
        recipientName={provider?.business_name || provider?.contact_name}
        recipientEmail={provider?.email || ""}
        defaultSubject={`${property?.name || "Property"} — marketing performance report`}
        defaultBody={defaultEmailBody}
        relatedType="performance_report"
        relatedId={report.id}
        onSent={handleEmailed}
      />
    </>
  );
}