"use client";

import Link from "next/link";

import {
  AppModal,
  Button,
  CheckboxesField,
  Form,
  PageHeader,
  SecretValue,
  Switch,
  TextField,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { BookOpenIcon, FlaskIcon, PaperPlaneTiltIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

import {
  deleteWebhook,
  postWebhook,
  putWebhook,
  retrieveWebhookSecret,
  retrieveWebhooks,
  testWebhook,
} from "@/actions/webhook";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { execute } from "@/lib/action-handler";
import { zWebhook } from "@/lib/api/zod.gen";
import { WEBHOOK_EVENTS } from "@/lib/status";

import { Deliveries } from "./deliveries";

type Endpoint = Awaited<ReturnType<typeof retrieveWebhooks>>[number];

const EVENT_OPTIONS = WEBHOOK_EVENTS.map((value) => ({ value, label: <code className="text-xs">{value}</code> }));

function EndpointRow({ endpoint }: { endpoint: Endpoint }) {
  const options = { invalidate: [["webhooks"], ["deliveries"]] };
  const toggle = useAction((isActive: boolean) => putWebhook(endpoint.id, { isActive }), options);
  const test = useAction(() => testWebhook(endpoint.id), { ...options, successMsg: "Test event queued" });
  const remove = useAction(() => deleteWebhook(endpoint.id), { ...options, successMsg: "Endpoint removed" });

  return (
    <li className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <code className="min-w-0 truncate text-sm">{endpoint.url}</code>
        <Switch
          aria-label={`Send to ${endpoint.url}`}
          checked={endpoint.isActive}
          onCheckedChange={(on) => toggle.mutate(on)}
        />
      </div>
      <p className="text-xs text-muted-foreground">{endpoint.events.join(", ")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <SecretValue
          label="signing secret"
          reveal={() => execute(retrieveWebhookSecret(endpoint.id))}
          className="min-w-52 flex-1"
        />
        <Button variant="outline" size="sm" loading={test.isPending} onClick={() => test.mutate(undefined)}>
          <PaperPlaneTiltIcon />
          Send test
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${endpoint.url}`}
          onClick={() =>
            AppModal.open({
              title: "Remove this endpoint?",
              description: endpoint.url,
              content: null,
              size: "small",
              secondaryButton: { children: "Keep it" },
              primaryButton: { children: "Remove", variant: "destructive", onClick: () => remove.mutate(undefined) },
            })
          }
        >
          <TrashIcon />
        </Button>
      </div>
    </li>
  );
}

export function Webhooks({ sandbox }: { sandbox: boolean }) {
  const endpoints = useActionQuery(["webhooks"], () => retrieveWebhooks());
  const form = useZodForm(zWebhook, { defaultValues: { url: "", events: [...WEBHOOK_EVENTS] } });
  const add = useAction(postWebhook, {
    invalidate: [["webhooks"]],
    successMsg: "Endpoint added",
    onSuccess: () => form.reset(),
  });

  return (
    <>
      <PageHeader title="Webhooks" description="We call your server when something happens to your orders.">
        <Button asChild variant="outline">
          <Link href="/docs/webhooks" target="_blank">
            <BookOpenIcon />
            Webhook docs
          </Link>
        </Button>
      </PageHeader>
      {sandbox && (
        <p data-tone="warning" className="flex items-center gap-2 rounded-lg border tone-surface px-3 py-2 text-sm">
          <FlaskIcon weight="duotone" className="size-4 shrink-0" />
          Sandbox mode: deliveries go to the 9ja Doorstep test receiver.
        </p>
      )}
      <Form form={form} onSubmit={(values) => add.mutate(values)} className="max-w-xl">
        <TextField control={form.control} name="url" label="Endpoint URL" placeholder="https://shop.ng/hooks" />
        <CheckboxesField control={form.control} name="events" label="Events" options={EVENT_OPTIONS} />
        <Button type="submit" loading={add.isPending}>
          <PlusIcon />
          Add endpoint
        </Button>
      </Form>
      {!!endpoints.data?.length && (
        <ul className="divide-y rounded-xl border bg-card">
          {endpoints.data.map((endpoint) => (
            <EndpointRow key={endpoint.id} endpoint={endpoint} />
          ))}
        </ul>
      )}
      <h2 className="font-display text-2xl">Deliveries</h2>
      <Deliveries channel="webhook" />
    </>
  );
}
