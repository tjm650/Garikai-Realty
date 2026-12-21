"use client";

import { useState } from "react";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listAuditLogs } from "@/services/administration";
import { formatDateTime } from "@/lib/format";


const MODULES = [
  "Provider Management",
  "Property Management",
  "Membership",
  "Marketing",
  "Business Partnerships",
  "Administration",
];

export default function AdminActivityPage() {
  const [module, setModule] = useState("all");
  const auditQuery = useAsyncData({ queryKey: ["audit-logs"], queryFn: listAuditLogs });

  const rows = (auditQuery.data || []).filter((entry) => module === "all" || entry.module === module);

  const columns = [
    {
      key: "admin_name",
      header: "Administrator",
      render: (row) => (
        <div>
          <p className="font-medium text-foreground">{row.admin_name || "—"}</p>
          <p className="text-[11px] text-muted-foreground">{row.admin_email || ""}</p>
        </div>
      ),
    },
    { key: "action", header: "Activity", render: (row) => row.action },
    { key: "module", header: "Module", render: (row) => row.module },
    { key: "record_ref", header: "Affected record", render: (row) => row.record_ref || "—" },
    {
      key: "details",
      header: "Action details",
      render: (row) => <span className="block max-w-sm text-[12px] text-muted-foreground">{row.details || "—"}</span>,
    },
    {
      key: "created_date",
      header: "Date and time",
      sortValue: (row) => row.created_date,
      render: (row) => <span className="whitespace-nowrap">{formatDateTime(row.created_date)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Admin Activity / Audit Records"
        description="Administrative actions recorded by the console. Audit history is never fabricated; only actions performed here are listed."
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={auditQuery.isLoading}
        searchPlaceholder="Search activity"
        getSearchText={(row) => `${row.admin_name} ${row.action} ${row.module} ${row.record_ref}`}
        filters={
          <Select value={module} onValueChange={setModule}>
            <SelectTrigger className="h-9 w-[220px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modules</SelectItem>
              {MODULES.map((option) => (
                <SelectItem key={option} value={option}>{option}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyTitle="No audit records yet"
        emptyDescription="Actions performed in the administration console will be recorded here."
      />
    </>
  );
}