"use client";

import * as React from "react";

import {
  Button,
  Chip,
  EmptyState,
  Form,
  ImageField,
  Input,
  PageHeader,
  PasswordField,
  Person,
  PhoneField,
  RadioCardsField,
  SecretValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
  SwitchField,
  TextField,
  ViewTabs,
  cn,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import {
  EnvelopeSimpleIcon,
  HeadsetIcon,
  MopedIcon,
  PencilSimpleIcon,
  PhoneIcon,
  ShuffleIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { parsePhoneNumberFromString } from "libphonenumber-js";

import { postAccount, putAccount, retrieveAccounts, retrievePassword } from "@/actions/account";
import { uploadImage } from "@/actions/upload";
import { useAction } from "@/hooks/use-action";
import { execute } from "@/lib/action-handler";
import { accountSchema, newAccountSchema } from "@/lib/schemas";

type Account = Awaited<ReturnType<typeof retrieveAccounts>>[number];

const ROLE_OPTIONS = [
  { value: "rider", label: "Rider", description: "Delivers orders", icon: MopedIcon },
  { value: "staff", label: "Staff", description: "Runs the board", icon: HeadsetIcon },
];
const TABS = [
  { value: "all", label: "Everyone" },
  { value: "staff", label: "Staff" },
  { value: "rider", label: "Riders" },
];

const upload = (file: File) => {
  const form = new FormData();
  form.set("file", file);

  return execute(uploadImage(form));
};

const suggestPassword = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");

function AccountForm({ account, onDone }: { account: Account | null; onDone: () => void }) {
  const form = useZodForm(account ? accountSchema : newAccountSchema, {
    defaultValues: {
      role: account?.role ?? "rider",
      name: account?.name ?? "",
      email: account?.email ?? "",
      phone: account?.phone ?? "",
      image: account?.image ?? null,
      isActive: account?.isActive ?? true,
      password: account ? null : suggestPassword(),
    },
  });
  const save = useAction(
    (values: Parameters<typeof postAccount>[0]): Promise<unknown> =>
      account ? putAccount(account.id, values) : postAccount(values),
    { invalidate: [["accounts"]], successMsg: account ? "Saved" : "Account added", onSuccess: onDone }
  );

  return (
    <Form form={form} onSubmit={(values) => save.mutate(values as Parameters<typeof postAccount>[0])}>
      <RadioCardsField control={form.control} name="role" label="Role" options={ROLE_OPTIONS} />
      <ImageField control={form.control} name="image" label="Photo" shape="circle" upload={upload} />
      <TextField control={form.control} name="name" label="Full name" autoComplete="off" />
      <TextField control={form.control} name="email" label="Email" type="email" autoComplete="off" />
      <PhoneField control={form.control} name="phone" label="Phone" />
      <div className="space-y-1">
        <PasswordField
          control={form.control}
          name="password"
          label={account ? "New password" : "Password"}
          description={account ? "Leave empty to keep the current one" : undefined}
          autoComplete="new-password"
        />
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => form.setValue("password", suggestPassword(), { shouldValidate: true })}
        >
          <ShuffleIcon />
          Suggest one
        </Button>
      </div>
      {account && <SwitchField control={form.control} name="isActive" label="Can sign in" />}
      <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
        {account ? "Save changes" : "Add person"}
      </Button>
    </Form>
  );
}

function AccountCard({ account, onEdit }: { account: Account; onEdit: () => void }) {
  const rider = account.role === "rider";

  return (
    <article className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4", !account.isActive && "opacity-60")}>
      <div className="flex items-start justify-between gap-2">
        <Person
          name={account.name}
          image={account.image}
          description={
            <Chip tone={rider ? "violet" : "info"} icon={rider ? MopedIcon : HeadsetIcon}>
              {rider ? "Rider" : "Staff"}
            </Chip>
          }
        />
        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${account.name}`} onClick={onEdit}>
          <PencilSimpleIcon />
        </Button>
      </div>
      <dl className="space-y-1.5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <EnvelopeSimpleIcon className="shrink-0" />
          <dd className="truncate">{account.email}</dd>
        </div>
        <div className="flex items-center gap-2">
          <PhoneIcon className="shrink-0" />
          <dd>
            <a href={`tel:${account.phone}`} className="hover:text-foreground">
              {parsePhoneNumberFromString(account.phone)?.formatNational() ?? account.phone}
            </a>
          </dd>
        </div>
      </dl>
      {rider && (
        <p className="text-sm">
          <span className="font-medium">{account.inTransit}</span> on the way ·{" "}
          <span className="font-medium">{account.deliveredToday}</span> delivered ·{" "}
          <span className="font-medium">{formatMoney(account.cashToday)}</span> cash today
        </p>
      )}
      <SecretValue
        label={`password for ${account.name}`}
        reveal={() => execute(retrievePassword(account.id))}
        className="mt-auto"
      />
      {!account.isActive && <p className="text-xs text-muted-foreground">Sign in is turned off</p>}
    </article>
  );
}

export function People() {
  const [tab, setTab] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<Account | null>(null);
  const [open, setOpen] = React.useState(false);
  const accounts = useQuery({ queryKey: ["accounts"], queryFn: () => execute(retrieveAccounts()) });

  const crew = (accounts.data ?? []).filter((a) => a.role === "staff" || a.role === "rider");
  const shown = crew.filter(
    (a) =>
      (tab === "all" || a.role === tab) &&
      `${a.name} ${a.email} ${a.phone}`.toLowerCase().includes(search.toLowerCase())
  );
  const edit = (account: Account | null) => {
    setEditing(account);
    setOpen(true);
  };

  return (
    <>
      <PageHeader title="People" description="Staff and riders. Only you can add them.">
        <Input
          type="search"
          aria-label="Search people"
          placeholder="Search name, email or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-60 max-w-full"
        />
        <Button onClick={() => edit(null)}>
          <UserPlusIcon />
          Add person
        </Button>
      </PageHeader>
      <ViewTabs
        value={tab}
        onValueChange={setTab}
        tabs={TABS.map((t) => ({
          ...t,
          count: accounts.data && crew.filter((a) => t.value === "all" || a.role === t.value).length,
        }))}
      />
      {accounts.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          title={accounts.error ? "Couldn't load people" : "Nobody here"}
          description={accounts.error?.message ?? "Add someone or change the search."}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((account) => (
            <AccountCard key={account.id} account={account} onEdit={() => edit(account)} />
          ))}
        </div>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editing ? `Edit ${editing.name}` : "Add a person"}</SheetTitle>
            <SheetDescription>
              {editing ? "Changes apply straight away." : "Share the email and password with them."}
            </SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <AccountForm key={editing?.id ?? "new"} account={editing} onDone={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
