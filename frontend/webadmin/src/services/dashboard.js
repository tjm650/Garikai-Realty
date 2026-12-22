import { listProviders, providerDisplayName } from "@/services/providers";
import { listProperties } from "@/services/properties";
import { listMembershipRecords } from "@/services/memberships";
import { listMarketingRequests, listPremiumMembershipRequests, listCampaigns } from "@/services/marketing";
import { listTransactions, summarise } from "@/services/transactions";
import { listPartnerships } from "@/services/partnerships";
import { monthKey, recentMonths, formatMoney, formatNumber } from "@/lib/format";

const monthsAgo = (iso, months) => {
  if (!iso) return false;
  const cutoff = new Date();
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return new Date(iso) >= cutoff;
};

/**
 * Everything the dashboard needs, derived from live records. USD and ZWG are
 * never combined. No student data is read here.
 */
export async function getDashboardData({ includePartnerships = true } = {}) {
  const [providers, properties, memberships, requests, membershipRequests, campaigns, transactions, partnerships] = await Promise.all([
    listProviders(),
    listProperties(),
    listMembershipRecords(),
    listMarketingRequests(),
    listPremiumMembershipRequests(),
    listCampaigns(),
    listTransactions(),
    includePartnerships ? listPartnerships() : Promise.resolve([]),
  ]);

  const allRequests = [...requests, ...membershipRequests];

  const months = recentMonths(6);
  const trendMap = months.reduce((acc, m) => ({ ...acc, [m.key]: { month: m.label, providers: 0, properties: 0 } }), {});
  providers.forEach((p) => {
    const key = monthKey(p.created_date);
    if (key && trendMap[key]) trendMap[key].providers += 1;
  });
  properties.forEach((p) => {
    const key = monthKey(p.created_date);
    if (key && trendMap[key]) trendMap[key].properties += 1;
  });

  const marketingMap = months.reduce(
    (acc, m) => ({ ...acc, [m.key]: { month: m.label, requests: 0, campaigns: 0 } }),
    {}
  );
  allRequests.forEach((r) => {
    const key = monthKey(r.created_date);
    if (key && marketingMap[key]) marketingMap[key].requests += 1;
  });
  campaigns.forEach((c) => {
    const key = monthKey(c.created_date);
    if (key && marketingMap[key]) marketingMap[key].campaigns += 1;
  });

  const verifiedProviders = providers.filter((p) => p.verified).length;
  const verifiedProperties = properties.filter((p) => p.verified).length;
  const activeMemberships = memberships.filter((m) => m.status === "active").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const pendingRequests = allRequests.filter((r) => r.status === "pending").length;
  const financial = summarise(transactions);

  const recent = [
    ...providers.slice(0, 3).map((p) => ({
      id: `provider-${p.id}`,
      text: `Provider “${providerDisplayName(p)}” added`,
      meta: "Provider Management",
      date: p.created_date,
    })),
    ...properties.slice(0, 3).map((p) => ({
      id: `property-${p.id}`,
      text: `Property “${p.name}” added`,
      meta: "Property Management",
      date: p.created_date,
    })),
    ...allRequests.slice(0, 3).map((r) => ({
      id: `request-${r.id}`,
      text: "Marketing request received",
      meta: "Marketing",
      date: r.created_date,
    })),
    ...campaigns.slice(0, 2).map((c) => ({
      id: `campaign-${c.id}`,
      text: `Campaign “${c.campaign_name}” updated`,
      meta: "Marketing",
      date: c.updated_date || c.created_date,
    })),
    ...transactions.slice(0, 3).map((t) => ({
      id: `tx-${t.id}`,
      text: `Platform transaction ${t.status} — ${formatMoney(t.amount, t.currency)}`,
      meta: "Transactions",
      date: t.created_date,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  return {
    kpis: {
      providersTotal: providers.length,
      providersVerified: verifiedProviders,
      providersUnverified: providers.length - verifiedProviders,
      providersAdded30: providers.filter((p) => monthsAgo(p.created_date, 1)).length,
      propertiesTotal: properties.length,
      propertiesVerified: verifiedProperties,
      propertiesUnverified: properties.length - verifiedProperties,
      propertiesAdded30: properties.filter((p) => monthsAgo(p.created_date, 1)).length,
      activeMemberships,
      marketingRequests: allRequests.length,
      pendingRequests,
      activeCampaigns,
      successfulTransactions: financial.USD.successfulCount + financial.ZWG.successfulCount,
      failedTransactions: financial.USD.failedCount + financial.ZWG.failedCount,
      partnerships: partnerships.filter((p) => p.status === "active").length,
    },
    financial: {
      usd: {
        successfulAmount: formatMoney(financial.USD.successfulAmount, "USD"),
        failedAmount: formatMoney(financial.USD.failedAmount, "USD"),
        successfulCount: formatNumber(financial.USD.successfulCount),
        failedCount: formatNumber(financial.USD.failedCount),
      },
      zwg: {
        successfulAmount: formatMoney(financial.ZWG.successfulAmount, "ZWG"),
        failedAmount: formatMoney(financial.ZWG.failedAmount, "ZWG"),
        successfulCount: formatNumber(financial.ZWG.successfulCount),
        failedCount: formatNumber(financial.ZWG.failedCount),
      },
    },
    trend: months.map((m) => trendMap[m.key]),
    marketingTrend: months.map((m) => marketingMap[m.key]),
    recent,
    tasks: [
      {
        id: "providers",
        label: `${providers.length - verifiedProviders} provider records require review`,
        detail: "Verification pending",
        to: "/providers",
      },
      {
        id: "properties",
        label: `${properties.length - verifiedProperties} property records require review`,
        detail: "Verification pending",
        to: "/properties",
      },
      {
        id: "requests",
        label: `${pendingRequests} new marketing requests`,
        detail: "Awaiting the Admin team",
        to: "/marketing/requests",
      },
      {
        id: "campaigns",
        label: `${campaigns.filter((c) => ["draft", "scheduled", "paused"].includes(c.status)).length} campaigns need attention`,
        detail: "Draft, scheduled or paused",
        to: "/marketing/campaigns",
      },
    ],
  };
}