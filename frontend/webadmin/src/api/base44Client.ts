import { createClient } from "@base44/sdk";

// Public Base44 application identifier supplied for Garikai Realty.
const appId = import.meta.env.VITE_BASE44_APP_ID || "6b25536d1561a0438c9b1ea3";

export const base44 = createClient({ appId });
