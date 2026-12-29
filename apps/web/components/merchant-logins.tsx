"use client";

import { Button, Form, PasswordField, Person, PhoneField, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { z } from "zod";

import { postAccount, retrieveAccounts } from "@/actions/account";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { zNewAccount } from "@/lib/api/zod.gen";

const loginForm = zNewAccount.pick({ name: true, email: true, phone: true, password: true });

export function MerchantLogins({ merchantId }: { merchantId: string }) {
  const accounts = useActionQuery(["accounts", "merchant"], () => retrieveAccounts({ role: "merchant" }));
  const form = useZodForm(loginForm, { defaultValues: { name: "", email: "", phone: "", password: "" } });
  const add = useAction(
    (values: z.output<typeof loginForm>) => postAccount({ ...values, role: "merchant", merchantId }),
    { invalidate: [["accounts"]], successMsg: "Login added", onSuccess: () => form.reset() }
  );
  const logins = accounts.data?.filter((account) => account.merchantId === merchantId) ?? [];

  return (
    <div className="space-y-4 border-t pt-4">
      <h3 className="font-display text-xl">Logins</h3>
      {logins.map((login) => (
        <Person key={login.id} name={login.name} image={login.image} description={login.email} />
      ))}
      <Form form={form} onSubmit={(values) => add.mutate(values)}>
        <TextField control={form.control} name="name" label="Full name" />
        <TextField control={form.control} name="email" label="Email" type="email" />
        <PhoneField control={form.control} name="phone" label="Phone" />
        <PasswordField control={form.control} name="password" label="Password" autoComplete="new-password" />
        <Button type="submit" variant="outline" className="w-full" disabled={add.isPending}>
          Add login
        </Button>
      </Form>
    </div>
  );
}
