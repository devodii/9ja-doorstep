import type { Metadata } from "next";

import { CodeBlock, PageHeader } from "@9ja-doorstep/shared-ui";

import { PublicFrame } from "@/components/public-frame";
import { WEBHOOK_EVENTS } from "@/lib/status";

export const metadata: Metadata = { title: "Webhook docs" };

const PAYLOAD = JSON.stringify(
  {
    id: "evt_1042",
    type: "order.delivered",
    createdAt: "2026-12-29T14:05:00.000Z",
    data: {
      ref: "PH-000123",
      externalRef: "cart-1042",
      status: "delivered",
      reason: null,
      note: null,
      rider: { name: "Sunday Pepple" },
      codAmount: 15000,
      collectedAmount: 15000,
      attempts: 1,
      scheduledAt: null,
      trackingUrl: "https://example.com/t/abc",
    },
  },
  null,
  2
);

const VERIFY = `import { createHmac, timingSafeEqual } from "node:crypto";

export function verify(secret, rawBody, header) {
  const { t, v1 } = Object.fromEntries(header.split(",").map((part) => part.split("=")));
  const expected = createHmac("sha256", secret).update(\`\${t}.\${rawBody}\`).digest("hex");
  const fresh = Math.abs(Date.now() / 1000 - Number(t)) < 300;

  return fresh && v1?.length === expected.length && timingSafeEqual(Buffer.from(v1), Buffer.from(expected));
}`;

export default function Page() {
  return (
    <PublicFrame>
      <PageHeader title="Webhooks" description="A signed POST to your server for each event you subscribe to." />
      <p className="text-sm text-muted-foreground">
        Endpoints must use https. Reply with a 2xx within 10 seconds. Otherwise we try again after 1 minute, 5 minutes,
        30 minutes, 2 hours and 12 hours, then stop. The same event can arrive twice, so use its id to skip repeats.
      </p>
      <h2 className="font-display text-2xl">Events</h2>
      <ul className="flex flex-wrap gap-2">
        {WEBHOOK_EVENTS.map((event) => (
          <li key={event} className="rounded-md border bg-card px-2 py-1">
            <code className="text-xs">{event}</code>
          </li>
        ))}
      </ul>
      <h2 className="font-display text-2xl">Payload</h2>
      <CodeBlock language="json">{PAYLOAD}</CodeBlock>
      <h2 className="font-display text-2xl">Check the signature</h2>
      <p className="text-sm text-muted-foreground">
        The X-9JD-Signature header is t=&lt;unix time&gt;,v1=&lt;HMAC SHA-256 of &quot;time.body&quot;&gt;. Use the raw
        body, before any JSON parsing.
      </p>
      <CodeBlock language="typescript" filename="verify.js">
        {VERIFY}
      </CodeBlock>
    </PublicFrame>
  );
}
