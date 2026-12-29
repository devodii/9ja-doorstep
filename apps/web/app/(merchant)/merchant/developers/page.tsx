import type { Metadata } from "next";

import { ApiKeys } from "@/components/api-keys";

export const metadata: Metadata = { title: "Developers" };

export default function Page() {
  return <ApiKeys />;
}
