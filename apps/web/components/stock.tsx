"use client";

import * as React from "react";

import {
  AmountField,
  Button,
  Chip,
  type ColumnDef,
  DataTable,
  EmptyState,
  Form,
  OptionSelect,
  PageHeader,
  RadioCardsField,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  TextField,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { ArrowDownIcon, ArrowUUpLeftIcon, MinusIcon, PackageIcon, PlusIcon } from "@phosphor-icons/react";

import { postProduct, postStockMovement, retrieveProducts } from "@/actions/product";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useMerchants } from "@/hooks/use-lookups";
import { usePages } from "@/hooks/use-pages";
import { zNewProduct, zStockMovement } from "@/lib/api/zod.gen";

type Product = Awaited<ReturnType<typeof retrieveProducts>>[number];

const KINDS = [
  { value: "received", label: "Received", icon: ArrowDownIcon },
  { value: "returned", label: "Returned", icon: ArrowUUpLeftIcon },
  { value: "removed", label: "Removed", icon: MinusIcon },
];

const onHand = (product: Product) => (
  <Chip tone={product.onHand > 0 ? "success" : "danger"}>{product.onHand} in stock</Chip>
);

const COLUMNS: ColumnDef<Product>[] = [
  { id: "name", header: "Product", cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
  { id: "onHand", header: "On hand", cell: ({ row }) => onHand(row.original) },
];

function AddProduct({ merchantId }: { merchantId: string }) {
  const form = useZodForm(zNewProduct, { defaultValues: { merchantId, name: "" } });
  const add = useAction(postProduct, {
    invalidate: [["products"]],
    successMsg: "Product added",
    onSuccess: () => form.reset(),
  });

  return (
    <Form form={form} onSubmit={(values) => add.mutate(values)} className="max-w-md">
      <TextField
        control={form.control}
        name="name"
        label="New product"
        placeholder="Body lotion"
        action={
          <Button type="submit" loading={add.isPending}>
            <PlusIcon />
            Add
          </Button>
        }
      />
    </Form>
  );
}

function Movement({ product, onDone }: { product: Product; onDone: () => void }) {
  const form = useZodForm(zStockMovement, { defaultValues: { productId: product.id, kind: "received", note: null } });
  const save = useAction(postStockMovement, {
    invalidate: [["products"]],
    successMsg: "Stock updated",
    onSuccess: onDone,
  });

  return (
    <Form form={form} onSubmit={(values) => save.mutate(values)}>
      <RadioCardsField control={form.control} name="kind" label="What happened" options={KINDS} />
      <AmountField control={form.control} name="qty" label="How many" />
      <TextField control={form.control} name="note" label="Note" placeholder="Optional" />
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>
        Save
      </Button>
    </Form>
  );
}

export function Stock({ canEdit }: { canEdit?: boolean }) {
  const merchants = useMerchants();
  const [picked, setPicked] = React.useState<string>();
  const [open, setOpen] = React.useState<Product | null>(null);
  const merchantId = canEdit ? (picked ?? merchants.data?.[0]?.id) : undefined;
  const products = useActionQuery(["products", merchantId], () => retrieveProducts({ merchantId }), {
    enabled: !canEdit || !!merchantId,
  });
  const page = usePages(products.data ?? []);

  return (
    <>
      <PageHeader title="Stock" description="What we hold. Delivered items come off by themselves.">
        {canEdit && (
          <OptionSelect
            value={merchantId ?? ""}
            onValueChange={setPicked}
            options={(merchants.data ?? []).map((m) => ({ value: m.id, label: m.name }))}
            triggerAria-label="Merchant"
            triggerClassName="w-48"
          />
        )}
      </PageHeader>
      {canEdit && merchantId && <AddProduct key={merchantId} merchantId={merchantId} />}
      <DataTable
        columns={COLUMNS}
        data={page.data}
        pagination={page.pagination}
        getRowId={(row) => row.id}
        isLoading={products.isLoading}
        onRowClick={canEdit ? setOpen : undefined}
        empty={<EmptyState icon={PackageIcon} title="No products" description="Stock shows up once it's added." />}
        renderCard={(product) => (
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">{product.name}</span>
            {onHand(product)}
          </div>
        )}
      />
      <Sheet open={!!open} onOpenChange={(next) => !next && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle>{open.name}</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-6">
                <Movement product={open} onDone={() => setOpen(null)} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
