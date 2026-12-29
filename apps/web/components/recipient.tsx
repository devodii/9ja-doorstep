import { CopyButton } from "@9ja-doorstep/shared-ui";

import { phoneLabel } from "@/lib/phone-label";

export function Recipient({ name, phone }: { name: string | null; phone: string }) {
  const label = phoneLabel(phone);

  return (
    <div className="leading-tight">
      <p className="font-medium">{name ?? "No name"}</p>
      <div className="flex items-center gap-1">
        <p className="text-xs text-muted-foreground tabular-nums">{label}</p>
        <CopyButton text={label.replaceAll(" ", "")} label="phone number" />
      </div>
    </div>
  );
}
