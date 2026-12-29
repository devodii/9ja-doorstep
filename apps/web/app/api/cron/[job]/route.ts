import { createHash, timingSafeEqual } from "node:crypto";

import { deliverWebhooks, raiseAlerts } from "@/actions/notify";

const JOBS: Record<string, () => Promise<number>> = { webhooks: deliverWebhooks, alerts: raiseAlerts };
const digest = (value: string) => createHash("sha256").update(value).digest();

export async function POST(req: Request, { params }: { params: Promise<{ job: string }> }) {
  const secret = process.env.CRON_SECRET;
  const sent = req.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(sent), digest(`Bearer ${secret}`))) return new Response(null, { status: 401 });

  const job = JOBS[(await params).job];
  if (!job) return new Response(null, { status: 404 });

  return Response.json({ count: await job() });
}
