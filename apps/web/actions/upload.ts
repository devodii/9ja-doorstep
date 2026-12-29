"use server";

import { z } from "zod";

import { actionHandler } from "@/actions/handler";
import { uploadFile } from "@/integrations/file-upload";

const image = z
  .file()
  .mime(["image/webp", "image/jpeg", "image/png"], "Upload a JPG, PNG or WebP image")
  .max(4 * 1024 * 1024, "Keep images under 4MB");

export const uploadImage = actionHandler({
  schema: z.tuple([
    z
      .instanceof(FormData)
      .transform((form) => form.get("file"))
      .pipe(image),
  ]),
  handler: async (_, file) => uploadFile(file),
});
