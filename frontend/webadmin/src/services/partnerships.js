import { dataStore, fetchAll, fetchWhere } from "@/services/api";

const Partnerships = () => dataStore.entities.Partnership;
const Participants = () => dataStore.entities.PartnershipParticipant;

export const listPartnerships = () => fetchAll(Partnerships(), "-created_date", 300);
export const getPartnership = (id) => Partnerships().get(id);
export const createPartnership = (data) => Partnerships().create(data);
export const updatePartnership = (id, data) => Partnerships().update(id, data);

export const listParticipants = () => fetchAll(Participants(), "-created_date", 500);
export const listParticipantsByPartnership = (partnershipId) =>
  fetchWhere(Participants(), { partnership_id: partnershipId });
export const createParticipant = (data) => Participants().create(data);
export const updateParticipant = (id, data) => Participants().update(id, data);

export const PARTNERSHIP_STATUSES = ["active", "pending", "completed", "cancelled"];
export const PARTICIPANT_STATUSES = ["active", "completed", "withdrawn"];