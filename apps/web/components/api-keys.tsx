"use client";

import * as React from "react";
import Link from "next/link";

import {
  Button,
  Chip,
  CodeBlock,
  type ColumnDef,
  DataTable,
  EmptyState,
  Form,
  PageHeader,
  TextField,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { BookOpenIcon, KeyIcon, PlusIcon } from "@phosphor-icons/react";

import { postApiKey, putApiKey, retrieveApiKeys } from "@/actions/apikey";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { usePages } from "@/hooks/use-pages";
import { zApiKey } from "@/lib/api/zod.gen";
import { formatMoment } from "@/lib/time";

type ApiKey = Awaited<ReturnType<typeof retrieveApiKeys>>[number];

const nameForm = zApiKey.pick({ name: true });

function Revoke({ apiKey }: { apiKey: ApiKey }) {
  const [sure, setSure] = React.useState(false);
  const revoke = useAction(() => putApiKey(apiKey.id, { revokedAt: new Date().toISOString() as never }), {
    invalidate: [["api-keys"]],
    successMsg: "Key revoked",
  });

  if (apiKey.revokedAt) return <Chip tone="danger">Revoked</Chip>;

  return (
    <Button
      variant={sure ? "destructive" : "ghost"}
      size="sm"
      disabled={revoke.isPending}
      onBlur={() => setSure(false)}
      onClick={() => (sure ? revoke.mutate(undefined) : setSure(true))}
    >
      {sure ? "Tap again to revoke" : "Revoke"}
    </Button>
  );
}

const lastUsed = (apiKey: ApiKey) => (apiKey.lastUsedAt ? formatMoment(apiKey.lastUsedAt) : "Never used");

const COLUMNS: ColumnDef<ApiKey>[] = [
  { id: "name", header: "Name", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
  { id: "prefix", header: "Key", cell: ({ row }) => <code className="text-xs">{row.original.keyPrefix}…</code> },
  { id: "used", header: "Last used", cell: ({ row }) => lastUsed(row.original) },
  { id: "created", header: "Created", cell: ({ row }) => formatMoment(row.original.createdAt) },
  { id: "revoke", header: "", cell: ({ row }) => <Revoke apiKey={row.original} /> },
];

export function ApiKeys() {
  const [created, setCreated] = React.useState<string | null>(null);
  const keys = useActionQuery(["api-keys"], () => retrieveApiKeys());
  const page = usePages(keys.data ?? []);
  const form = useZodForm(nameForm, { defaultValues: { name: "" } });
  const create = useAction(postApiKey, {
    invalidate: [["api-keys"]],
    onSuccess: ({ key }) => {
      setCreated(key);
      form.reset();
    },
  });

  return (
    <>
      <PageHeader title="API keys" description="Let your own system create and follow orders.">
        <Button asChild variant="outline">
          <Link href="/docs/api" target="_blank">
            <BookOpenIcon />
            API docs
          </Link>
        </Button>
      </PageHeader>
      <Form form={form} onSubmit={(values) => create.mutate(values)} className="max-w-md">
        <TextField
          control={form.control}
          name="name"
          label="New key name"
          placeholder="Shop checkout"
          action={
            <Button type="submit" disabled={create.isPending}>
              <PlusIcon />
              Create key
            </Button>
          }
        />
      </Form>
      {created && (
        <div data-tone="success" className="space-y-2 rounded-xl border tone-surface p-4">
          <p className="text-sm font-medium">Copy this key now. You won&apos;t see it again.</p>
          <CodeBlock language="json" filename="API key" className="text-foreground">
            {created}
          </CodeBlock>
        </div>
      )}
      <DataTable
        columns={COLUMNS}
        {...page}
        getRowId={(row) => row.id}
        isLoading={keys.isLoading}
        getRowClassName={(row) => (row.revokedAt ? "opacity-60" : undefined)}
        empty={<EmptyState icon={KeyIcon} title="No keys yet" description="Create one to start using the API." />}
        renderCard={(apiKey) => (
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-medium">{apiKey.name}</p>
              <p className="text-xs text-muted-foreground">{lastUsed(apiKey)}</p>
            </div>
            <Revoke apiKey={apiKey} />
          </div>
        )}
      />
    </>
  );
}
