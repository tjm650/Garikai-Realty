import { formatDateTime, formatMoney } from "@/lib/format";
import StatusBadge, { humanize } from "@/components/ui-extras/StatusBadge";

export default function ReceiptView({ transaction }) {
  const successful = transaction.status === "successful";
  return (
    <article className="print-area mx-auto max-w-2xl rounded-xl border border-border bg-white p-8 text-[#171717] shadow-sm">
      <header className="flex items-start justify-between border-b-2 border-[#1F4788] pb-4">
        <div>
          <p className="font-heading text-lg font-extrabold tracking-tight text-[#1F4788]">GARIKAI REALTY</p>
          <p className="text-[11px] uppercase tracking-widest text-[#1F2937]/70">Platform service receipt</p>
        </div>
        <div className="text-right">
          <p className="font-heading text-sm font-bold">{transaction.transaction_number || transaction.id.slice(0, 8).toUpperCase()}</p>
          <p className="text-[11px] text-[#1F2937]/70">{formatDateTime(transaction.paid_at || transaction.created_date)}</p>
        </div>
      </header>

      <div className="mt-5 flex items-center justify-between rounded-lg bg-[#E9F9FA] px-4 py-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#1F2937]/70">Payment outcome</p>
          <p className="font-heading text-base font-bold text-[#171717]">{humanize(transaction.status)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#1F2937]/70">Amount</p>
          <p className="font-heading text-xl font-extrabold text-[#1F4788]">{formatMoney(transaction.amount, transaction.currency)}</p>
        </div>
      </div>

      {!successful && (
        <p className="mt-3 rounded-md border border-[#C2410C]/30 bg-[#C2410C]/5 px-3 py-2 text-[12px] text-[#C2410C]">
          This payment was not successful. {transaction.failure_reason ? `Recorded reason: ${transaction.failure_reason}` : ""}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-4 text-[12px]">
        {[
          ["Internal reference", transaction.transaction_number || "—"],
          ["Paynow reference", transaction.provider_reference || "—"],
          ["Customer", transaction.customer_name || "—"],
          ["Customer type", transaction.customer_type || "—"],
          ["Platform service", humanize(transaction.service_type)],
          ["Service record", transaction.service_record_id || "—"],
          ["Payment method", transaction.payment_method || "—"],
          ["Currency", transaction.currency],
          ["VAT", transaction.vat !== null && transaction.vat !== undefined ? formatMoney(transaction.vat, transaction.currency) : "—"],
          ["Discount", transaction.discount !== null && transaction.discount !== undefined ? formatMoney(transaction.discount, transaction.currency) : "—"],
          ["Payment verified", transaction.pop_verified ? "Proof of payment verified" : "Not verified"],
          ["Payment date", transaction.paid_at ? formatDateTime(transaction.paid_at) : "—"],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-[#1F2937]/60">{label}</dt>
            <dd className="mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex items-center justify-between border-t border-[#171717]/15 pt-3">
        <p className="text-[10px] text-[#1F2937]/60">
          Recorded by the Garikai Realty payment integration. This receipt reflects the stored transaction and cannot be altered from the console.
        </p>
        <StatusBadge value={transaction.status} />
      </div>
    </article>
  );
}