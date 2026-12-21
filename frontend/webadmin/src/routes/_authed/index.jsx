"use client";

import { useState } from "react";
import { useAsyncData } from "@/hooks/use-async-data";
import { Building2, CheckCircle2, CreditCard, Handshake, Loader2, Megaphone, Receipt, ShieldQuestion, Users } from "lucide-react";
import PageHeader from "@/components/ui-extras/PageHeader";
import KpiCard from "@/components/ui-extras/KpiCard";
import { SectionCard, FinancialSummary } from "@/components/dashboard/DashboardCards";
import { AdditionsChart, RequestsChart } from "@/components/dashboard/TrendCharts";
import { ActivityPanel, PendingTasks } from "@/components/dashboard/ActivityPanels";
import { getDashboardData } from "@/services/dashboard";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export default function DashboardPage() {
  const [range, setRange] = useState("30");
  const session = useAdminSession();
  const { data, isLoading, isError, refetch, isFetching } = useAsyncData({
    queryKey: ["dashboard", session.role],
    queryFn: () => getDashboardData({ includePartnerships: ["executive", "customer_service", "operational"].includes(session.role) }),
    enabled: !session.loading && Boolean(session.admin),
  });

  const kpis = data?.kpis;
  // 30 days → the two most recent months; 90 days → the full six-month window.
  const trend = range === "30" ? data?.trend?.slice(-2) : data?.trend;

  return (
    <>
      <PageHeader
        title="Operations overview"
        description="Provider, property, membership, marketing and platform transaction activity."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border bg-card p-0.5">
              {[
                { key: "30", label: "30 days" },
                { key: "90", label: "90 days" },
              ].map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setRange(option.key)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
                    range === option.key
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : null}
              Refresh
            </Button>
          </div>
        }
      />

      {isLoading && (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading dashboard" />
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="font-heading text-sm font-semibold text-foreground">The dashboard could not be loaded</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Check your connection and try again.</p>
          <Button className="mt-4" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <KpiCard label="Total Providers" value={kpis.providersTotal} sub={`${kpis.providersAdded30} added in the last 30 days`} icon={Users} />
            <KpiCard label="Verified Providers" value={kpis.providersVerified} sub="Manual verification completed" icon={CheckCircle2} tone="success" />
            <KpiCard label="Unverified Providers" value={kpis.providersUnverified} sub="Awaiting review" icon={ShieldQuestion} tone="warning" />
            <KpiCard label="Total Properties" value={kpis.propertiesTotal} sub={`${kpis.propertiesAdded30} added in the last 30 days`} icon={Building2} />
            <KpiCard label="Verified Properties" value={kpis.propertiesVerified} sub="Reviewed by the Admin team" icon={CheckCircle2} tone="success" />
            <KpiCard label="Active Memberships" value={kpis.activeMemberships} sub="Provider membership records" icon={CreditCard} />
            <KpiCard label="Marketing Requests" value={kpis.marketingRequests} sub={`${kpis.pendingRequests} awaiting attention`} icon={Megaphone} tone="warning" />
            <KpiCard label="Active Campaigns" value={kpis.activeCampaigns} sub="Marketing work in progress" icon={Megaphone} />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SectionCard
                title="Provider and property additions"
                description="New records created by the Admin team"
                action={
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-chart-1" /> Providers
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-chart-2" /> Properties
                    </span>
                  </div>
                }
              >
                <AdditionsChart data={trend} />
              </SectionCard>
            </div>

            <SectionCard title="Platform transaction outcomes" description="USD and ZWG are reported separately">
              <FinancialSummary usd={data.financial.usd} zwg={data.financial.zwg} />
            </SectionCard>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SectionCard title="Marketing activity" description="Requests received and campaigns created">
                <RequestsChart data={data.marketingTrend} />
              </SectionCard>
            </div>
            <PendingTasks tasks={data.tasks} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <ActivityPanel
              items={data.recent.map((item) => ({
                id: item.id,
                text: item.text,
                meta: `${item.meta} · ${formatDateTime(item.date)}`,
              }))}
            />
            <SectionCard title="Business partnerships" description="Active partnership records">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-brand-cyan/40 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-card">
                  <Handshake className="h-5 w-5 text-brand-navy" />
                </span>
                <div>
                  <p className="font-heading text-lg font-bold text-foreground">{kpis.partnerships} active partnerships</p>
                  <p className="text-[12px] text-muted-foreground">Participants are managed per partnership record</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-lg border border-border p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                  <Receipt className="h-5 w-5 text-primary" />
                </span>
                <div>
                  <p className="font-heading text-lg font-bold text-foreground">
                    {kpis.successfulTransactions + kpis.failedTransactions} platform transactions
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {kpis.successfulTransactions} successful · {kpis.failedTransactions} failed (both currencies)
                  </p>
                </div>
              </div>
            </SectionCard>
          </div>
        </>
      )}
    </>
  );
}