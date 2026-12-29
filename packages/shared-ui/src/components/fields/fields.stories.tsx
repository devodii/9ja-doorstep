import type { Meta, StoryObj } from "@storybook/react-vite";

import { BankIcon, MapPinIcon, MoneyIcon, UserIcon } from "@phosphor-icons/react";
import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";

import { useZodForm } from "../../hooks/use-zod-form";
import { Button } from "../../ui/button";
import { AmountField, Form, MoneyField, PhoneField, SelectField, SwitchField, TextField, TextareaField } from "./index";

export default { title: "Components/Fields" } satisfies Meta;

const schema = z.object({
  name: z.string().min(1, "Enter a name"),
  phone: z.string("Required").refine((v) => isValidPhoneNumber(v, "NG"), "Enter a valid phone number"),
  zone: z.string().min(1, "Pick a zone"),
  address: z.string().min(1, "Enter an address"),
  fee: z.number().nullable(),
  urgent: z.boolean(),
  collected: z.object({
    amount: z
      .number("Enter the amount")
      .nullable()
      .refine((v) => v !== null, "Enter the amount"),
    currency: z.string(),
    method: z.string(),
  }),
});

function Demo() {
  const form = useZodForm(schema, {
    defaultValues: {
      name: "",
      phone: "",
      zone: "",
      address: "",
      fee: 1500,
      urgent: false,
      collected: { amount: null as number | null, currency: "NGN", method: "cash" },
    },
  });

  return (
    <Form form={form} onSubmit={() => {}} className="max-w-sm">
      <TextField control={form.control} name="name" label="Recipient" icon={UserIcon} placeholder="Ada Okafor" />
      <PhoneField control={form.control} name="phone" label="Phone" />
      <SelectField
        control={form.control}
        name="zone"
        label="Zone"
        options={["Rumuokoro", "Choba", "GRA", "D-Line"].map((z) => ({ value: z, label: z }))}
      />
      <TextareaField control={form.control} name="address" label="Address" placeholder="Street, landmark" />
      <AmountField
        control={form.control}
        name="fee"
        label="Delivery fee"
        prefix={<MapPinIcon className="ml-2 size-5 text-muted-foreground" />}
      />
      <SwitchField control={form.control} name="urgent" label="Urgent delivery" />
      <MoneyField
        control={form.control}
        name="collected"
        label="How much did you collect?"
        expected={12500}
        methods={[
          { value: "cash", label: "Cash", icon: MoneyIcon },
          { value: "transfer", label: "Transfer", icon: BankIcon },
        ]}
      />
      <Button type="submit" className="w-full">
        Save
      </Button>
    </Form>
  );
}

export const All: StoryObj = { render: () => <Demo /> };
