import { Label } from "@/components/ui/label";

export default function Field({ label, hint, required, children, className }) {
  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <Label>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}