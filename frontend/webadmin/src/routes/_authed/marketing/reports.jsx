"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import ReportForm from "@/components/marketing/ReportForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listReports, createReport, listCampaigns, listMarketingPackages } from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate } from "@/lib/format";


export default function ReportsPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const reportsQuery = useAsyncData({ queryKey: ["reports"], queryFn: listReports });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });

  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const providerName = (id) => {
    const provider = providers.find((p) => p.id === id);
    return provider ? providerDisplayName(provider) : "—";
  };
  const propertyName = (id) => properties.find((p) => p.id === id)?.name || "—";

  const handleCreate = async (values) => {
    setSaving(true);
    try {
      await createReport(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Generated performance report",
        module: "Marketing",
        recordRef: values.title,
      });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      setCreating(false);
      toast.success("Report generated.");
    } catch (error) {
      toast.error(error?.message || "The report could not be generated.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Report",
      render: (row) => (
        <Link href={`/marketing/reports/${row.id}`} className="font-medium text-primary hover:underline">
          {row.title}
        </Link>
      ),
    },
    { key: "provider_id", header: "Provider", sortValue: (row) => providerName(row.provider_id), render: (row) => providerName(row.provider_id) },
    { key: "property_id", header: "Property", sortValue: (row) => propertyName(row.property_id), render: (row) => propertyName(row.property_id) },
    {
      key: "period",
      header: "Reporting period",
      sortValue: (row) => row.period_end || "",
      render: (row) => (
        <span className="whitespace-nowrap text-[12px]">
          {row.period_start ? formatDate(row.period_start) : "—"} – {row.period_end ? formatDate(row.period_end) : "—"}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "emailed_at", header: "Emailed", render: (row) => (row.emailed_at ? formatDate(row.emailed_at) : "Not sent") },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/marketing/reports/${row.id}`}>Open</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Property Performance Reports"
        description="Reports on the marketing performance of marketed properties, prepared for the relevant provider."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Generate Report
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={reportsQuery.data || []}
        isLoading={reportsQuery.isLoading || providersQuery.isLoading || propertiesQuery.isLoading}
        searchPlaceholder="Search reports"
        getSearchText={(row) => `${row.title} ${providerName(row.provider_id)} ${propertyName(row.property_id)}`}
        emptyTitle="No performance reports yet"
        emptyDescription="Generate a report for a marketed property to preview, print and email it."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>Generate Report</Button>}
      />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate performance report</DialogTitle>
            <DialogDescription>
              Reports use only recorded campaign and performance data. Missing metrics are shown as not available.
            </DialogDescription>
          </DialogHeader>
          <ReportForm
            providers={providers}
            properties={properties}
            campaigns={campaignsQuery.data || []}
            packages={packagesQuery.data || []}
            preparedBy={session.displayName}
            onSubmit={handleCreate}
            submitting={saving}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}