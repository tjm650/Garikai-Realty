import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Accounts = () => dataStore.entities.AdminAccount;
const Audit = () => dataStore.entities.AuditLog;

export const ADMIN_ROLES = ["executive", "customer_service", "operational", "finance", "marketing"];

export const ROLE_LABELS = {
  executive: "Executive Admin",
  customer_service: "Customer Service",
  operational: "Operational",
  finance: "Finance",
  marketing: "Marketing",
};

export const listAdminAccounts = () => fetchAll(Accounts(), "surname", 200);
export const createAdminAccount = (data) => Accounts().create(data);
export const updateAdminAccount = (id, data) => Accounts().update(id, data);

export async function findAdminAccountByEmail(email) {
  if (!email) return null;
  const rows = await fetchWhere(Accounts(), { email });
  return rows[0] || null;
}

export const listAuditLogs = () => fetchAll(Audit(), "-created_date", 500);

export async function recordAudit({ adminName, adminEmail, action, module, recordRef, details }) {
  return Audit().create({
    admin_name: adminName || "Admin team",
    admin_email: adminEmail || "",
    action,
    module,
    record_ref: recordRef || "",
    details: details || "",
  });
}