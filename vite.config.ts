import vinext from "vinext";
import { defineConfig, loadEnv } from "vite";
import { readExecutionProfile } from "./scripts/execution-profile.mjs";
import { configureToolEnvironment } from "./scripts/tool-environment.mjs";
import { sites } from "./scripts/vite/sites-vite-plugin";

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const managedLinux = readExecutionProfile() === "managed-linux";
const neonAuthWorkerCompatibility = {
  name: "neon-auth-worker-global-scope-compatibility",
  enforce: "pre" as const,
  transform(source: string, id: string) {
    if (!id.replaceAll("\\", "/").endsWith("/node_modules/@neon/auth/dist/adapter-core.js")) return null;
    const original = "const CURRENT_TAB_CLIENT_ID = crypto.randomUUID();";
    if (!source.includes(original)) return null;
    return source.replace(original, 'const CURRENT_TAB_CLIENT_ID = typeof globalThis.window === "undefined" ? "server" : crypto.randomUUID();');
  },
};

export default defineConfig(async ({ mode }) => {
  const publicEnv = loadEnv(mode, process.cwd(), "");
  configureToolEnvironment(process.cwd());

  // Load the Cloudflare integration after the local environment is configured.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    define: {
      "import.meta.env.VITE_NEON_AUTH_URL": JSON.stringify(
        publicEnv.VITE_NEON_AUTH_URL || publicEnv.NEON_AUTH_BASE_URL || process.env.NEON_AUTH_BASE_URL || "",
      ),
    },
    server: {
      host: managedLinux ? "0.0.0.0" : "127.0.0.1",
      ...(managedLinux ? { allowedHosts: ["terminal.local"] } : {}),
      strictPort: true,
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/.sites-runtime/**",
        ],
      },
      watch: {
        ignored: ["**/.sites-runtime/**"],
        ...(isCodexSeatbeltSandbox
          ? { useFsEvents: false, usePolling: true }
          : {}),
      },
    },
    plugins: [
      neonAuthWorkerCompatibility,
      vinext(),
      sites({ portable: !managedLinux }),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
      }),
    ],
  };
});
