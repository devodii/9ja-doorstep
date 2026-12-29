import type { Metadata } from "next";

import { ApiKeys } from "@/components/api-keys";
import { Webhooks } from "@/components/webhooks";

export const metadata: Metadata = { title: "Developers" };

export default function Page() {
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <ApiKeys />
      </section>
      <section className="space-y-4">
        <Webhooks sandbox={process.env.WEBHOOK_MODE !== "live"} />
      </section>
    </div>
  );
}
