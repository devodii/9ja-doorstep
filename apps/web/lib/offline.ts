import { setStatus } from "@/actions/order";

import { AppError, execute } from "./action-handler";

type Queued = { key: string; ref: string; input: Parameters<typeof setStatus>[1] };

const DB = "9ja-doorstep";

function store<T>(name: "queue" | "cache", mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore("queue", { keyPath: "key" });
      open.result.createObjectStore("cache");
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction(name, mode);
      const request = run(tx.objectStore(name));
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
      tx.onerror = () => reject(tx.error);
    };
  });
}

export const queued = () => store<Queued[]>("queue", "readonly", (s) => s.getAll());

export async function sendStatus(ref: string, input: Queued["input"]) {
  const key = crypto.randomUUID();
  if (navigator.onLine) {
    try {
      await execute(setStatus(ref, input, key));
      return "sent" as const;
    } catch (e) {
      if (!(e instanceof TypeError)) throw e;
    }
  }
  await store("queue", "readwrite", (s) => s.put({ key, ref, input }));

  return "queued" as const;
}

let flushing = false;

export async function flushQueue() {
  if (flushing || !navigator.onLine) return { sent: 0, refused: [] as string[] };
  flushing = true;
  const result = { sent: 0, refused: [] as string[] };

  try {
    for (const { key, ref, input } of await queued()) {
      try {
        await execute(setStatus(ref, input, key));
        result.sent++;
      } catch (e) {
        if (!(e instanceof AppError)) break;
        result.refused.push(`${ref}: ${e.message}`);
      }
      await store("queue", "readwrite", (s) => s.delete(key));
    }
  } finally {
    flushing = false;
  }

  return result;
}

export async function cached<T>(key: string, load: () => Promise<T>) {
  try {
    const fresh = await load();
    await store("cache", "readwrite", (s) => s.put(fresh, key));
    return fresh;
  } catch (e) {
    if (!(e instanceof TypeError)) throw e;
    const saved = await store<T | undefined>("cache", "readonly", (s) => s.get(key));
    if (saved === undefined) throw e;
    return saved;
  }
}

export async function forgetDevice() {
  indexedDB.deleteDatabase(DB);
  await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
}
