"use client";

import * as React from "react";

import { CheckIcon, CircleNotchIcon, CopyIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { Button } from "../ui/button";

export function SecretValue({
  reveal,
  label = "secret",
  className,
  ...props
}: React.ComponentProps<"div"> & { reveal: () => Promise<string>; label?: string }) {
  const [value, setValue] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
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

  const copy = async () => {
    await navigator.clipboard.writeText(value ?? (await reveal()));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Copy ${label}`} onClick={copy}>
        <Copy className={cn(copied && "text-success")} />
      </Button>
    </div>
  );
}
