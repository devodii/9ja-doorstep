"use client";

import { useRouter } from "next/navigation";

import { Button, Form, PasswordField, Separator, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { ArrowRightIcon, CircleNotchIcon, GoogleLogoIcon } from "@phosphor-icons/react";

import { login } from "@/actions/session";
import { execute } from "@/lib/action-handler";
import { loginSchema } from "@/lib/schemas";
import { ROLE_HOME } from "@/lib/status";

export function LoginForm({ next, error }: { next?: string; error?: string }) {
  const router = useRouter();
  const form = useZodForm(loginSchema, { defaultValues: { email: "", password: "" } });
  const busy = form.formState.isSubmitting || form.formState.isSubmitSuccessful;

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" data-tone="danger" className="rounded-md border tone-surface px-3 py-2 text-sm">
          {error}
        </p>
      )}
      <Button asChild variant="outline" size="lg" className="w-full">
        <a href="/api/auth/google">
          <GoogleLogoIcon weight="bold" />
          Continue with Google
        </a>
      </Button>
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Separator className="flex-1" />
        or
        <Separator className="flex-1" />
      </div>
      <Form
        form={form}
        onSubmit={async (values) => {
          const { role } = await execute(login(values));
          router.replace(next ?? ROLE_HOME[role]);
        }}
      >
        <TextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          className="h-11"
        />
        <PasswordField control={form.control} name="password" label="Password" className="h-11" />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <CircleNotchIcon className="animate-spin" /> : "Sign in"}
          {!busy && <ArrowRightIcon />}
        </Button>
      </Form>
    </div>
  );
}
