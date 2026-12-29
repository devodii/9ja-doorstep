import type { Metadata } from "next";

import { Settlements } from "@/components/settlements";

export const metadata: Metadata = { title: "Settlements" };

export default function Page() {
  return <Settlements base="/merchant" />;
}
