import type { Metadata } from "next";

import { Chip, CodeBlock, PageHeader } from "@9ja-doorstep/shared-ui";

import { endpoints } from "@/actions/api";
import { PublicFrame } from "@/components/public-frame";

export const metadata: Metadata = { title: "API docs" };

const TONE = { GET: "info", POST: "success", PATCH: "warning", DELETE: "danger" } as const;

const example = (url: string) => [
  {
    title: "Create an order",
    code: `curl -X POST ${url}/orders \\
  -H "Authorization: Bearer $API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: cart-1042" \\
  -d '{
    "externalRef": "cart-1042",
    "recipientName": "Ada Okafor",
    "recipientPhone": "08031234567",
    "address": "12 Aba Road, Rumuola",
    "items": [{ "name": "Body lotion", "qty": 2 }],
    "codAmount": 15000
  }'`,
  },
  { title: "Get an order", code: `curl ${url}/orders/PH-000001 \\\n  -H "Authorization: Bearer $API_KEY"` },
  { title: "List events", code: `curl "${url}/events?after=0" \\\n  -H "Authorization: Bearer $API_KEY"` },
];

export default function Page() {
  const url = `${process.env.APP_URL ?? ""}/api/v1`;

  return (
    <PublicFrame>
      <PageHeader title="API" description="Send your key as a bearer token. Lists return data and next_cursor." />
      <CodeBlock language="bash">{url}</CodeBlock>
      <p className="text-sm text-muted-foreground">
        Errors look like {`{ "error": { "code", "message", "details" } }`}. Each key can make 600 requests a minute.{" "}
        <a href="/api/v1/openapi.json" className="font-medium text-foreground underline">
          OpenAPI file
        </a>
      </p>
      {example(url).map(({ title, code }) => (
        <section key={title} className="space-y-2">
          <h2 className="font-display text-2xl">{title}</h2>
          <CodeBlock language="bash">{code}</CodeBlock>
        </section>
      ))}
      <h2 className="font-display text-2xl">Endpoints</h2>
      <ul className="divide-y rounded-xl border bg-card">
        {endpoints().map(({ method, path, summary, action }) => (
          <li key={method + path} className="flex flex-wrap items-center gap-2 p-3">
            <Chip tone={TONE[method]}>{method}</Chip>
            <code className="text-sm">{path}</code>
            <span className="ml-auto text-sm text-muted-foreground">
              {summary}
              {action.roles && !action.roles.includes("merchant") && " · admin keys"}
              {action.roles === null && " · no key"}
            </span>
          </li>
        ))}
      </ul>
    </PublicFrame>
  );
}
