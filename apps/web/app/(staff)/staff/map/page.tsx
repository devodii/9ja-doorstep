import type { Metadata } from "next";

import { RiderMap } from "@/components/rider-map";

export const metadata: Metadata = { title: "Live map" };

export default function Page() {
  return <RiderMap />;
}
