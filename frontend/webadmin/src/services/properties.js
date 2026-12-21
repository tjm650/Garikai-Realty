import { dataStore, fetchAll, fetchWhere, countWhere } from "@/services/api";

const Properties = () => dataStore.entities.Property;

export const listProperties = () => fetchAll(Properties(), "-created_date", 500);

export const listPropertiesByProvider = (providerId) => fetchWhere(Properties(), { provider_id: providerId });

export const getProperty = (id) => Properties().get(id);

export const createProperty = (data) =>
  Properties().create({
    ...data,
    verified: false,
    is_available: data.is_available ?? true,
    currency: data.currency || "USD",
  });

export const updateProperty = (id, data) => Properties().update(id, data);

export const setPropertyVerification = ({ id, verified, adminName }) =>
  Properties().update(id, {
    verified,
    verified_at: verified ? new Date().toISOString() : null,
    verified_by: verified ? adminName || "Admin team" : null,
  });

export async function propertySummary() {
  const [total, verified] = await Promise.all([countWhere(Properties()), countWhere(Properties(), { verified: true })]);
  return { total, verified, unverified: total - verified };
}

export const PROPERTY_TYPES = ["House", "Flat", "Cottage", "Boarding house", "Student residence", "Room"];
export const CITIES = ["Bulawayo"];
export const SUBURBS = ["Hillside", "Ascot", "Khumalo", "Mahatshula", "Nkulumane", "Burnside", "Bradfield", "Suburbs"];
export const DENSITY = ["Low density", "Medium density", "High density"];
export const GENDER_PREFERENCES = ["any", "male", "female", "mixed"];
export const CURRENCIES = ["USD", "ZWG"];