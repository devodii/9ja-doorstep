"use client";

import * as React from "react";

import { toast } from "sonner";

export function useCopy() {
  const [copied, setCopied] = React.useState(false);

  const copy = async (text: string, message: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(message);
    setTimeout(() => setCopied(false), 2000);
  };

  return { copied, copy };
}
