const ENTITY_NAMES = [
  "AdminAccount",
  "AuditLog",
  "CampaignHistory",
  "MarketingCampaign",
  "MarketingPackage",
  "MarketingRequest",
  "MembershipPackage",
  "MembershipRecord",
  "MembershipRequest",
  "Partnership",
  "PartnershipParticipant",
  "Property",
  "PropertyPerformance",
  "Provider",
  "Transaction",
];

async function request(entityName, { method = "GET", query = {}, body } = {}) {
  const params = new URLSearchParams();
  if (query.sort) params.set("sort", query.sort);
  if (query.limit) params.set("limit", String(query.limit));
  if (query.filter && Object.keys(query.filter).length) params.set("filter", JSON.stringify(query.filter));
  if (query.id) params.set("id", query.id);
  const suffix = params.size ? `?${params}` : "";
  const response = await fetch(`/api/data/${encodeURIComponent(entityName)}${suffix}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error || `Unable to access ${entityName} data.`);
  }
  return payload;
}

function createEntity(entityName) {
  return {
    async list(options = {}) {
      return request(entityName, {
        query: { sort: options.sort || "-created_date", limit: options.limit || 500 },
      });
    },
    async filter(query = {}, options = {}) {
      return request(entityName, {
        query: { filter: query, sort: options.sort || "-created_date", limit: options.limit || 500 },
      });
    },
    async count(query = {}) {
      const rows = await request(entityName, { query: { filter: query, limit: 1000 } });
      return Array.isArray(rows) ? rows.length : 0;
    },
    async get(id) {
      const rows = await request(entityName, { query: { filter: { id }, limit: 1 } });
      return rows?.[0] || null;
    },
    async create(data) {
      return request(entityName, { method: "POST", body: data });
    },
    async update(id, data) {
      return request(entityName, { method: "PATCH", query: { id }, body: data });
    },
    async delete(id) {
      return request(entityName, { method: "DELETE", query: { id } });
    },
  };
}

export const dataStore = {
  entities: Object.fromEntries(ENTITY_NAMES.map((entityName) => [entityName, createEntity(entityName)])),
};

export async function fetchAll(entity, sort = "-created_date", limit = 500) {
  const result = await entity.list({ sort, limit });
  return result?.items ?? (Array.isArray(result) ? result : []);
}

export async function fetchWhere(entity, query, sort = "-created_date", limit = 500) {
  const result = await entity.filter(query, { sort, limit });
  return result?.items ?? (Array.isArray(result) ? result : []);
}

export function countWhere(entity, query = {}) {
  return entity.count(query);
}

export function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function indexById(records = []) {
  return records.reduce((map, record) => {
    map[record.id] = record;
    return map;
  }, {});
}
