import * as React from "react";

import { cn } from "cn";

type PageHeaderProps = Omit<React.ComponentProps<"header">, "title"> & {
  title: React.ReactNode;
  description?: React.ReactNode;
};

export function PageHeader({ title, description, children, className, ...props }: PageHeaderProps) {
  return (
    <header {...props} className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0 space-y-1">
        <h1 className="font-display text-3xl leading-none md:text-4xl">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>input]:flex-1">{children}</div>
      )}
    </header>
  );
}
