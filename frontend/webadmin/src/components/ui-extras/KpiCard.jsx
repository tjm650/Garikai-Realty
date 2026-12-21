import { cn } from "@/lib/utils";

export default function KpiCard({ label, value, sub, icon: Icon, tone = "default" }) {
  const toneClass =
    tone === "warning"
      ? "text-warning"
      : tone === "success"
        ? "text-success"
        : tone === "danger"
          ? "text-destructive"
          : "text-primary";

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
            <Icon className={cn("h-4 w-4", toneClass)} />
          </span>
        )}
      </div>
      <p className="mt-3 font-heading text-[26px] font-bold leading-none tracking-tight text-foreground">
        {value}
      </p>
      {sub && <p className="mt-2 text-[12px] text-muted-foreground">{sub}</p>}
    </div>
  );
}