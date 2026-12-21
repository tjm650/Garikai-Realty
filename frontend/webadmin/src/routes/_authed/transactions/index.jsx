"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge, { humanize } from "@/components/ui-extras/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { listTransactions, summarise, SERVICE_TYPES, PAYMENT_STATUSES } from "@/services/transactions";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";


function SummaryTile({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 font-heading text-xl font-bold ${tone || "text-foreground"}`}>{value}</p>
    </div>
  );
}

export default function TransactionsPage() {
  const [status, setStatus] = useState("all");
  const [currency, setCurrency] = useState("all");
  const [serviceType, setServiceType] = useState("all");

  const transactionsQuery = useAsyncData({ queryKey: ["transactions"], queryFn: listTransactions });
  const all = transactionsQuery.data || [];
  const summary = summarise(all);

  const rows = all.filter((row) => {
    if (status !== "all" && row.status !== status) return false;
    if (currency !== "all" && row.currency !== currency) return false;
    if (serviceType !== "all" && row.service_type !== serviceType) return false;
    return true;
  });

  const columns = [
    {
      key: "transaction_number",
      header: "Reference",
      render: (row) => (
        <div>
          <Link href={`/transactions/${row.id}`} className="font-medium text-primary hover:underline">
            {row.transaction_number || row.id.slice(0, 8).toUpperCase()}
          </Link>
          <p className="text-[11px] text-muted-foreground">{row.provider_reference || "No Paynow reference"}</p>
        </div>
      ),
    },
    {
      key: "customer_name",
      header: "Customer",
      render: (row) => (
        <div>
          <p>{row.customer_name || "—"}</p>
          <p className="text-[11px] text-muted-foreground">{row.customer_type || ""}</p>
        </div>
      ),
    },
    {
      key: "service_type",
      header: "Service",
      sortValue: (row) => row.service_type || "",
      render: (row) => humanize(row.service_type),
    },
    {
      key: "amount",
      header: "Amount",
      sortValue: (row) => Number(row.amount) || 0,
      render: (row) => <span className="tabular-nums">{formatMoney(row.amount, row.currency)}</span>,
    },
    { key: "currency", header: "Currency", render: (row) => row.currency },
    { key: "payment_method", header: "Method", render: (row) => row.payment_method || "—" },
    {
      key: "paid_at",
      header: "Transaction date",
      sortValue: (row) => row.paid_at || row.created_date,
      render: (row) => <span className="whitespace-nowrap">{formatDateTime(row.paid_at || row.created_date)}</span>,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/transactions/${row.id}`}>View</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="All Transactions"
        description="Recorded platform service payment outcomes from the trusted payment integration. USD and ZWG are reported separately; no payment can be changed from this console."
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryTile
          label="USD successful"
          value={`${formatMoney(summary.USD.successfulAmount, "USD")} · ${formatNumber(summary.USD.successfulCount)}`}
          tone="text-success"
        />
        <SummaryTile
          label="USD failed"
          value={`${formatMoney(summary.USD.failedAmount, "USD")} · ${formatNumber(summary.USD.failedCount)}`}
          tone="text-destructive"
        />
        <SummaryTile
          label="ZWG successful"
          value={`${formatMoney(summary.ZWG.successfulAmount, "ZWG")} · ${formatNumber(summary.ZWG.successfulCount)}`}
          tone="text-success"
        />
        <SummaryTile
          label="ZWG failed"
          value={`${formatMoney(summary.ZWG.failedAmount, "ZWG")} · ${formatNumber(summary.ZWG.failedCount)}`}
          tone="text-destructive"
        />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={transactionsQuery.isLoading}
        searchPlaceholder="Search by reference or customer"
        getSearchText={(row) => `${row.transaction_number} ${row.provider_reference} ${row.customer_name} ${row.service_type}`}
        filters={
          <>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-9 w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All outcomes</SelectItem>
                {PAYMENT_STATUSES.map((option) => (
                  <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger className="h-9 w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All currencies</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="ZWG">ZWG</SelectItem>
              </SelectContent>
            </Select>
            <Select value={serviceType} onValueChange={setServiceType}>
              <SelectTrigger className="h-9 w-[230px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All service types</SelectItem>
                {SERVICE_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        emptyTitle="No transactions match these filters"
        emptyDescription="Transaction outcomes appear here once the payment integration records them."
      />
    </>
  );
}