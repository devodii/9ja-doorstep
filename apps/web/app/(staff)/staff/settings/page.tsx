import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { resolvePrincipal } from "@/actions/auth";
import { Settings } from "@/components/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const auth = await resolvePrincipal();
  if (auth?.role !== "admin") redirect("/staff");

  return <Settings />;
}
