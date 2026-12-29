import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  ...next,
  ...typescript,
  globalIgnores([".next/**", "next-env.d.ts", "db/migrations/**", "lib/api/**", "public/sw.js"]),
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }] } },
  {
    files: ["app/**", "components/**", "hooks/**", "integrations/**", "lib/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: ["@/db"] }],
    },
  },
]);
