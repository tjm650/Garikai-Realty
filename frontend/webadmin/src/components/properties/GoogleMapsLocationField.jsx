import { ExternalLink, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isHttpUrl } from "@/lib/format";

export default function GoogleMapsLocationField({ value, onChange }) {
  const valid = isHttpUrl(value);
  return (
    <div className="space-y-1.5">
      <Label htmlFor="location">Google Maps Location Link</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="location"
            className="pl-9"
            placeholder="https://maps.app.goo.gl/JyDXR4qk4G8iLy1c7"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
        {valid && (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] font-medium text-primary hover:bg-accent"
          >
            Open <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Paste the property's Google Maps share link. It is saved to the property location field and shown on the property record.
      </p>
    </div>
  );
}