import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/ui-extras/Field";
import { ADMIN_ROLES, ROLE_LABELS } from "@/services/administration";

export default function AdminAccountForm({ initial, onSubmit, submitting }) {
  const [values, setValues] = useState({
    admin_id: "",
    first_name: "",
    surname: "",
    email: "",
    phone_number: "",
    role: "customer_service",
    is_active: true,
    notes: "",
    ...(initial || {}),
  });
  const [error, setError] = useState("");
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^[A-Za-z0-9_-]{3,40}$/.test(values.admin_id)) {
      return setError("Admin ID must be 3–40 characters using letters, numbers, dashes or underscores.");
    }
    if (!values.first_name.trim() || !values.surname.trim()) return setError("First name and surname are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return setError("Enter a valid email address.");
    if (!ADMIN_ROLES.includes(values.role)) return setError("Select one of the five administrator roles.");
    await onSubmit({
      ...values,
      phone_number: values.phone_number || null,
      notes: values.notes || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Admin ID" required hint="3–40 characters: letters, numbers, dashes or underscores.">
          <Input value={values.admin_id} onChange={(e) => set("admin_id", e.target.value)} required />
        </Field>
        <Field label="Role" required>
          <Select value={values.role} onValueChange={(v) => set("role", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {ADMIN_ROLES.map((role) => (
                <SelectItem key={role} value={role}>{ROLE_LABELS[role]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="First name" required>
          <Input value={values.first_name} onChange={(e) => set("first_name", e.target.value)} required />
        </Field>
        <Field label="Surname" required>
          <Input value={values.surname} onChange={(e) => set("surname", e.target.value)} required />
        </Field>
        <Field label="Email" required>
          <Input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} required />
        </Field>
        <Field label="Phone number">
          <Input value={values.phone_number || ""} onChange={(e) => set("phone_number", e.target.value)} />
        </Field>
      </div>
      <Field label="Administrative notes">
        <Textarea rows={2} value={values.notes || ""} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-[13px]">
        <input
          type="checkbox"
          checked={values.is_active !== false}
          onChange={(e) => set("is_active", e.target.checked)}
          className="h-4 w-4 rounded border-input accent-primary"
        />
        Administrator account is active
      </label>
      <p className="rounded-md bg-brand-cyan/60 px-3 py-2 text-[12px] text-brand-navy">
        Only accounts with the admin profile role can access the Administration module. Other roles use operational modules only.
      </p>
      <div className="flex justify-end border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save administrator
        </Button>
      </div>
    </form>
  );
}