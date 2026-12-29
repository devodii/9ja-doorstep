import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { resolvePrincipal } from "@/actions/auth";
import { ApiKeys } from "@/components/api-keys";

export const metadata: Metadata = { title: "API keys" };

export default async function Page() {
  const auth = await resolvePrincipal();
  if (auth?.role !== "admin") redirect("/staff");

  return <ApiKeys />;
}
