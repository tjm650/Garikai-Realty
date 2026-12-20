import { createClient } from "@base44/sdk";
const appId = import.meta.env.VITE_BASE44_APP_ID;
if (!appId) throw new Error("VITE_BASE44_APP_ID is required. Link this frontend to the Garikai Realty Base44 app.");
export const base44 = createClient({ appId });
