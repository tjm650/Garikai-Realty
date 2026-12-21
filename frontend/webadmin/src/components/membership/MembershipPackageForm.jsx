import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";

const EMPTY = {
  membership_type: "premium",
  package_name: "",
  package_description: "",
  what_you_are_paying_for: "",
  discount_reason: "",
  is_active: true,
  package_price_usd: "",
  package_price_zwg: "",
  vat_usd: "",
  vat_zwg: "",
  discount_usd: "",
  discount_zwg: "",
};

const num = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

export default function MembershipPackageForm({ initial, onSubmit, submitting }) {
  const [values, setValues] = useState({ ...EMPTY, ...(initial || {}) });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.package_name.trim()) return setError("Package name is required.");
    await onSubmit({
      ...values,
      package_description: values.package_description || "",
      what_you_are_paying_for: values.what_you_are_paying_for || "",
      discount_reason: values.discount_reason || null,
      package_price_usd: num(values.package_price_usd),
      package_price_zwg: num(values.package_price_zwg),
      vat_usd: num(values.vat_usd) ?? 0,
      vat_zwg: num(values.vat_zwg) ?? 0,
      discount_usd: num(values.discount_usd) ?? 0,
      discount_zwg: num(values.discount_zwg) ?? 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Package name" required>
          <Input value={values.package_name} onChange={(e) => set("package_name", e.target.value)} required />
        </Field>
        <Field label="Membership type">
          <Select value={values.membership_type} onValueChange={(v) => set("membership_type", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Package description">
        <Textarea rows={2} value={values.package_description || ""} onChange={(e) => set("package_description", e.target.value)} />
      </Field>
      <Field label="What the provider is paying for">
        <Textarea rows={2} value={values.what_you_are_paying_for || ""} onChange={(e) => set("what_you_are_paying_for", e.target.value)} />
      </Field>

      <div className="rounded-lg border border-border p-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-brand-navy">USD amounts</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Price (USD)"><Input type="number" min="0" step="0.01" value={values.package_price_usd ?? ""} onChange={(e) => set("package_price_usd", e.target.value)} /></Field>
          <Field label="VAT (USD)"><Input type="number" min="0" step="0.01" value={values.vat_usd ?? ""} onChange={(e) => set("vat_usd", e.target.value)} /></Field>
          <Field label="Discount (USD)"><Input type="number" min="0" step="0.01" value={values.discount_usd ?? ""} onChange={(e) => set("discount_usd", e.target.value)} /></Field>
        </div>
      </div>

      <div className="rounded-lg border border-border p-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-brand-slate">ZWG amounts</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Price (ZWG)"><Input type="number" min="0" step="0.01" value={values.package_price_zwg ?? ""} onChange={(e) => set("package_price_zwg", e.target.value)} /></Field>
          <Field label="VAT (ZWG)"><Input type="number" min="0" step="0.01" value={values.vat_zwg ?? ""} onChange={(e) => set("vat_zwg", e.target.value)} /></Field>
          <Field label="Discount (ZWG)"><Input type="number" min="0" step="0.01" value={values.discount_zwg ?? ""} onChange={(e) => set("discount_zwg", e.target.value)} /></Field>
        </div>
      </div>

      <Field label="Discount reason">
        <Input value={values.discount_reason || ""} onChange={(e) => set("discount_reason", e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-[13px]">
        <input
          type="checkbox"
          checked={values.is_active !== false}
          onChange={(e) => set("is_active", e.target.checked)}
          className="h-4 w-4 rounded border-input accent-primary"
        />
        Package is available
      </label>

      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save package
        </Button>
      </div>
    </form>
  );
}