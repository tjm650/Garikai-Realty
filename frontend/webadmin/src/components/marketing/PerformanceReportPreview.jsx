import { formatDate, formatNumber, formatMoney, isHttpUrl } from "@/lib/format";
import { METRIC_KEYS } from "@/services/marketing";
import { humanize } from "@/components/ui-extras/StatusBadge";

const METRIC_LABELS = METRIC_KEYS.reduce((acc, key) => ({ ...acc, [key]: humanize(key) }), {});

export default function PerformanceReportPreview({ report, provider, property, campaign, packageRecord, totals, entryCount }) {
  return (
    <article className="print-area mx-auto max-w-3xl rounded-xl border border-border bg-white p-8 text-[#171717] shadow-sm">
      <header className="flex items-start justify-between border-b-2 border-[#1F4788] pb-4">
        <div>
          <p className="font-heading text-lg font-extrabold tracking-tight text-[#1F4788]">GARIKAI REALTY</p>
          <p className="text-[11px] uppercase tracking-widest text-[#1F2937]/70">Student accommodation & digital services</p>
        </div>
        <div className="text-right">
          <p className="font-heading text-sm font-bold">Property Marketing Performance Report</p>
          <p className="text-[11px] text-[#1F2937]/70">
            {report.period_start || report.period_end
              ? `${report.period_start ? formatDate(report.period_start) : "Start"} – ${report.period_end ? formatDate(report.period_end) : "Present"}`
              : "Reporting period not specified"}
          </p>
        </div>
      </header>

      <h1 className="mt-6 font-heading text-xl font-bold">{report.title}</h1>
      <p className="mt-1 text-[12px] text-[#1F2937]/70">
        Prepared {formatDate(report.created_date)} · {report.prepared_by || "Garikai Realty Admin team"}
      </p>

      <section className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Provider</h2>
          <p className="text-[13px] font-semibold">{provider?.business_name || [provider?.first_name, provider?.surname].filter(Boolean).join(" ") || "Provider"}</p>
          <p className="text-[12px] text-[#1F2937]/80">{provider?.email || "No email recorded"}</p>
          <p className="text-[12px] text-[#1F2937]/80">{provider?.phone_number || ""}</p>
          {provider?.business_address && <p className="text-[12px] text-[#1F2937]/80">{provider.business_address}</p>}
        </div>
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Marketed property</h2>
          <p className="text-[13px] font-semibold">{property?.name || "Property"}</p>
          <p className="text-[12px] text-[#1F2937]/80">
            {[property?.house_number, property?.street, property?.suburb_name, property?.city].filter(Boolean).join(", ") || property?.address || "No address recorded"}
          </p>
          <p className="text-[12px] text-[#1F2937]/80">
            {property?.property_type || "Property"} · {formatMoney(property?.price, property?.currency)}
          </p>
          {isHttpUrl(property?.location) && (
            <p className="break-all text-[11px] text-[#1F4788]">{property.location}</p>
          )}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Premium Marketing Membership</h2>
          <p className="text-[13px]">{packageRecord?.package_name || "No package linked to this report"}</p>
          {packageRecord?.period && <p className="text-[12px] text-[#1F2937]/80">Period: {packageRecord.period}</p>}
          {packageRecord?.package_description && <p className="mt-1 text-[12px] text-[#1F2937]/80">{packageRecord.package_description}</p>}
        </div>
        <div>
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Campaign</h2>
          <p className="text-[13px]">{campaign?.campaign_name || "No campaign linked"}</p>
          {campaign && (
            <>
              <p className="text-[12px] capitalize text-[#1F2937]/80">Status: {campaign.status}</p>
              <p className="text-[12px] text-[#1F2937]/80">
                {campaign.starts_at ? formatDate(campaign.starts_at) : "—"} – {campaign.ends_at ? formatDate(campaign.ends_at) : "—"}
              </p>
              {Array.isArray(campaign.channels) && campaign.channels.length > 0 && (
                <p className="text-[12px] text-[#1F2937]/80">Channels: {campaign.channels.join(", ")}</p>
              )}
            </>
          )}
        </div>
      </section>

      {report.activities && (
        <section className="mt-6">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Marketing activities delivered</h2>
          <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-[#1F2937]">{report.activities}</p>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Recorded performance</h2>
        {entryCount === 0 ? (
          <p className="text-[12px] text-[#1F2937]/70">No performance metrics have been recorded for this period.</p>
        ) : (
          <>
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#1F4788]/30 text-left">
                  <th className="py-1.5 font-semibold">Metric</th>
                  <th className="py-1.5 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {METRIC_KEYS.map((key) => (
                  <tr key={key} className="border-b border-[#171717]/10">
                    <td className="py-1.5">{METRIC_LABELS[key]}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {totals[key] === undefined ? "Not available" : formatNumber(totals[key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-[#1F2937]/60">
              Based on {entryCount} recorded metric {entryCount === 1 ? "entry" : "entries"}. Figures are as recorded by the Admin team and are not automatically collected.
            </p>
          </>
        )}
      </section>

      {report.observations && (
        <section className="mt-6">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#1F4788]">Results and observations</h2>
          <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-[#1F2937]">{report.observations}</p>
        </section>
      )}

      <footer className="mt-8 border-t border-[#171717]/15 pt-3 text-[10px] text-[#1F2937]/60">
        Garikai Realty · Student accommodation and digital services · Bulawayo, Zimbabwe. This report describes marketing work delivered
        by the Garikai Realty Admin team for the provider named above.
      </footer>
    </article>
  );
}