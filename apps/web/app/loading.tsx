"use client";

import { RiderLoader } from "@9ja-doorstep/shared-ui";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <RiderLoader />
    </div>
  );
}
