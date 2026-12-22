import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Requests = () => dataStore.entities.MarketingRequest;
const MarketingPackages = () => dataStore.entities.MarketingPackage;
const Campaigns = () => dataStore.entities.MarketingCampaign;
const History = () => dataStore.entities.CampaignHistory;
const Performance = () => dataStore.entities.PropertyPerformance;
const Reports = () => dataStore.entities.PerformanceReport;

/* Marketing Requests ------------------------------------------------------ */
export const listMarketingRequests = () => fetchAll(Requests(), "-created_date", 300);
export const listPremiumMembershipRequests = () =>
  fetchAll(dataStore.entities.MembershipRequest, "-created_date", 300);

export async function getMarketingRequest(id, source = "service") {
  const entity = source === "membership" ? dataStore.entities.MembershipRequest : Requests();
  const row = await entity.get(id);
  return row ? { ...row, request_source: source } : null;
}
export const updateMarketingRequest = (id, data, source = "service") =>
  (source === "membership" ? dataStore.entities.MembershipRequest : Requests()).update(id, data);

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

/* Performance reports are generated from recorded campaign metrics.
   They are intentionally not persisted in a separate report table. */
const encodeReportId = (payload) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const decodeReportId = (id) => {
  const base64 = id.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const bytes = atob(padded);
  const escaped = Array.from(bytes, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");
  return JSON.parse(decodeURIComponent(escaped));
};

export async function listReports() {
  const [campaigns, performance] = await Promise.all([listCampaigns(), listPerformance()]);
  return campaigns.flatMap((campaign) => {
    const rows = performance.filter((row) => row.campaign_id === campaign.id);
    if (!rows.length) return [];
    const dates = rows.map((row) => row.metric_date).filter(Boolean).sort();
    const period_start = dates[0] || null;
    const period_end = dates[dates.length - 1] || null;
    const id = encodeReportId({ campaign_id: campaign.id, period_start, period_end });
    return [{
      id,
      title: `${campaign.campaign_name} — Performance Report`,
      provider_id: campaign.provider_id,
      property_id: campaign.property_id,
      campaign_id: campaign.id,
      package_id: campaign.package_id,
      period_start,
      period_end,
      status: "generated",
    }];
  });
}

export async function getReport(id) {
  let payload;
  try { payload = decodeReportId(id); } catch { return null; }
  const [campaigns, performance] = await Promise.all([listCampaigns(), listPerformance()]);
  const campaign = campaigns.find((item) => item.id === payload.campaign_id);
  if (!campaign) return null;
  const inPeriod = performance.filter((row) => {
    if (row.campaign_id !== campaign.id) return false;
    if (payload.period_start && row.metric_date < payload.period_start) return false;
    if (payload.period_end && row.metric_date > payload.period_end) return false;
    return true;
  });
  if (!inPeriod.length) return null;
  return {
    id,
    title: payload.title || `${campaign.campaign_name} — Performance Report`,
    provider_id: campaign.provider_id,
    property_id: campaign.property_id,
    campaign_id: campaign.id,
    package_id: campaign.package_id,
    period_start: payload.period_start || null,
    period_end: payload.period_end || null,
    status: "generated",
    created_date: new Date().toISOString(),
    activities: payload.activities || null,
    observations: payload.observations || null,
    prepared_by: payload.prepared_by || null,
  };
}

export async function createReport(data) {
  if (!data.campaign_id) throw new Error("Select a campaign with recorded performance data before generating a report.");
  const id = encodeReportId({
    campaign_id: data.campaign_id,
    period_start: data.period_start || null,
    period_end: data.period_end || null,
    title: data.title || null,
    activities: data.activities || null,
    observations: data.observations || null,
    prepared_by: data.prepared_by || null,
  });
  const report = await getReport(id);
  if (!report) throw new Error("There are no recorded performance entries for the selected campaign and reporting period.");
  return report;
}

export async function updateReport() {
  throw new Error("Performance reports are generated from existing metrics and are not stored as editable records.");
}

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