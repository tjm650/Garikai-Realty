import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { SectionCard } from "@/components/dashboard/DashboardCards";

export function ActivityPanel({ items }) {
  return (
    <SectionCard title="Recent activity" description="Latest authorised operational updates">
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-foreground">{item.text}</p>
              <p className="text-[11px] text-muted-foreground">{item.meta}</p>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

export function PendingTasks({ tasks }) {
  return (
    <SectionCard title="Pending tasks" description="Records waiting on the Admin team">
      <ul className="space-y-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <Link
              href={task.to}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-accent/50"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <div>
                  <p className="text-[13px] font-medium text-foreground">{task.label}</p>
                  <p className="text-[11px] text-muted-foreground">{task.detail}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}