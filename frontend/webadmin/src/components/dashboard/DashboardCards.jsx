import { cn } from "@/lib/utils";

export function SectionCard({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn("rounded-xl border border-border bg-card shadow-sm", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h3 className="font-heading text-sm font-semibold text-foreground">{title}</h3>
          {description && <p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function FinancialSummary({ usd, zwg }) {
  const rows = (block) => (
    <>
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] font-medium text-muted-foreground">Successful</span>
        <span className="font-heading text-lg font-bold text-success">
          {block.successfulAmount}
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] font-medium text-muted-foreground">Failed</span>
        <span className="font-heading text-lg font-bold text-destructive">{block.failedAmount}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-2 text-[12px] text-muted-foreground">
        <span>{block.successfulCount} successful</span>
        <span className="text-right">{block.failedCount} failed</span>
      </div>
    </>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-brand-cyan/40 p-4">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-brand-navy">
          United States Dollar — USD
        </p>
        <div className="space-y-1.5">{rows(usd)}</div>
      </div>
      <div className="rounded-lg border border-border bg-muted/60 p-4">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
          Zimbabwe Gold — ZWG
        </p>
        <div className="space-y-1.5">{rows(zwg)}</div>
      </div>
    </div>
  );
}