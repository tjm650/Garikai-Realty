const STORAGE_KEY = "garikai-realty-admin-preview-v1";

const ENTITY_NAMES = [
  "AdminAccount",
  "AuditLog",
  "CampaignHistory",
  "EmailLog",
  "MarketingCampaign",
  "MarketingPackage",
  "MarketingRequest",
  "MembershipPackage",
  "MembershipRecord",
  "Partnership",
  "PartnershipParticipant",
  "PerformanceReport",
  "Property",
  "PropertyPerformance",
  "Provider",
  "Transaction",
];

function readStore() {
  const serialized = window.localStorage.getItem(STORAGE_KEY);
  if (!serialized) return {};

  const store = JSON.parse(serialized);
  if (!store || typeof store !== "object" || Array.isArray(store)) {
    throw new Error("Local preview data has an invalid format.");
  }
  return store;
}

function readRecords(entityName) {
  const records = readStore()[entityName] || [];
  if (!Array.isArray(records)) {
    throw new Error(`Local preview data for ${entityName} is invalid.`);
  }
  return records;
}

function writeRecords(entityName, records) {
  const store = readStore();
  store[entityName] = records;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function sortAndLimit(records, { sort = "-created_date", limit = 500 } = {}) {
  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;
  return [...records]
    .sort((left, right) => {
      const a = left[field] ?? "";
      const b = right[field] ?? "";
      const comparison =
        typeof a === "number" && typeof b === "number"
          ? a - b
          : String(a).localeCompare(String(b), undefined, {
              numeric: true,
              sensitivity: "base",
            });
      return descending ? -comparison : comparison;
    })
    .slice(0, limit);
}

function createEntity(entityName) {
  return {
    async list(options) {
      return sortAndLimit(readRecords(entityName), options);
    },
    async filter(query = {}, options) {
      const filtered = readRecords(entityName).filter((record) =>
        Object.entries(query).every(([key, value]) => record[key] === value),
      );
      return sortAndLimit(filtered, options);
    },
    async count(query = {}) {
      return readRecords(entityName).filter((record) =>
        Object.entries(query).every(([key, value]) => record[key] === value),
      ).length;
    },
    async get(id) {
      return readRecords(entityName).find((record) => record.id === id) || null;
    },
    async create(data) {
      const now = new Date().toISOString();
      const record = {
        ...data,
        id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
        created_date: now,
        updated_date: now,
      };
      writeRecords(entityName, [...readRecords(entityName), record]);
      return record;
    },
    async update(id, data) {
      const records = readRecords(entityName);
      const index = records.findIndex((record) => record.id === id);
      if (index < 0) {
        throw new Error(`${entityName} record ${id} was not found.`);
      }

      const updated = {
        ...records[index],
        ...data,
        id,
        updated_date: new Date().toISOString(),
      };
      records[index] = updated;
      writeRecords(entityName, records);
      return updated;
    },
    async delete(id) {
      const records = readRecords(entityName);
      const filtered = records.filter((record) => record.id !== id);
      if (filtered.length === records.length) {
        throw new Error(`${entityName} record ${id} was not found.`);
      }
      writeRecords(entityName, filtered);
    },
  };
}

export const dataStore = {
  entities: Object.fromEntries(
    ENTITY_NAMES.map((entityName) => [entityName, createEntity(entityName)]),
  ),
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
