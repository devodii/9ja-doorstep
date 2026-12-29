import { Portal } from "@/components/portal";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Portal roles={["admin", "staff"]}>{children}</Portal>;
}
