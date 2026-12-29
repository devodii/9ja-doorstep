import { retrieveAccounts } from "@/actions/account";
import { retrieveZones } from "@/actions/branch";
import { retrieveMerchants } from "@/actions/merchant";

import { useActionQuery } from "./use-action-query";

export const useMerchants = () => useActionQuery(["merchants"], () => retrieveMerchants());
export const useZones = () => useActionQuery(["zones"], () => retrieveZones());
export const useRiders = () => useActionQuery(["riders"], () => retrieveAccounts({ role: "rider" }));
