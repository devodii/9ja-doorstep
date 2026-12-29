import * as React from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { BankIcon, CreditCardIcon, MoneyIcon } from "@phosphor-icons/react";

import { MoneyInput, type MoneyValue } from "./money-input";

export default { title: "Components/MoneyInput" } satisfies Meta;

function Demo({ initial }: { initial: MoneyValue }) {
  const [value, setValue] = React.useState(initial);

  return (
    <MoneyInput
      containerClassName="max-w-sm"
      value={value}
      onChange={setValue}
      expected={12500}
      methods={[
        { value: "cash", label: "Cash", icon: MoneyIcon },
        { value: "transfer", label: "Transfer", icon: BankIcon },
        { value: "pos", label: "POS", icon: CreditCardIcon },
      ]}
    />
  );
}

export const States: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <Demo initial={{ amount: null, currency: "NGN", method: "cash" }} />
      <Demo initial={{ amount: 12500, currency: "NGN", method: "transfer" }} />
      <Demo initial={{ amount: 10000, currency: "NGN", method: "pos" }} />
    </div>
  ),
};
