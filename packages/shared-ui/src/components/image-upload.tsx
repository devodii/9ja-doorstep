"use client";

import * as React from "react";

import { CameraIcon, CircleNotchIcon, ImageSquareIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";

type ImageUploadProps = MixinProps<"container", React.ComponentProps<"div">> &
  MixinProps<"input", React.ComponentProps<"input">> & {
    value?: string | null;
    onChange: (url: string | null) => void;
    upload: (file: File) => Promise<string>;
    shape?: "circle" | "square";
    maxDimension?: number;
    title?: string;
    hint?: string;
  };

async function downscale(file: File, maxDimension: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));

  return blob ? new File([blob], file.name.replace(/\.\w+$/, ".webp"), { type: "image/webp" }) : file;
}

export function ImageUpload({
  value,
  onChange,
  upload,
  shape = "square",
  maxDimension = 1280,
  title = "Add a photo",
  hint = "Drop it here or tap to choose",
  ...mixProps
}: ImageUploadProps) {
  const { container, input } = splitProps(mixProps, "container", "input");
  const [preview, setPreview] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const circle = shape === "circle";
  const busy = preview !== null;
  const source = preview ?? value;

  const accept = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose an image file");

    setError(null);
    const local = URL.createObjectURL(file);
    setPreview(local);
    try {
      onChange(await upload(await downscale(file, maxDimension)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      URL.revokeObjectURL(local);
      setPreview(null);
    }
  };

  return (
    <div {...container} className={cn("space-y-1.5", circle && "w-fit", container.className)}>
      <div className="relative">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void accept(e.dataTransfer.files[0]);
          }}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden border-2 border-dashed bg-muted/40 text-center transition-all focus-within:ring-[3px] focus-within:ring-ring/50 hover:border-success/60 hover:bg-success/6",
            circle ? "size-28 rounded-full" : "h-44 w-full rounded-xl px-4",
            dragging && "scale-[1.02] border-success bg-success/10",
            source && "border-solid",
            error && "border-red-500/60"
          )}
        >
          <input
            {...input}
            type="file"
            accept="image/*"
            disabled={busy}
            className="sr-only"
            onChange={(e) => {
              void accept(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {source ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={source} alt="" className="absolute inset-0 size-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <CameraIcon weight="fill" className="size-6" />
              </span>
            </>
          ) : circle ? (
            <CameraIcon
              weight="duotone"
              className="size-8 text-muted-foreground transition-transform group-hover:scale-110"
            />
          ) : (
            <>
              <ImageSquareIcon
                weight="duotone"
                className="size-9 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:text-success"
              />
              <span className="text-sm font-medium">{title}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </>
          )}
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
              <CircleNotchIcon weight="bold" className="size-7 animate-spin text-success" />
            </span>
          )}
        </label>
        {value && !busy && (
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => onChange(null)}
            className={cn(
              "absolute cursor-pointer rounded-full border bg-background p-1.5 text-muted-foreground shadow-sm transition-colors hover:text-red-500",
              circle ? "right-0 bottom-0" : "top-2 right-2"
            )}
          >
            <TrashIcon className="size-4" />
          </button>
        )}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-sm text-red-600 dark:text-red-400">
          <WarningCircleIcon weight="fill" className="size-4" />
          {error}
        </p>
      )}
    </div>
  );
}
