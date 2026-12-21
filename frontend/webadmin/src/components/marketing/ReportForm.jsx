import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { providerDisplayName } from "@/services/providers";
import { todayISO } from "@/lib/format";

export default function ReportForm({ providers = [], properties = [], campaigns = [], packages = [], onSubmit, submitting, preparedBy }) {
  const [values, setValues] = useState({
    title: "",
    provider_id: "",
    property_id: "",
    campaign_id: "",
    package_id: "",
    period_start: "",
    period_end: todayISO(),
    activities: "",
    observations: "",
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const providerProperties = properties.filter((property) => !values.provider_id || property.provider_id === values.provider_id);
  const propertyCampaigns = campaigns.filter((campaign) => !values.property_id || campaign.property_id === values.property_id);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.provider_id || !values.property_id) return setError("Select the provider and the marketed property.");
    const property = properties.find((p) => p.id === values.property_id);
    await onSubmit({
      ...values,
      title: values.title.trim() || `${property?.name || "Property"} marketing performance report`,
      campaign_id: values.campaign_id || null,
      package_id: values.package_id || null,
      period_start: values.period_start || null,
      period_end: values.period_end || null,
      activities: values.activities || null,
      observations: values.observations || null,
      prepared_by: preparedBy || null,
      status: "draft",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <Field label="Report title" hint="Leave blank to use the property name.">
        <Input value={values.title} onChange={(e) => set("title", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Provider" required>
          <Select
            value={values.provider_id || "none"}
            onValueChange={(v) => {
              set("provider_id", v === "none" ? "" : v);
              set("property_id", "");
              set("campaign_id", "");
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
        <Field label="Marketed property" required>
          <Select value={values.property_id || "none"} onValueChange={(v) => { set("property_id", v === "none" ? "" : v); set("campaign_id", ""); }}>
            <SelectTrigger><SelectValue placeholder="Select property" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select property</SelectItem>
              {providerProperties.map((property) => (
                <SelectItem key={property.id} value={property.id}>{property.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Campaign">
          <Select value={values.campaign_id || "none"} onValueChange={(v) => set("campaign_id", v === "none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder="No campaign selected" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No campaign selected</SelectItem>
              {propertyCampaigns.map((campaign) => (
                <SelectItem key={campaign.id} value={campaign.id}>{campaign.campaign_name}</SelectItem>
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
        <Field label="Reporting period from">
          <Input type="date" value={values.period_start} onChange={(e) => set("period_start", e.target.value)} />
        </Field>
        <Field label="Reporting period to">
          <Input type="date" value={values.period_end} onChange={(e) => set("period_end", e.target.value)} />
        </Field>
      </div>
      <Field label="Marketing activities delivered">
        <Textarea rows={3} value={values.activities} onChange={(e) => set("activities", e.target.value)} />
      </Field>
      <Field label="Results and observations">
        <Textarea rows={3} value={values.observations} onChange={(e) => set("observations", e.target.value)} />
      </Field>
      <div className="flex justify-end border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Generate report
        </Button>
      </div>
    </form>
  );
}