import { webhookSecret } from "@/actions/outbox";
import { signature } from "@/lib/webhook-signature";

export async function POST(req: Request) {
  if (process.env.WEBHOOK_MODE === "live") return new Response(null, { status: 404 });
  if (new URL(req.url).searchParams.get("target")?.includes("fail")) return new Response(null, { status: 500 });

  const secret = await webhookSecret(req.headers.get("x-9jd-endpoint") ?? "");
  const sent = req.headers.get("x-9jd-signature") ?? "";
  const at = Number(sent.match(/^t=(\d+),/)?.[1]);
  const valid = !!secret && sent === signature(secret, await req.text(), at);

  return new Response(null, { status: valid ? 200 : 401 });
}
