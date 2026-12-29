"use client";

import { useRouter } from "next/navigation";

import { Button, Form, PasswordField, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { ArrowRightIcon, CircleNotchIcon, LockKeyIcon, UserIcon } from "@phosphor-icons/react";

import { login } from "@/actions/session";
import { execute } from "@/lib/action-handler";
import { loginSchema } from "@/lib/schemas";
import { ROLE_HOME } from "@/lib/status";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const form = useZodForm(loginSchema, { defaultValues: { identifier: "", password: "" } });
  const busy = form.formState.isSubmitting || form.formState.isSubmitSuccessful;

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const { role } = await execute(login(values));
        router.replace(next ?? ROLE_HOME[role]);
      }}
    >
      <TextField
        control={form.control}
        name="identifier"
        label="Phone or email"
        icon={UserIcon}
        autoComplete="username"
        placeholder="0803 000 0001"
        className="h-11"
      />
      <PasswordField control={form.control} name="password" label="Password" icon={LockKeyIcon} className="h-11" />
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? <CircleNotchIcon className="animate-spin" /> : "Sign in"}
        {!busy && <ArrowRightIcon />}
      </Button>
    </Form>
  );
}
