import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { ViewTabs } from "./view-tabs";

export default { title: "Components/ViewTabs" } satisfies Meta;

function Demo() {
  const [value, setValue] = useState("all");

  return (
    <ViewTabs
      value={value}
      onValueChange={setValue}
      tabs={[
        { value: "all", label: "All", count: 40 },
        { value: "stuck", label: "Stuck", count: 4 },
        { value: "late", label: "Late", count: 12 },
      ]}
    />
  );
}

export const Default: StoryObj = { render: () => <Demo /> };
