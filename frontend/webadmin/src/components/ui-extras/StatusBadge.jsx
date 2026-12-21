import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-muted text-muted-foreground border-border",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-primary/10 text-primary border-primary/25",
  brand: "bg-brand-cyan text-brand-navy border-brand-navy/15",
};

const STATUS_TONES = {
  verified: "success",
  successful: "success",
  active: "success",
  completed: "success",
  delivered: "success",
  unverified: "warning",
  pending: "warning",
  in_progress: "info",
  scheduled: "info",
  sent: "info",
  draft: "neutral",
  paused: "neutral",
  inactive: "neutral",
  expired: "neutral",
  cancelled: "danger",
  failed: "danger",
  withdrawn: "danger",
  pending_payment: "warning",
};

const LABELS = {
  pending_payment: "Pending payment",
  in_progress: "In progress",
  customer_service: "Customer Service",
  student_premium_membership: "Student Premium Membership",
  provider_membership: "Provider Membership",
  premium_marketing_membership: "Premium Marketing Membership",
  business_partnership: "Business Partnerships",
  other_platform_service: "Other Platform Services",
};

export function humanize(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (LABELS[value]) return LABELS[value];
  const text = String(value).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function StatusBadge({ value, tone, label, className }) {
  const resolved = tone || STATUS_TONES[value] || "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        TONES[resolved],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label || humanize(value)}
    </span>
  );
}