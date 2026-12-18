import { IS_DEMO_MODE, type FloodGuardApi } from "@/lib/api/client";
import { mockApi } from "@/lib/api/mock-adapter";
import { httpApi } from "@/lib/api/http-adapter";

/**
 * Single entry point used by UI code.
 *
 * - Demo mode (NEXT_PUBLIC_DEMO_MODE=true): every method uses the mock adapter.
 * - Real mode: assess/getHealth/getModelInfo/getTehsilSummaries/getTehsilGeometry
 *   call the Flask API; methods the backend does not implement (locations, focus
 *   areas, historical events, reports, exposure, report generation) stay on the
 *   local mock adapter and remain clearly labelled demo in the UI. This avoids
 *   404s against endpoints that do not exist on the backend.
 */
const hybridApi: FloodGuardApi = {
  ...mockApi,
  ...httpApi,
};

export const api: FloodGuardApi = IS_DEMO_MODE ? mockApi : hybridApi;

export { IS_DEMO_MODE, API_BASE_URL } from "@/lib/api/client";
