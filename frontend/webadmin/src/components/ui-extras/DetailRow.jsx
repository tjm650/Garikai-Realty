export default function DetailRow({ label, children, className }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[13px] text-foreground">{children ?? "—"}</dd>
    </div>
  );
}