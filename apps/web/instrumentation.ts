export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "development") return;

  const { processOutbox, raiseAlerts } = await import("@/actions/outbox");
  setInterval(() => void processOutbox().catch(console.error), 5_000);
  setInterval(() => void raiseAlerts().catch(console.error), 5 * 60_000);
}
