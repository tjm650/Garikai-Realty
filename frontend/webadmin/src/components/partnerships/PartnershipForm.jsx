import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { PARTNERSHIP_STATUSES } from "@/services/partnerships";
import { humanize } from "@/components/ui-extras/StatusBadge";

export default function PartnershipForm({ initial, onSubmit, submitting }) {
  const [values, setValues] = useState({
    partnership_name: "",
    organisation: "",
    contact_name: "",
    contact_email: "",
    partnership_type: "",
    status: "active",
    start_date: "",
    end_date: "",
    objectives: "",
    description: "",
    ...(initial || {}),
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.partnership_name.trim()) return setError("Partnership name is required.");
    if (values.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contact_email)) {
      return setError("Enter a valid contact email address.");
    }
    await onSubmit({
      ...values,
      organisation: values.organisation || null,
      contact_name: values.contact_name || null,
      contact_email: values.contact_email || null,
      partnership_type: values.partnership_type || null,
      start_date: values.start_date || null,
      end_date: values.end_date || null,
      objectives: values.objectives || null,
      description: values.description || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Partnership name" required>
          <Input value={values.partnership_name} onChange={(e) => set("partnership_name", e.target.value)} required />
        </Field>
        <Field label="Partner / organisation">
          <Input value={values.organisation || ""} onChange={(e) => set("organisation", e.target.value)} />
        </Field>
        <Field label="Partnership type">
          <Input value={values.partnership_type || ""} onChange={(e) => set("partnership_type", e.target.value)} placeholder="University, employer, community" />
        </Field>
        <Field label="Status">
          <Select value={values.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PARTNERSHIP_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Contact name">
          <Input value={values.contact_name || ""} onChange={(e) => set("contact_name", e.target.value)} />
        </Field>
        <Field label="Contact email">
          <Input type="email" value={values.contact_email || ""} onChange={(e) => set("contact_email", e.target.value)} />
        </Field>
        <Field label="Start date">
          <Input type="date" value={values.start_date || ""} onChange={(e) => set("start_date", e.target.value)} />
        </Field>
        <Field label="End date">
          <Input type="date" value={values.end_date || ""} onChange={(e) => set("end_date", e.target.value)} />
        </Field>
      </div>
      <Field label="Objectives">
        <Textarea rows={2} value={values.objectives || ""} onChange={(e) => set("objectives", e.target.value)} />
      </Field>
      <Field label="Partnership details">
        <Textarea rows={3} value={values.description || ""} onChange={(e) => set("description", e.target.value)} />
      </Field>
      <div className="flex justify-end border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save partnership
        </Button>
      </div>
    </form>
  );
}