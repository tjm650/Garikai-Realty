import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EMPTY = {
  first_name: "",
  surname: "",
  business_name: "",
  contact_name: "",
  email: "",
  phone_number: "",
  business_address: "",
  gender: "",
  is_active: true,
  notes: "",
};

export default function ProviderForm({ initial, onSubmit, submitting, submitLabel = "Save provider" }) {
  const [values, setValues] = useState({ ...EMPTY, ...(initial || {}) });
  const [error, setError] = useState("");

  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.phone_number.trim()) {
      setError("Phone number is required.");
      return;
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setError("Enter a valid email address.");
      return;
    }
    await onSubmit({
      ...values,
      first_name: values.first_name || null,
      surname: values.surname || null,
      business_name: values.business_name || null,
      contact_name: values.contact_name || null,
      email: values.email || null,
      business_address: values.business_address || null,
      gender: values.gender || null,
      notes: values.notes || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">
          {error}
        </p>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold text-foreground">Personal information</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="first_name">First name</Label>
            <Input id="first_name" value={values.first_name || ""} onChange={(e) => set("first_name", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="surname">Surname</Label>
            <Input id="surname" value={values.surname || ""} onChange={(e) => set("surname", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gender">Gender</Label>
            <Select value={values.gender || "none"} onValueChange={(v) => set("gender", v === "none" ? "" : v)}>
              <SelectTrigger id="gender">
                <SelectValue placeholder="Not specified" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact_name">Contact name</Label>
            <Input id="contact_name" value={values.contact_name || ""} onChange={(e) => set("contact_name", e.target.value)} />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold text-foreground">Business and contact</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="business_name">Business name</Label>
            <Input id="business_name" value={values.business_name || ""} onChange={(e) => set("business_name", e.target.value)} />
            <p className="text-[11px] text-muted-foreground">Where applicable.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone_number">
              Phone number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="phone_number"
              value={values.phone_number || ""}
              onChange={(e) => set("phone_number", e.target.value)}
              placeholder="+263 77 000 0000"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" type="email" value={values.email || ""} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="business_address">Business address</Label>
            <Input id="business_address" value={values.business_address || ""} onChange={(e) => set("business_address", e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notes">Administrative notes</Label>
          <Textarea id="notes" rows={3} value={values.notes || ""} onChange={(e) => set("notes", e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-[13px] text-foreground">
          <input
            type="checkbox"
            checked={values.is_active !== false}
            onChange={(e) => set("is_active", e.target.checked)}
            className="h-4 w-4 rounded border-input accent-primary"
          />
          Provider account is active
        </label>
        <p className="rounded-md bg-brand-cyan/60 px-3 py-2 text-[12px] text-brand-navy">
          New providers are created as Unverified. Verification is a free manual process completed within the provider record.
        </p>
      </fieldset>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}