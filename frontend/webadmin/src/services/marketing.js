import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Requests = () => dataStore.entities.MarketingRequest;
const MarketingPackages = () => dataStore.entities.MarketingPackage;
const Campaigns = () => dataStore.entities.MarketingCampaign;
const History = () => dataStore.entities.CampaignHistory;
const Performance = () => dataStore.entities.PropertyPerformance;
const Reports = () => dataStore.entities.PerformanceReport;

/* Marketing Requests ------------------------------------------------------ */
export async function listMarketingRequests() {
  const [serviceRequests, membershipRequests] = await Promise.all([
    fetchAll(Requests(), "-created_date", 300),
    fetchAll(dataStore.entities.MembershipRequest, "-created_date", 300),
  ]);
  return [
    ...serviceRequests.map((request) => ({ ...request, request_source: "service" })),
    ...membershipRequests.map((request) => ({
      ...request,
      request_source: "membership",
      request_category: "Premium Membership",
      property_id: null,
    })),
  ].sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
}
export const getMarketingRequest = (id) => Requests().get(id);
export const updateMarketingRequest = (id, data) => {
  const source = data.request_source;
  const clean = { ...data };
  delete clean.request_source;
  delete clean.request_category;
  return (source === "membership" ? dataStore.entities.MembershipRequest : Requests()).update(id, clean);
};

/* Premium Marketing Membership Packages ----------------------------------- */
export const listMarketingPackages = () => fetchAll(MarketingPackages(), "-created_date", 200);
export const createMarketingPackage = (data) => MarketingPackages().create(data);
export const updateMarketingPackage = (id, data) => MarketingPackages().update(id, data);

/* Campaigns --------------------------------------------------------------- */
export const listCampaigns = () => fetchAll(Campaigns(), "-created_date", 500);
export const listCampaignsByProvider = (providerId) => fetchWhere(Campaigns(), { provider_id: providerId });
export const getCampaign = (id) => Campaigns().get(id);
export const createCampaign = (data) => Campaigns().create(data);

export async function updateCampaign(id, data, { previousStatus, adminName } = {}) {
  const updated = await Campaigns().update(id, data);
  if (data.status && previousStatus && data.status !== previousStatus) {
    await History().create({
      campaign_id: id,
      previous_status: previousStatus,
      new_status: data.status,
      change_notes: data.notes || `Status changed to ${data.status.replace(/_/g, " ")}`,
      changed_by: adminName || "Admin team",
    });
  }
  return updated;
}

export const listCampaignHistory = () => fetchAll(History(), "-created_date", 500);
export const listCampaignHistoryByCampaign = (campaignId) => fetchWhere(History(), { campaign_id: campaignId });

/* Property performance ---------------------------------------------------- */
export const listPerformance = () => fetchAll(Performance(), "-metric_date", 500);
export const listPerformanceByCampaign = (campaignId) => fetchWhere(Performance(), { campaign_id: campaignId }, "-metric_date", 500);
export const listPerformanceByProperty = (propertyId) => fetchWhere(Performance(), { property_id: propertyId }, "-metric_date", 500);
export const createPerformance = (data) => Performance().create(data);

/* Performance reports ----------------------------------------------------- */
export const listReports = () => fetchAll(Reports(), "-created_date", 300);
export const getReport = (id) => Reports().get(id);
export const createReport = (data) => Reports().create(data);
export const updateReport = (id, data) => Reports().update(id, data);

export const CAMPAIGN_STATUSES = ["draft", "scheduled", "active", "paused", "completed", "cancelled"];
export const CAMPAIGN_CHANNELS = ["WhatsApp", "Facebook", "Instagram", "TikTok", "Google", "Email", "Print", "Campus activation"];
export const METRIC_KEYS = [
  "impressions",
  "reach",
  "views",
  "clicks",
  "inquiries",
  "whatsapp_clicks",
  "shares",
  "saves",
  "leads",
  "conversions",
];