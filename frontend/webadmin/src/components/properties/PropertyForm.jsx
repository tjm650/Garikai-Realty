import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GoogleMapsLocationField from "@/components/properties/GoogleMapsLocationField";
import { PROPERTY_TYPES, CITIES, SUBURBS, DENSITY, GENDER_PREFERENCES, CURRENCIES } from "@/services/properties";
import { providerDisplayName } from "@/services/providers";

const EMPTY = {
  provider_id: "",
  name: "",
  property_no: "",
  property_type: "",
  description: "",
  address: "",
  street: "",
  house_number: "",
  city: "Bulawayo",
  suburb_name: "",
  density_category: "",
  bedrooms: "",
  bathrooms: "",
  total_rooms: "",
  available_rooms: "",
  available_1h_rooms: 0,
  available_2h_rooms: 0,
  available_3h_rooms: 0,
  available_4h_rooms: 0,
  price: "",
  currency: "USD",
  price_per_semester: "",
  price_per_month: "",
  price_per_week: "",
  price_per_day: "",
  distance_from_campus: "",
  campus_name: "NUST",
  gender_preference: "any",
  amenities: "",
  location: "",
  is_available: true,
};

const num = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

const toList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

function Field({ label, children, hint, className }) {
  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function PropertyForm({ initial, providers = [], onSubmit, submitting, submitLabel = "Save property" }) {
  const [values, setValues] = useState({ ...EMPTY, ...(initial || {}), city: initial?.city || "Bulawayo" });
  const [error, setError] = useState("");

  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!values.name.trim()) return setError("Property name is required.");
    if (!values.provider_id) return setError("Select the provider that owns this property.");
    if (values.city !== "Bulawayo") return setError("Properties can only be registered in Bulawayo at this stage.");
    if (values.location && !/^https?:\/\//i.test(values.location)) {
      return setError("The Google Maps location link must start with http:// or https://");
    }
    await onSubmit({
      ...values,
      property_no: values.property_no || null,
      property_type: values.property_type || null,
      description: values.description || null,
      address: values.address || null,
      street: values.street || null,
      house_number: values.house_number || null,
      city: values.city || null,
      suburb_name: values.suburb_name || null,
      density_category: values.density_category || null,
      bedrooms: num(values.bedrooms),
      bathrooms: num(values.bathrooms),
      total_rooms: num(values.total_rooms),
      available_rooms: num(values.available_rooms),
      available_1h_rooms: num(values.available_1h_rooms),
      available_2h_rooms: num(values.available_2h_rooms),
      available_3h_rooms: num(values.available_3h_rooms),
      available_4h_rooms: num(values.available_4h_rooms),
      price: num(values.price),
      price_per_semester: num(values.price_per_semester),
      price_per_month: num(values.price_per_month),
      price_per_week: num(values.price_per_week),
      price_per_day: num(values.price_per_day),
      distance_from_campus: num(values.distance_from_campus),
      campus_name: values.campus_name || null,
      amenities: toList(values.amenities),
      location: values.location || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">{error}</p>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold">Property identity</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Property name *">
            <Input value={values.name} onChange={(e) => set("name", e.target.value)} required />
          </Field>
          <Field label="Provider *">
            <Select value={values.provider_id || "none"} onValueChange={(v) => set("provider_id", v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select provider</SelectItem>
                {providers.map((provider) => (
                  <SelectItem key={provider.id} value={provider.id}>
                    {providerDisplayName(provider)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Property number">
            <Input value={values.property_no || ""} onChange={(e) => set("property_no", e.target.value)} placeholder="GR-P-0001" />
          </Field>
          <Field label="Property classification">
            <Select value={values.property_type || "none"} onValueChange={(v) => set("property_type", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                {PROPERTY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Description">
          <Textarea rows={3} value={values.description || ""} onChange={(e) => set("description", e.target.value)} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold">Location</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="House number">
            <Input value={values.house_number || ""} onChange={(e) => set("house_number", e.target.value)} />
          </Field>
          <Field label="Street">
            <Input value={values.street || ""} onChange={(e) => set("street", e.target.value)} />
          </Field>
          <Field label="Suburb">
            <Select value={values.suburb_name || "none"} onValueChange={(v) => set("suburb_name", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select suburb" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                {SUBURBS.map((suburb) => (
                  <SelectItem key={suburb} value={suburb}>{suburb}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="City">
            <Select value={values.city || "none"} onValueChange={(v) => set("city", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select city" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                {CITIES.map((city) => (
                  <SelectItem key={city} value={city}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Density category">
            <Select value={values.density_category || "none"} onValueChange={(v) => set("density_category", v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="Select density" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                {DENSITY.map((option) => (
                  <SelectItem key={option} value={option}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Distance from campus (km)">
            <Input type="number" step="0.1" min="0" value={values.distance_from_campus ?? ""} onChange={(e) => set("distance_from_campus", e.target.value)} />
          </Field>
        </div>
        <Field label="Address">
          <Input value={values.address || ""} onChange={(e) => set("address", e.target.value)} />
        </Field>
        <GoogleMapsLocationField value={values.location} onChange={(value) => set("location", value)} />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold">Pricing</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price">
            <Input type="number" min="0" step="0.01" value={values.price ?? ""} onChange={(e) => set("price", e.target.value)} />
          </Field>
          <Field label="Currency">
            <Select value={values.currency || "USD"} onValueChange={(v) => set("currency", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((currency) => (
                  <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Price per semester">
            <Input type="number" min="0" step="0.01" value={values.price_per_semester ?? ""} onChange={(e) => set("price_per_semester", e.target.value)} />
          </Field>
          <Field label="Price per month">
            <Input type="number" min="0" step="0.01" value={values.price_per_month ?? ""} onChange={(e) => set("price_per_month", e.target.value)} />
          </Field>
          <Field label="Price per week">
            <Input type="number" min="0" step="0.01" value={values.price_per_week ?? ""} onChange={(e) => set("price_per_week", e.target.value)} />
          </Field>
          <Field label="Price per day">
            <Input type="number" min="0" step="0.01" value={values.price_per_day ?? ""} onChange={(e) => set("price_per_day", e.target.value)} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 font-heading text-[13px] font-semibold">Accommodation</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Bedrooms">
            <Input type="number" min="0" value={values.bedrooms ?? ""} onChange={(e) => set("bedrooms", e.target.value)} />
          </Field>
          <Field label="Bathrooms">
            <Input type="number" min="0" value={values.bathrooms ?? ""} onChange={(e) => set("bathrooms", e.target.value)} />
          </Field>
          <Field label="Gender preference">
            <Select value={values.gender_preference || "any"} onValueChange={(v) => set("gender_preference", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {GENDER_PREFERENCES.map((option) => (
                  <SelectItem key={option} value={option} className="capitalize">{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Total rooms">
            <Input type="number" min="0" value={values.total_rooms ?? ""} onChange={(e) => set("total_rooms", e.target.value)} />
          </Field>
          <Field label="Available rooms">
            <Input type="number" min="0" value={values.available_rooms ?? ""} onChange={(e) => set("available_rooms", e.target.value)} />
          </Field>
          <Field label="1H/R available">
            <Input type="number" min="0" step="1" value={values.available_1h_rooms ?? 0} onChange={(e) => set("available_1h_rooms", e.target.value)} />
          </Field>
          <Field label="2H/R available">
            <Input type="number" min="0" step="1" value={values.available_2h_rooms ?? 0} onChange={(e) => set("available_2h_rooms", e.target.value)} />
          </Field>
          <Field label="3H/R available">
            <Input type="number" min="0" step="1" value={values.available_3h_rooms ?? 0} onChange={(e) => set("available_3h_rooms", e.target.value)} />
          </Field>
          <Field label="4H/R available">
            <Input type="number" min="0" step="1" value={values.available_4h_rooms ?? 0} onChange={(e) => set("available_4h_rooms", e.target.value)} />
          </Field>
          <Field label="Campus">
            <Input value={values.campus_name || ""} onChange={(e) => set("campus_name", e.target.value)} />
          </Field>
        </div>
        <Field label="Amenities" hint="Separate each amenity with a comma.">
          <Input
            value={Array.isArray(values.amenities) ? values.amenities.join(", ") : values.amenities || ""}
            onChange={(e) => set("amenities", e.target.value)}
            placeholder="Wi-Fi, Water tank, Borehole, Security"
          />
        </Field>
        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={values.is_available !== false}
            onChange={(e) => set("is_available", e.target.checked)}
            className="h-4 w-4 rounded border-input accent-primary"
          />
          Property is currently available
        </label>
        <p className="rounded-md bg-brand-cyan/60 px-3 py-2 text-[12px] text-brand-navy">
          New properties are created as unverified. Verification is completed manually inside Property Management.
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