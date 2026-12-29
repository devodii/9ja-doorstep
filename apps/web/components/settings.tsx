"use client";

import * as React from "react";

import {
  AmountField,
  Button,
  Chip,
  type ColumnDef,
  DataTable,
  Form,
  PageHeader,
  PhoneField,
  SectionCard,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SwitchField,
  TextField,
  TimeField,
  ViewTabs,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { PlusIcon, StorefrontIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { postZone, putBranch, putZone, retrieveBranches } from "@/actions/branch";
import { postMerchant, putMerchant } from "@/actions/merchant";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useMerchants, useZones } from "@/hooks/use-lookups";
import { zBranch, zMerchant, zZone } from "@/lib/api/zod.gen";
import { phoneLabel } from "@/lib/phone-label";

import { MerchantLogins } from "./merchant-logins";

type Merchant = NonNullable<ReturnType<typeof useMerchants>["data"]>[number];
type Zone = NonNullable<ReturnType<typeof useZones>["data"]>[number];
type Branch = Awaited<ReturnType<typeof retrieveBranches>>[number];

const TABS = [
  { value: "merchants", label: "Merchants" },
  { value: "zones", label: "Zones" },
  { value: "branch", label: "Branch" },
];

const zoneForm = zZone.omit({ branchId: true, aliases: true }).extend({ aliases: z.string().nullish() });

const onOff = (on: boolean, yes: string, no: string) => <Chip tone={on ? "success" : "neutral"}>{on ? yes : no}</Chip>;

const MERCHANT_COLUMNS: ColumnDef<Merchant>[] = [
  { accessorKey: "name", header: "Merchant" },
  { accessorKey: "code", header: "Code" },
  {
    id: "phone",
    header: "Contact",
    cell: ({ row }) => (row.original.contactPhone ? phoneLabel(row.original.contactPhone) : "None"),
  },
  { id: "active", header: "Status", cell: ({ row }) => onOff(row.original.isActive, "Active", "Off") },
];

const ZONE_COLUMNS: ColumnDef<Zone>[] = [
  { accessorKey: "name", header: "Zone" },
  { id: "aliases", header: "Also called", cell: ({ row }) => row.original.aliases.join(", ") },
  {
    id: "fee",
    header: "Delivery fee",
    cell: ({ row }) => (row.original.deliveryFee == null ? "Not set" : formatMoney(row.original.deliveryFee)),
  },
  { id: "served", header: "Served", cell: ({ row }) => onOff(row.original.isServiceable, "Served", "Not served") },
];

function MerchantForm({ merchant, onDone }: { merchant?: Merchant; onDone: () => void }) {
  const form = useZodForm(zMerchant, {
    defaultValues: {
      name: merchant?.name ?? "",
      code: merchant?.code ?? "",
      contactPhone: merchant?.contactPhone ?? null,
      isActive: merchant?.isActive ?? true,
    },
  });
  const save = useAction(
    (values: z.input<typeof zMerchant>): Promise<unknown> =>
      merchant ? putMerchant(merchant.id, values) : postMerchant(values),
    { invalidate: [["merchants"]], successMsg: "Saved", onSuccess: onDone }
  );

  return (
    <Form form={form} onSubmit={(values) => save.mutate(values)}>
      <TextField control={form.control} name="name" label="Name" />
      <TextField control={form.control} name="code" label="Short code" />
      <PhoneField control={form.control} name="contactPhone" label="Contact phone" />
      <SwitchField control={form.control} name="isActive" label="Active" />
      <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
        Save merchant
      </Button>
    </Form>
  );
}

function ZoneForm({ zone, branchId, onDone }: { zone?: Zone; branchId?: string; onDone: () => void }) {
  const form = useZodForm(zoneForm, {
    defaultValues: {
      name: zone?.name ?? "",
      aliases: zone?.aliases.join(", ") || null,
      deliveryFee: zone?.deliveryFee ?? null,
      isServiceable: zone?.isServiceable ?? true,
    },
  });
  const save = useAction(
    ({ aliases, ...values }: z.output<typeof zoneForm>): Promise<unknown> => {
      const data = {
        ...values,
        aliases: (aliases ?? "")
          .split(",")
          .map((alias) => alias.trim())
          .filter(Boolean),
      };

      return zone ? putZone(zone.id, data) : postZone({ ...data, branchId: branchId! });
    },
    { invalidate: [["zones"]], successMsg: "Saved", onSuccess: onDone }
  );

  return (
    <Form form={form} onSubmit={(values) => save.mutate(values)}>
      <TextField control={form.control} name="name" label="Name" />
      <TextField control={form.control} name="aliases" label="Also called" description="Separate with commas" />
      <AmountField control={form.control} name="deliveryFee" label="Delivery fee" prefix="₦" />
      <SwitchField control={form.control} name="isServiceable" label="We deliver here" />
      <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
        Save zone
      </Button>
    </Form>
  );
}

function BranchForm({ branch }: { branch: Branch }) {
  const form = useZodForm(zBranch, {
    defaultValues: {
      code: branch.code,
      name: branch.name,
      state: branch.state,
      opensAt: branch.opensAt.slice(0, 5),
      closesAt: branch.closesAt.slice(0, 5),
    },
  });
  const save = useAction((values: z.input<typeof zBranch>) => putBranch(branch.id, values), {
    invalidate: [["branches"]],
    successMsg: "Saved",
  });

  return (
    <SectionCard icon={StorefrontIcon} tone="info" title={branch.name} className="max-w-xl">
      <Form form={form} onSubmit={(values) => save.mutate(values)}>
        <TextField control={form.control} name="name" label="Branch name" />
        <div className="grid grid-cols-2 gap-4">
          <TimeField control={form.control} name="opensAt" label="Opens" />
          <TimeField control={form.control} name="closesAt" label="Closes" />
        </div>
        <Button type="submit" disabled={save.isPending}>
          Save hours
        </Button>
      </Form>
    </SectionCard>
  );
}

const PAGE = 10;

function usePages<T>(rows: T[] = []) {
  const [page, setPage] = React.useState(0);
  const last = Math.max(0, Math.ceil(rows.length / PAGE) - 1);
  const current = Math.min(page, last);

  return {
    data: rows.slice(current * PAGE, (current + 1) * PAGE),
    pagination: {
      hasPrevious: current > 0,
      hasNext: current < last,
      onPrevious: () => setPage(current - 1),
      onNext: () => setPage(current + 1),
      label: `Page ${current + 1} of ${last + 1} · ${rows.length} in total`,
    },
  };
}

export function Settings() {
  const [tab, setTab] = React.useState("merchants");
  const [editing, setEditing] = React.useState<{ merchant?: Merchant; zone?: Zone } | null>(null);
  const merchants = useMerchants();
  const zones = useZones();
  const merchantPage = usePages(merchants.data);
  const zonePage = usePages(zones.data);
  const branches = useActionQuery(["branches"], () => retrieveBranches());
  const close = () => setEditing(null);
  const noun = tab === "zones" ? "zone" : "merchant";

  return (
    <>
      <PageHeader title="Settings" description="Who you deliver for and where you go.">
        {tab !== "branch" && (
          <Button onClick={() => setEditing({})}>
            <PlusIcon />
            Add {noun}
          </Button>
        )}
      </PageHeader>
      <ViewTabs value={tab} onValueChange={setTab} tabs={TABS} />
      {tab === "merchants" && (
        <DataTable
          columns={MERCHANT_COLUMNS}
          {...merchantPage}
          getRowId={(row) => row.id}
          isLoading={merchants.isLoading}
          onRowClick={(merchant) => setEditing({ merchant })}
        />
      )}
      {tab === "zones" && (
        <DataTable
          columns={ZONE_COLUMNS}
          {...zonePage}
          getRowId={(row) => row.id}
          isLoading={zones.isLoading}
          onRowClick={(zone) => setEditing({ zone })}
        />
      )}
      {tab === "branch" && branches.data?.map((branch) => <BranchForm key={branch.id} branch={branch} />)}
      <Sheet open={!!editing} onOpenChange={(open) => !open && close()}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editing?.merchant?.name ?? editing?.zone?.name ?? `Add ${noun}`}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            {tab === "zones" ? (
              <ZoneForm zone={editing?.zone} branchId={branches.data?.[0]?.id} onDone={close} />
            ) : (
              <div className="space-y-6">
                <MerchantForm merchant={editing?.merchant} onDone={close} />
                {editing?.merchant && <MerchantLogins merchantId={editing.merchant.id} />}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
