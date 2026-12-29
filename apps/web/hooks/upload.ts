import { uploadImage } from "@/actions/upload";
import { execute } from "@/lib/action-handler";

export function upload(file: File) {
  const form = new FormData();
  form.set("file", file);

  return execute(uploadImage(form));
}
