import { format } from "date-fns";

import { Portal } from "@/components/portal";
import { RiderSync } from "@/components/rider-sync";
import { lagos } from "@/lib/time";

export default function Layout({ children }: { children: React.ReactNode }) {
  const today = format(lagos(), "MM-dd");
  const christmas = today >= "12-01" || today <= "01-06";

  return (
    <div data-season={christmas ? "christmas" : undefined} className="contents">
      <Portal roles={["rider"]}>
        <RiderSync />
        {children}
      </Portal>
    </div>
  );
}
