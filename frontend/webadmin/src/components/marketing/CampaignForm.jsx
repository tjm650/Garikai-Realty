import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { CAMPAIGN_STATUSES, CAMPAIGN_CHANNELS } from "@/services/marketing";
import { providerDisplayName } from "@/services/providers";
import { humanize } from "@/components/ui-extras/StatusBadge";

const num = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

export default function CampaignForm({ initial, providers = [], properties = [], requests = [], packages = [], onSubmit, submitting }) {
  const [values, setValues] = useState({
    campaign_name: "",
    provider_id: "",
    property_id: "",
    request_id: "",
    package_id: "",
    campaign_description: "",
    objectives: "",
    channels: [],
    planned_activities: "",
    actual_activities: "",
    status: "draft",
    progress: 0,
    starts_at: "",
    ends_at: "",
    budget_amount: "",
    currency_type: "USD",
    notes: "",
    ...(initial || {}),
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const providerProperties = properties.filter((property) => !values.provider_id || property.provider_id === values.provider_id);
  const providerRequests = requests.filter((request) => !values.provider_id || request.provider_id === values.provider_id);

  const toggleChannel = (channel) => {
    setValues((prev) => ({
      ...prev,
      channels: prev.channels?.includes(channel)
        ? prev.channels.filter((c) => c !== channel)
        : [...(prev.channels || []), channel],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.campaign_name.trim()) return setError("Campaign name is required.");
    if (!values.provider_id) return setError("Select the provider being marketed.");
    if (!values.property_id) return setError("Select the property being marketed.");
    await onSubmit({
      ...values,
      request_id: values.request_id || null,
      package_id: values.package_id || null,
      campaign_description: values.campaign_description || null,
      objectives: values.objectives || null,
      planned_activities: values.planned_activities || null,
      actual_activities: values.actual_activities || null,
      progress: Number(values.progress) || 0,
      starts_at: values.starts_at || null,
      ends_at: values.ends_at || null,
      budget_amount: num(values.budget_amount),
      currency_type: values.currency_type || null,
      notes: values.notes || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <Field label="Campaign name" required>
        <Input value={values.campaign_name} onChange={(e) => set("campaign_name", e.target.value)} required />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Provider" required>
          <Select
            value={values.provider_id || "none"}
            onValueChange={(v) => {
              set("provider_id", v === "none" ? "" : v);
              set("property_id", "");
              set("request_id", "");
            }}
          >
            <SelectTrigger><SelectValue placeholder="Select provider" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select provider</SelectItem>
              {providers.map((provider) => (
                <SelectItem key={provider.id} value={provider.id}>{providerDisplayName(provider)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Intended property" required>
          <Select value={values.property_id || "none"} onValueChange={(v) => set("property_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="Select property" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select property</SelectItem>
              {providerProperties.map((property) => (
                <SelectItem key={property.id} value={property.id}>{property.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Marketing request" hint="Optional link to the request that started this campaign.">
          <Select value={values.request_id || "none"} onValueChange={(v) => set("request_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="No linked request" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No linked request</SelectItem>
              {providerRequests.map((request) => (
                <SelectItem key={request.id} value={request.id}>
                  {properties.find((p) => p.id === request.property_id)?.name || "Request"} · {request.status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Premium Marketing Membership package">
          <Select value={values.package_id || "none"} onValueChange={(v) => set("package_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="No package selected" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No package selected</SelectItem>
              {packages.map((pkg) => (
                <SelectItem key={pkg.id} value={pkg.id}>{pkg.package_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Objective">
        <Input value={values.objectives || ""} onChange={(e) => set("objectives", e.target.value)} placeholder="Fill available rooms before the next semester" />
      </Field>
      <Field label="Campaign description">
        <Textarea rows={2} value={values.campaign_description || ""} onChange={(e) => set("campaign_description", e.target.value)} />
      </Field>

      <Field label="Marketing channels">
        <div className="flex flex-wrap gap-2">
          {CAMPAIGN_CHANNELS.map((channel) => {
            const active = values.channels?.includes(channel);
            return (
              <button
                key={channel}
                type="button"
                onClick={() => toggleChannel(channel)}
                className={
                  active
                    ? "rounded-full border border-primary bg-primary/10 px-3 py-1 text-[12px] font-medium text-primary"
                    : "rounded-full border border-border px-3 py-1 text-[12px] text-muted-foreground hover:bg-accent"
                }
              >
                {channel}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Planned activities">
          <Textarea rows={2} value={values.planned_activities || ""} onChange={(e) => set("planned_activities", e.target.value)} />
        </Field>
        <Field label="Actual activities">
          <Textarea rows={2} value={values.actual_activities || ""} onChange={(e) => set("actual_activities", e.target.value)} />
        </Field>
        <Field label="Status">
          <Select value={values.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CAMPAIGN_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Progress (%)">
          <Input type="number" min="0" max="100" value={values.progress ?? 0} onChange={(e) => set("progress", e.target.value)} />
        </Field>
        <Field label="Start date"><Input type="date" value={values.starts_at || ""} onChange={(e) => set("starts_at", e.target.value)} /></Field>
        <Field label="End date"><Input type="date" value={values.ends_at || ""} onChange={(e) => set("ends_at", e.target.value)} /></Field>
        <Field label="Budget amount"><Input type="number" min="0" step="0.01" value={values.budget_amount ?? ""} onChange={(e) => set("budget_amount", e.target.value)} /></Field>
        <Field label="Budget currency">
          <Select value={values.currency_type || "USD"} onValueChange={(v) => set("currency_type", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="ZWG">ZWG</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Internal notes">
        <Textarea rows={2} value={values.notes || ""} onChange={(e) => set("notes", e.target.value)} />
      </Field>

      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save campaign
        </Button>
      </div>
    </form>
  );
}