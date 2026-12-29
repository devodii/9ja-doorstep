import { defineConfig } from "@hey-api/openapi-ts";

const PARSERS = ["count", "email", "phone", "secret", "slug", "url"];
const ALIASES: Record<string, string> = { "date-time": "moment" };

export default defineConfig({
  input: "./openapi/openapi.json",
  output: "lib/api",
  plugins: [
    "@hey-api/typescript",
    {
      name: "zod",
      $resolvers: {
        string(ctx) {
          const format = ctx.schema.format ?? "";
          const parser = ALIASES[format] ?? (PARSERS.includes(format) ? format : undefined);
          if (parser) return ctx.$(ctx.plugin.symbol(parser, { external: "../formats" })) as never;

          const base = ctx.nodes.base;
          if (!format && !ctx.schema.const) ctx.nodes.base = (node) => base(node).attr("trim").call();
        },
        number(ctx) {
          if (ctx.schema.format === "count")
            return ctx.$(ctx.plugin.symbol("count", { external: "../formats" })) as never;
        },
      },
    },
  ],
});
