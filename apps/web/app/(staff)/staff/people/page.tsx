import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { resolvePrincipal } from "@/actions/auth";
import { People } from "@/components/people";

export const metadata: Metadata = { title: "People" };

export default async function Page() {
  const auth = await resolvePrincipal();
  if (auth?.role !== "admin") redirect("/staff");

  return <People />;
}
