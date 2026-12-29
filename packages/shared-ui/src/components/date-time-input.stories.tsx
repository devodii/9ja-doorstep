import * as React from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { DateTimeInput } from "./date-time-input";
import { TimeSelect } from "./time-select";

const meta = { title: "Inputs/DateTime" } satisfies Meta;

export default meta;

function Demo() {
  const [at, setAt] = React.useState<string | null>("2026-12-30T10:30");
  const [time, setTime] = React.useState("09:00");

  return (
    <div className="max-w-md space-y-4">
      <DateTimeInput value={at} onChange={setAt} />
      <TimeSelect value={time} onChange={setTime} />
    </div>
  );
}

export const Default: StoryObj = { render: () => <Demo /> };
