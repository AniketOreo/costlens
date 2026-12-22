import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Enforces the boundaries described in ARCHITECTURE.md.
const forbid = (files, group, message) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  forbid(
    ["lib/engine/**", "lib/pricing/**"],
    ["react", "react-dom", "next", "next/*", "@/app/*", "@/components/*", "@/lib/database/*", "@/lib/intake/*", "@/lib/leads/*", "@/lib/reports/*"],
    "The engine and prices must stay pure: no UI, network, database or AI.",
  ),
  forbid(
    ["components/**"],
    ["@/lib/database/*", "@/lib/*/server*"],
    "Components run in the browser. Call an /api/v1 endpoint instead.",
  ),
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);
