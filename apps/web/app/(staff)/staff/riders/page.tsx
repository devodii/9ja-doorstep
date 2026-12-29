import type { Metadata } from "next";
import { Riders } from "@/components/riders";

export const metadata: Metadata = { title: "Riders" };

export default function Page() {
  return <Riders />;
}
