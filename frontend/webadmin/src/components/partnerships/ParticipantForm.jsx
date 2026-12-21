import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { PARTICIPANT_STATUSES } from "@/services/partnerships";
import { humanize } from "@/components/ui-extras/StatusBadge";

export default function ParticipantForm({ initial, onSubmit, submitting }) {
  const [values, setValues] = useState({
    student_name: "",
    student_email: "",
    student_phone: "",
    programme: "",
    participation_role: "",
    status: "active",
    joined_date: "",
    ...(initial || {}),
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.student_name.trim()) return setError("Participant name is required.");
    if (values.student_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.student_email)) {
      return setError("Enter a valid participant email address.");
    }
    await onSubmit({
      ...values,
      student_email: values.student_email || null,
      student_phone: values.student_phone || null,
      programme: values.programme || null,
      participation_role: values.participation_role || null,
      joined_date: values.joined_date || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <p className="rounded-md bg-brand-cyan/60 px-3 py-2 text-[12px] text-brand-navy">
        Student information may only be recorded here because the student participates in this Business Partnership.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Participant name" required>
          <Input value={values.student_name} onChange={(e) => set("student_name", e.target.value)} required />
        </Field>
        <Field label="Participant email">
          <Input type="email" value={values.student_email || ""} onChange={(e) => set("student_email", e.target.value)} />
        </Field>
        <Field label="Phone number">
          <Input value={values.student_phone || ""} onChange={(e) => set("student_phone", e.target.value)} />
        </Field>
        <Field label="Programme">
          <Input value={values.programme || ""} onChange={(e) => set("programme", e.target.value)} placeholder="BSc Computer Science" />
        </Field>
        <Field label="Participation role">
          <Input value={values.participation_role || ""} onChange={(e) => set("participation_role", e.target.value)} placeholder="Ambassador" />
        </Field>
        <Field label="Status">
          <Select value={values.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PARTICIPANT_STATUSES.map((option) => (
                <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Joined date">
          <Input type="date" value={values.joined_date || ""} onChange={(e) => set("joined_date", e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save participant
        </Button>
      </div>
    </form>
  );
}