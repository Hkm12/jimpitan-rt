/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Alamat dasar API, mis. "/api/v1" (default) atau "https://api.contoh.id/api/v1". */
  readonly VITE_API_BASE_URL?: string;
  /** Target proxy dev server untuk /api (default http://127.0.0.1:8000). */
  readonly VITE_BACKEND_URL?: string;
}
