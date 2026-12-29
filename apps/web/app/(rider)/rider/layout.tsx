import { Portal } from "@/components/portal";
import { lagosSeason } from "@/lib/time";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div data-season={lagosSeason()} className="contents">
      <Portal roles={["rider"]}>{children}</Portal>
    </div>
  );
}
