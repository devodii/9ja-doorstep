import { postAccount } from "@/actions/account";
import { type Principal, runAs, setPassword } from "@/actions/auth";
import { postZone } from "@/actions/branch";
import { postMerchant } from "@/actions/merchant";
import { assignRider, postCall, postComment, postOrder, setStatus } from "@/actions/order";
import { execute } from "@/lib/action-handler";
import type { OrderStatus, Role } from "@/lib/status";

import { db } from ".";
import { accounts, branches } from "./schema";

const PASSWORD = "password123";

const ZONES = [
  "Rumuokoro",
  "Rumuigbo",
  "Rumuola",
  "Rumuomasi",
  "Rumuodara",
  "Rukpokwu",
  "Eliozu",
  "Eneka",
  "Igwuruta",
  "Omagwa",
  "Choba",
  "Aluu",
  "Ozuoba",
  "Rumuosi",
  "Mgbuoba",
  "NTA Road",
  "Ada George",
  "Iwofe",
  "Rumuolumeni",
  "Mile 3 Diobu",
  "Mile 4 Rumueme",
  "D-Line",
  "GRA",
  "Old GRA",
  "Town",
  "Borokiri",
  "Eagle Island",
  "Trans Amadi",
  "Woji",
  "Elelenwo",
  "Abuloma",
  "Peter Odili",
  "Akpajo",
  "Eleme",
  "Oyigbo",
  "Elimgbu",
  "Atali",
  "Igbo-Etche",
  "Etche",
];

const RECIPIENTS = ["Ada Okafor", "Tamuno George", "Blessing Eze", "Ibiso Hart", "Chidi Nwosu", "Ngozi Amadi"];
const PRODUCTS = [
  ["Body lotion", "skin-care/vaseline-men-body-and-face-lotion"],
  ["Cooking oil", "groceries/cooking-oil"],
  ["Hand blender", "kitchen-accessories/hand-blender"],
  ["Smart watch", "mobile-accessories/apple-watch-series-4-gold"],
  ["Handbag", "womens-bags/women-handbag-black"],
  ["Red shoes", "womens-shoes/red-shoes"],
  ["Phone charger", "mobile-accessories/apple-iphone-charger"],
];

const avatar = (seed: string) => `https://api.dicebear.com/9.x/notionists/svg?backgroundColor=d1f4e0&seed=${seed}`;

const PLAN: [OrderStatus, number][] = [
  ["pending", 8],
  ["booked", 10],
  ["in_transit", 6],
  ["delivered", 9],
  ["failed", 5],
  ["cancelled", 2],
];

const [branch] = await db
  .insert(branches)
  .values({ code: "PH", name: "Port Harcourt", state: "Rivers", opensAt: "09:00", closesAt: "16:00" })
  .returning();

const [admin] = await db
  .insert(accounts)
  .values({
    role: "admin",
    name: "Admin",
    phone: "+2348030000001",
    email: "admin@9jadoorstep.test",
    image: avatar("admin"),
    branchId: branch.id,
    emailVerified: true,
  })
  .returning();
await setPassword(admin.id, PASSWORD);

const as = (role: Role, name: string, accountId: string, merchantId: string | null = null): Principal => ({
  kind: "session",
  role,
  accountId,
  merchantId,
  branchId: role === "merchant" ? null : branch.id,
  label: `${name} (${role})`,
});

await runAs(as("admin", admin.name, admin.id), async () => {
  const zones = [];
  for (const name of ZONES) zones.push(await execute(postZone({ branchId: branch.id, name })));
  await execute(postZone({ branchId: branch.id, name: "Outside service area", isServiceable: false }));

  let line = 2;
  const create = async (role: Role, name: string, merchantId?: string) => {
    const phone = `08030000${String(line++).padStart(3, "0")}`;
    const branchId = role === "merchant" ? undefined : branch.id;
    const email = `${name.toLowerCase().replaceAll(" ", ".")}@9jadoorstep.test`;
    const image = avatar(encodeURIComponent(name));
    const account = await execute(
      postAccount({ role, name, email, phone, image, merchantId, branchId, password: PASSWORD })
    );

    return { ...account, name };
  };

  await create("staff", "Joy Wike");
  await create("staff", "Emeka Obi");
  const riders = [];
  for (const name of ["Sunday Pepple", "Victor Ibe", "Kelechi Uche", "Boma Jack", "Femi Ade"]) {
    riders.push(await create("rider", name));
  }

  const merchants = [];
  for (const [name, code] of [
    ["Moadop", "MOA"],
    ["Multinofy", "MUL"],
  ]) {
    const merchant = await execute(postMerchant({ name, code }));
    merchants.push({ ...merchant, account: await create("merchant", `${name} desk`, merchant.id) });
  }

  const statuses = PLAN.flatMap(([status, count]) => Array<OrderStatus>(count).fill(status));

  for (const [i, status] of statuses.entries()) {
    const merchant = merchants[i % merchants.length];
    const rider = riders[i % riders.length];
    const [product, photo] = PRODUCTS[i % PRODUCTS.length];
    const scheduledAt = new Date(Date.now() + ((i % 5) - 2) * 6 * 60 * 60 * 1000);

    const order = await execute(
      postOrder({
        merchantId: merchant.id,
        externalRef: `${merchant.code}-${1000 + i}`,
        recipientName: RECIPIENTS[i % RECIPIENTS.length],
        recipientPhone: `0809${String(1000000 + i).padStart(7, "0")}`,
        address: `${10 + i} ${zones[i % zones.length].name} Road`,
        zoneId: zones[i % zones.length].id,
        items: [{ name: product, qty: 1 + (i % 3) }],
        image: `https://cdn.dummyjson.com/product-images/${photo}/thumbnail.webp`,
        codAmount: 5000 + (i % 8) * 2500,
        scheduledAt,
        deadlineAt: new Date(scheduledAt.getTime() + 4 * 60 * 60 * 1000),
        isUrgent: i % 7 === 0,
      })
    );

    await execute(postCall(order.ref, order.recipientPhone));

    if (status === "pending") {
      if (i % 2) await execute(setStatus(order.ref, { status, statusReason: "not_picking_calls" }));
      continue;
    }

    if (status === "cancelled") {
      await execute(setStatus(order.ref, { status, statusReason: "customer_cancelled" }));
      continue;
    }

    await execute(setStatus(order.ref, { status: "booked" }));
    if (status !== "booked" || i % 2) await execute(assignRider(order.ref, { riderId: rider.id }));
    if (status === "booked") continue;

    await runAs(as("rider", rider.name, rider.id), async () => {
      await execute(setStatus(order.ref, { status: "in_transit" }));
      if (status === "delivered") await execute(setStatus(order.ref, { status }));
      if (status === "failed") {
        await execute(setStatus(order.ref, { status, statusReason: "customer_not_at_location" }));
        await execute(postComment(order.ref, { body: "Gate was locked, nobody picked up.", visibility: "internal" }));
      }
    });
  }
});

await db.$client.end();
