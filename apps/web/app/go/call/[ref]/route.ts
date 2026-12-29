import { type NextRequest, NextResponse } from "next/server";

import { postCall, retrieveOrders } from "@/actions/order";
import { execute } from "@/lib/action-handler";

export async function GET(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const order = (await execute(retrieveOrders({ ref }))).data[0];
  const phone = req.nextUrl.searchParams.get("n") === "2" ? order?.recipientPhone2 : order?.recipientPhone;
  if (!phone) return new NextResponse("Not found", { status: 404 });

  await execute(postCall(ref, phone));

  return new NextResponse(null, { status: 302, headers: { Location: `tel:${phone}` } });
}
