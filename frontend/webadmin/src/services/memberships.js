import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Packages = () => dataStore.entities.MembershipPackage;
const Records = () => dataStore.entities.MembershipRecord;

export const listMembershipPackages = () => fetchAll(Packages(), "-created_date", 200);
export const listPremiumMembershipPackages = () => fetchWhere(Packages(), { membership_type: "premium" }, "-created_date", 200);
export const createMembershipPackage = (data) => Packages().create(data);
export const updateMembershipPackage = (id, data) => Packages().update(id, data);
export const deleteMembershipPackage = (id) => Packages().delete(id);

export const listMembershipRecords = () => fetchAll(Records(), "-created_date", 500);
export const listMembershipRecordsByProvider = (providerId) => fetchWhere(Records(), { provider_id: providerId });
export const createMembershipRecord = (data) => Records().create(data);
export const updateMembershipRecord = (id, data) => Records().update(id, data);

export async function membershipSummary() {
  const [active, pending, expired] = await Promise.all([
    Records().count({ status: "active" }),
    Records().count({ status: "pending_payment" }),
    Records().count({ status: "expired" }),
  ]);
  return { active, pending, expired };
}

export const PERIODS = ["monthly", "yearly"];
export const RECORD_STATUSES = ["pending_payment", "active", "expired", "cancelled"];
