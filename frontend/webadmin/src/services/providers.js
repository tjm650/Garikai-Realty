import { dataStore, fetchAll, countWhere } from "@/services/api";

const Providers = () => dataStore.entities.Provider;

export const listProviders = () => fetchAll(Providers(), "-created_date", 500);

export const getProvider = (id) => Providers().get(id);

export const createProvider = (data) =>
  Providers().create({
    ...data,
    verified: false,
    rating: 0,
    total_reviews: 0,
    is_active: data.is_active ?? true,
  });

export const updateProvider = (id, data) => Providers().update(id, data);

export const setProviderVerification = ({ id, verified, adminName, notes }) =>
  Providers().update(id, {
    verified,
    verified_at: verified ? new Date().toISOString() : null,
    verified_by: verified ? adminName || "Admin team" : null,
    verification_notes: notes ?? null,
  });

export async function providerSummary() {
  const [total, verified] = await Promise.all([countWhere(Providers()), countWhere(Providers(), { verified: true })]);
  return { total, verified, unverified: total - verified };
}

export const providerDisplayName = (provider) =>
  provider?.business_name ||
  [provider?.first_name, provider?.surname].filter(Boolean).join(" ") ||
  provider?.contact_name ||
  "Unnamed provider";