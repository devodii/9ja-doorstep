"use client";

import type * as React from "react";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { useCopy } from "../hooks/use-copy";
import { Button } from "../ui/button";

type CopyButtonProps = React.ComponentProps<typeof Button> & { text: string; label: string };

export function CopyButton({ text, label, ...props }: CopyButtonProps) {
  const { copied, copy } = useCopy();
  const Glyph = copied ? CheckIcon : CopyIcon;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={`Copy ${label}`}
      {...props}
      onClick={(e) => {
        e.stopPropagation();
        copy(text, `Copied ${text}`);
      }}
    >
      <Glyph className={cn(copied && "text-success")} />
    </Button>
  );
}
