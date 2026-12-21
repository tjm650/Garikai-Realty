import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Emails = () => dataStore.entities.EmailLog;

export const listEmails = () => fetchAll(Emails(), "-created_date", 300);
export const listEmailsByRelated = (relatedId) => fetchWhere(Emails(), { related_id: relatedId });