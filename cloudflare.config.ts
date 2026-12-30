import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "swahivo-logistics",
    domains: ["swahivo.com", "www.swahivo.com"],
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-30",
    compatibilityFlags: ["nodejs_compat"],
    env: {
      BUCKET: bindings.r2({ name: "swahivo-logistics-files" }),
      DATABASE_URL: bindings.secret(),
      NEON_AUTH_BASE_URL: bindings.secret(),
      NEON_AUTH_JWKS_URL: bindings.secret(),
      MAPBOX_PUBLIC_TOKEN: bindings.secret(),
      PREVIEW_ACCESS_PASSWORD: bindings.secret(),
    },
  },
});
