import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { PERIODS, RECORD_STATUSES } from "@/services/memberships";
import { providerDisplayName } from "@/services/providers";
import { humanize } from "@/components/ui-extras/StatusBadge";

const num = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

export default function MembershipRecordForm({ initial, providers = [], packages = [], onSubmit, submitting }) {
  const [values, setValues] = useState({
    provider_id: "",
    package_id: "",
    status: "pending_payment",
    package_period: "monthly",
    currency_type: "USD",
    package_price: "",
    vat: 0,
    discount: 0,
    discount_reason: "",
    total_price: "",
    what_you_are_paying_for: "",
    starts_at: "",
    expires_at: "",
    ...(initial || {}),
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.provider_id) return setError("Select the provider this membership record belongs to.");
    if (!values.package_id) return setError("Select the membership package.");
    const total = values.total_price === "" ? Number(values.package_price || 0) + Number(values.vat || 0) - Number(values.discount || 0) : Number(values.total_price);
    await onSubmit({
      ...values,
      package_price: num(values.package_price) ?? 0,
      vat: num(values.vat) ?? 0,
      discount: num(values.discount) ?? 0,
      total_price: total,
      discount_reason: values.discount_reason || null,
      what_you_are_paying_for: values.what_you_are_paying_for || "",
      starts_at: values.starts_at ? new Date(values.starts_at).toISOString() : null,
      expires_at: values.expires_at ? new Date(values.expires_at).toISOString() : null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Provider" required>
          <Select value={values.provider_id || "none"} onValueChange={(v) => set("provider_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select provider</SelectItem>
              {providers.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>{providerDisplayName(provider)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Package" required>
          <Select value={values.package_id || "none"} onValueChange={(v) => set("package_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="Select package" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select package</SelectItem>
              {packages.map((pkg) => (
                <SelectItem key={pkg.id} value={pkg.id}>{pkg.package_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Period">
          <Select value={values.package_period} onValueChange={(v) => set("package_period", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PERIODS.map((period) => (
                <SelectItem key={period} value={period} className="capitalize">{period}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Record status" hint="Status is recorded by the platform's membership process.">
          <Select value={values.status} onValueChange={(v) => set("status", v)} disabled={Boolean(initial)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {RECORD_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>{humanize(status)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Currency">
          <Select value={values.currency_type} onValueChange={(v) => set("currency_type", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="ZWG">ZWG</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Package price"><Input type="number" min="0" step="0.01" value={values.package_price ?? ""} onChange={(e) => set("package_price", e.target.value)} /></Field>
        <Field label="VAT"><Input type="number" min="0" step="0.01" value={values.vat ?? ""} onChange={(e) => set("vat", e.target.value)} /></Field>
        <Field label="Discount"><Input type="number" min="0" step="0.01" value={values.discount ?? ""} onChange={(e) => set("discount", e.target.value)} /></Field>
        <Field label="Discount reason"><Input value={values.discount_reason || ""} onChange={(e) => set("discount_reason", e.target.value)} /></Field>
        <Field label="Total price" hint="Leave blank to calculate from price, VAT and discount."><Input type="number" min="0" step="0.01" value={values.total_price ?? ""} onChange={(e) => set("total_price", e.target.value)} /></Field>
        <Field label="Starts on"><Input type="date" value={values.starts_at ? String(values.starts_at).slice(0, 10) : ""} onChange={(e) => set("starts_at", e.target.value)} /></Field>
        <Field label="Expires on"><Input type="date" value={values.expires_at ? String(values.expires_at).slice(0, 10) : ""} onChange={(e) => set("expires_at", e.target.value)} /></Field>
      </div>
      <Field label="What the provider is paying for">
        <Input value={values.what_you_are_paying_for || ""} onChange={(e) => set("what_you_are_paying_for", e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save record
        </Button>
      </div>
    </form>
  );
}