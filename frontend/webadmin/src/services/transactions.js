import { dataStore, fetchAll, fetchWhere, toNumber } from "@/services/api";

const Transactions = () => dataStore.entities.Transaction;

export const listTransactions = () => fetchAll(Transactions(), "-created_date", 500);

export const getTransaction = (id) => Transactions().get(id);

export const listTransactionsByProvider = (providerId) => fetchWhere(Transactions(), { provider_id: providerId });

/** Successful and failed totals, kept strictly separate per currency. */
export function summarise(rows) {
  const blank = () => ({ successfulCount: 0, successfulAmount: 0, failedCount: 0, failedAmount: 0 });
  const summary = { USD: blank(), ZWG: blank() };
  for (const row of rows) {
    const bucket = summary[row.currency === "ZWG" ? "ZWG" : "USD"];
    if (row.status === "successful") {
      bucket.successfulCount += 1;
      bucket.successfulAmount += toNumber(row.amount);
    } else if (row.status === "failed") {
      bucket.failedCount += 1;
      bucket.failedAmount += toNumber(row.amount);
    }
  }
  return summary;
}

export const SERVICE_TYPES = [
  "student_premium_membership",
  "provider_membership",
  "premium_marketing_membership",
  "business_partnership",
  "other_platform_service",
];

export const PAYMENT_STATUSES = ["successful", "failed"];