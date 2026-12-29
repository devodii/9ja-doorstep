import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@9ja-doorstep/shared-ui";

import { resolvePrincipal } from "@/actions/auth";
import { Deliveries } from "@/components/deliveries";

export const metadata: Metadata = { title: "Message queue" };

export default async function Page() {
  const auth = await resolvePrincipal();
  if (auth?.role !== "admin") redirect("/staff");

  return (
    <>
      <PageHeader title="Message queue" description="Every webhook and text message, and how it went." />
      <Deliveries />
    </>
  );
}
