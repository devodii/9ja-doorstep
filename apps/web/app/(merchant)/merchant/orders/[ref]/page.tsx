import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { retrieveOrders } from "@/actions/order";
import { MerchantOrder } from "@/components/merchant-order";
import { execute } from "@/lib/action-handler";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).ref };
}

export default async function Page({ params }: Props) {
  const { ref } = await params;
  const { data } = await execute(retrieveOrders({ ref }));
  if (!data.length) notFound();

  return <MerchantOrder orderRef={ref} />;
}
