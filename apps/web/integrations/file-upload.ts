import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { UTApi } from "uploadthing/server";

import { AppError } from "@/lib/action-handler";

export async function uploadFile(file: File) {
  if (!process.env.UPLOADTHING_TOKEN) {
    const name = `${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const directory = path.join(process.cwd(), "public", "uploads");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, name), Buffer.from(await file.arrayBuffer()));
    return `/uploads/${name}`;
  }

  const { data, error } = await new UTApi().uploadFiles(file);
  if (error) throw new AppError("validation_failed", `Upload failed: ${error.message}`);

  return data.ufsUrl;
}
