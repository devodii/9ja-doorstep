import { Portal } from "@/components/portal";
import { RiderSync } from "@/components/rider-sync";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Portal roles={["rider"]}>
      <RiderSync />
      {children}
    </Portal>
  );
}
