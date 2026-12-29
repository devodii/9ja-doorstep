import { redirect } from "next/navigation";

import { resolvePrincipal } from "@/actions/auth";
import { ROLE_HOME } from "@/lib/status";

export default async function HomePage() {
  const auth = await resolvePrincipal();

  redirect(auth ? ROLE_HOME[auth.role] : "/login");
}
