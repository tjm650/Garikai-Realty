import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Field from "@/components/ui-extras/Field";
import { METRIC_KEYS } from "@/services/marketing";
import { humanize } from "@/components/ui-extras/StatusBadge";
import { todayISO } from "@/lib/format";

const EMPTY = METRIC_KEYS.reduce((acc, key) => ({ ...acc, [key]: 0 }), {});

export default function PerformanceEntryForm({ onSubmit, submitting }) {
  const [values, setValues] = useState({ metric_date: todayISO(), source: "", notes: "", ...EMPTY });
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      ...values,
      source: values.source || null,
      notes: values.notes || null,
      ...METRIC_KEYS.reduce((acc, key) => ({ ...acc, [key]: Number(values[key]) || 0 }), {}),
    });
    setValues({ metric_date: todayISO(), source: "", notes: "", ...EMPTY });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Metric date" required>
          <Input type="date" value={values.metric_date} onChange={(e) => set("metric_date", e.target.value)} required />
        </Field>
        <Field label="Source" hint="Where the numbers came from, e.g. Facebook Insights.">
          <Input value={values.source} onChange={(e) => set("source", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {METRIC_KEYS.map((key) => (
          <Field key={key} label={humanize(key)}>
            <Input type="number" min="0" value={values[key]} onChange={(e) => set(key, e.target.value)} />
          </Field>
        ))}
      </div>
      <Field label="Notes">
        <Textarea rows={2} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <div className="flex justify-end border-t border-border pt-3">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Record metrics
        </Button>
      </div>
    </form>
  );
}