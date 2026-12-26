"use client";

import { useEffect, useState } from "react";
import { Activity, MessageCircle, MessagesSquare, UserPlus, UsersRound } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SectionCard } from "@/components/dashboard/DashboardCards";

const periods = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];
const metrics = [
  { key: "newUsers", label: "New WhatsApp Users", icon: UserPlus, tone: "text-chart-1" },
  { key: "returningUsers", label: "Returning WhatsApp Users", icon: UsersRound, tone: "text-chart-2" },
  { key: "activeUsers", label: "Active WhatsApp Users", icon: Activity, tone: "text-primary" },
  { key: "registeredUsers", label: "Registered Website Users", icon: UsersRound, tone: "text-chart-3" },
  { key: "conversations", label: "WhatsApp Conversations", icon: MessagesSquare, tone: "text-chart-3" },
  { key: "messages", label: "WhatsApp Messages", icon: MessageCircle, tone: "text-chart-4" },
];
const number = (value) => new Intl.NumberFormat().format(Number(value || 0));

export default function WhatsAppAnalytics() {
  const [period, setPeriod] = useState("daily");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetch(`/api/analytics/whatsapp?period=${period}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "WhatsApp analytics could not be loaded.");
        return payload;
      })
      .then((payload) => { if (active) setData(payload); })
      .catch((err) => { if (active) setError(err.message || "WhatsApp analytics could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period]);

  return (
    <section className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">WhatsApp analytics</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">Student and provider interactions tracked using SHA-256 phone hashes.</p>
        </div>
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          {periods.map((option) => (
            <button key={option.value} type="button" onClick={() => setPeriod(option.value)}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${period === option.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {error ? <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</div> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {metrics.map(({ key, label, icon: Icon, tone }) => (
          <div key={key} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
              <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
            </div>
            <p className="mt-3 font-heading text-2xl font-bold tabular-nums text-foreground">{loading ? "—" : number(data?.[key])}</p>
          </div>
        ))}
      </div>
      <SectionCard title="WhatsApp user activity" description="WhatsApp activity and website registrations across the selected time interval">
        {loading ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">Loading WhatsApp analytics…</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data?.series || []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12, color: "hsl(var(--foreground))" }} />
              <Bar dataKey="newUsers" name="New users" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="activeUsers" name="Active WhatsApp users" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="registeredUsers" name="Registered website users" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </SectionCard>
    </section>
  );
}
