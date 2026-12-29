"use client";

import * as React from "react";

import { CheckIcon, CircleNotchIcon, CopyIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { useCopy } from "../hooks/use-copy";
import { Button } from "../ui/button";

export function SecretValue({
  reveal,
  label = "secret",
  className,
  ...props
}: React.ComponentProps<"div"> & { reveal: () => Promise<string>; label?: string }) {
  const [value, setValue] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const { copied, copy } = useCopy();
  const Toggle = busy ? CircleNotchIcon : value === null ? EyeIcon : EyeSlashIcon;
  const Copy = copied ? CheckIcon : CopyIcon;

  const toggle = async () => {
    if (value !== null) return setValue(null);
    setBusy(true);
    try {
      setValue(await reveal());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div {...props} className={cn("flex items-center gap-1 rounded-lg bg-muted/60 py-1 pr-1 pl-3", className)}>
      <code
        className={cn("min-w-0 flex-1 truncate text-sm", value === null && "tracking-widest text-muted-foreground")}
      >
        {value ?? "••••••••"}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`${value === null ? "Show" : "Hide"} ${label}`}
        disabled={busy}
        onClick={toggle}
      >
        <Toggle className={cn(busy && "animate-spin")} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${label}`}
        onClick={async () => copy(value ?? (await reveal()), "Copied to clipboard")}
      >
        <Copy className={cn(copied && "text-success")} />
      </Button>
    </div>
  );
}
