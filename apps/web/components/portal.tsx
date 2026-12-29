import { redirect } from "next/navigation";

import { retrieveAccounts } from "@/actions/account";
import { resolvePrincipal } from "@/actions/auth";
import { execute } from "@/lib/action-handler";
import { ROLE_HOME, type Role } from "@/lib/status";

import { PortalShell } from "./portal-shell";

export async function Portal({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const auth = await resolvePrincipal();
  if (!auth) redirect("/login");
  if (!roles.includes(auth.role)) redirect(ROLE_HOME[auth.role]);

  const [account] = await execute(retrieveAccounts({ id: auth.accountId! }));

  return (
    <PortalShell role={auth.role} name={account.name} image={account.image}>
      {children}
    </PortalShell>
  );
}
