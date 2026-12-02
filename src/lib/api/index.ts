import { IS_DEMO_MODE, type FloodGuardApi } from "@/lib/api/client";
import { mockApi } from "@/lib/api/mock-adapter";
import { httpApi } from "@/lib/api/http-adapter";

/** Single entry point used by UI code. Demo mode is the default. */
export const api: FloodGuardApi = IS_DEMO_MODE ? mockApi : httpApi;

export { IS_DEMO_MODE, API_BASE_URL } from "@/lib/api/client";
