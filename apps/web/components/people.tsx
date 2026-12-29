"use client";

import * as React from "react";

import {
  Button,
  Chip,
  type ColumnDef,
  DataTable,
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
  SwitchField,
  TextField,
  ViewTabs,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { HeadsetIcon, MopedIcon, ShuffleIcon, UserPlusIcon } from "@phosphor-icons/react";

import { postAccount, putAccount, retrieveAccounts, retrievePassword } from "@/actions/account";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { upload } from "@/hooks/upload";
import { usePages } from "@/hooks/use-pages";
import { execute } from "@/lib/action-handler";
import { phoneLabel } from "@/lib/phone-label";
import { zAccount, zNewAccount } from "@/lib/api/zod.gen";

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

const suggestPassword = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");

function AccountForm({ account, onDone }: { account: Account | null; onDone: () => void }) {
  const form = useZodForm(account ? zAccount : zNewAccount, {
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

function Role({ account }: { account: Account }) {
  const rider = account.role === "rider";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Chip tone={rider ? "violet" : "info"} icon={rider ? MopedIcon : HeadsetIcon}>
        {rider ? "Rider" : "Staff"}
      </Chip>
      {!account.isActive && <Chip>Sign in off</Chip>}
    </div>
  );
}

const password = (account: Account) => (
  <div onClick={(e) => e.stopPropagation()}>
    <SecretValue
      label={`password for ${account.name}`}
      reveal={() => execute(retrievePassword(account.id))}
      className="w-48"
    />
  </div>
);

const today = (account: Account) =>
  account.role === "rider" ? (
    <p className="text-sm whitespace-nowrap tabular-nums">
      {account.inTransit} out · {account.deliveredToday} done · {formatMoney(account.cashToday)}
    </p>
  ) : (
    <span className="text-muted-foreground">Not a rider</span>
  );

const COLUMNS: ColumnDef<Account>[] = [
  {
    id: "name",
    header: "Person",
    cell: ({ row: { original } }) => (
      <Person name={original.name} image={original.image} description={original.email} />
    ),
  },
  { id: "role", header: "Role", cell: ({ row }) => <Role account={row.original} /> },
  {
    id: "phone",
    header: "Phone",
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{phoneLabel(row.original.phone)}</span>,
  },
  { id: "today", header: "Today", cell: ({ row }) => today(row.original) },
  { id: "password", header: "Password", cell: ({ row }) => password(row.original) },
];

export function People() {
  const [tab, setTab] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<Account | null>(null);
  const [open, setOpen] = React.useState(false);
  const accounts = useActionQuery(["accounts"], () => retrieveAccounts());

  const crew = (accounts.data ?? []).filter((a) => a.role === "staff" || a.role === "rider");
  const shown = crew.filter(
    (a) =>
      (tab === "all" || a.role === tab) &&
      `${a.name} ${a.email} ${a.phone}`.toLowerCase().includes(search.toLowerCase())
  );
  const page = usePages(shown);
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
      <DataTable
        columns={COLUMNS}
        {...page}
        getRowId={(row) => row.id}
        isLoading={accounts.isLoading}
        onRowClick={edit}
        getRowClassName={(row) => (row.isActive ? undefined : "opacity-60")}
        empty={
          <EmptyState
            title={accounts.error ? "Couldn't load people" : "Nobody here"}
            description={accounts.error?.message ?? "Add someone or change the search."}
          />
        }
        renderCard={(account) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <Person name={account.name} image={account.image} description={account.email} />
              <Role account={account} />
            </div>
            <p className="text-sm text-muted-foreground tabular-nums">{phoneLabel(account.phone)}</p>
            {account.role === "rider" && today(account)}
            {password(account)}
          </div>
        )}
      />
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
