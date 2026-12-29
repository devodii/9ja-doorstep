import type { Metadata } from "next";

import { OrderDetail } from "@/components/order-detail";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).ref };
}

export default async function Page({ params }: Props) {
  return <OrderDetail orderRef={(await params).ref} />;
}
