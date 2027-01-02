import { tg, cloud } from "./data";
import { merge, check, wins, type Records } from "./records";
type Pages = Record<string, string>;
type KV = {
  read: () => Promise<{ pages: Pages; free: number }>;
  put: (key: string, value: string) => Promise<void>;
};
function request<T>(start: (done: (err: unknown, data: T) => void) => void) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Timeout")), 12000);
    start((err, data) => {
      clearTimeout(timer);
      if (err) reject(Error("Unavailable"));
      else resolve(data);
    });
  });
}
const api = tg?.CloudStorage;
const user = tg?.initDataUnsafe?.user?.id;
// Only an install's highest-numbered page can change. Cache earlier pages
// once read after sealing, so routine refreshes fetch just the active tails.
const sealed = new Map<string, string>();
const telegram: KV | undefined =
  api && user && tg?.initData && tg.isVersionAtLeast?.("6.9")
    ? {
        async read() {
          const all = await request<string[]>((cb) => api.getKeys(cb));
          const keys = all.filter((k) => /^gt1_[a-f0-9]{32}_\d+$/.test(k));
          const pages: Pages = {};
          const tails = new Map<string, number>();
          for (const k of keys) {
            const [, id, n] = k.split("_");
            tails.set(id, Math.max(tails.get(id) ?? 0, +n));
          }
          const pending = keys.filter((k) => {
            const saved = sealed.get(k);
            if (saved) pages[k] = saved;
            return !saved;
          });
          while (pending.length) {
            const batch = pending.splice(0, 24);
            const group = await request<Pages>((cb) => api.getItems(batch, cb));
            for (const k of batch) {
              if (!group[k]) throw Error("Incomplete read");
              pages[k] = group[k];
              const [, id, n] = k.split("_");
              if (+n < tails.get(id)!) sealed.set(k, group[k]);
            }
          }
          return { pages, free: 1024 - all.length };
        },
        async put(key, value) {
          if (!(await request<boolean>((cb) => api.setItem(key, value, cb))))
            throw Error("Write failed");
          if (
            (await request<Pages>((cb) => api.getItems([key], cb)))[key] !==
            value
          )
            throw Error("Verification failed");
        },
      }
    : undefined;
const call = <T>(input: object) =>
  request<T>((cb) => tg!.Serverless!.call("log", input, cb));
const sqlite: KV = {
  async read() {
    const pages: Pages = {};
    let after = "";
    for (;;) {
      const batch = await call<[string, string][]>({ action: "list", after });
      for (const [key, value] of batch) {
        pages[key] = value;
        after = key;
      }
      if (batch.length < 8) return { pages, free: Infinity };
    }
  },
  async put(key, value) {
    if (!(await call<boolean>({ action: "put", key, value })))
      throw Error("Write failed");
  },
};
export const remote =
  cloud && tg?.initData && user && tg.Serverless ? sqlite : telegram;
function unpack(pages: Pages) {
  const rows: Records = {};
  for (const page of Object.values(pages)) merge(rows, check(JSON.parse(page)));
  return rows;
}
// After cutover the old store is only a source. SQLite accepts the same pages.
const transferred = "gymtracker.handoff." + user;
export async function exchange(
  writer: string,
  commit: (incoming: Records) => Records,
) {
  if (!remote) return;
  const { pages, free } = await remote.read();
  const seen = unpack(pages);
  const incoming = { ...seen };
  const bootstrap =
    remote === sqlite && !!telegram && !localStorage.getItem(transferred);
  if (bootstrap) merge(incoming, unpack((await telegram!.read()).pages));
  const rows = commit(incoming);
  // A writer owns its tail. No shared index or cross-device read/modify/write.
  const prefix = "gt1_" + writer + "_";
  let n = Math.max(
    0,
    ...Object.keys(pages)
      .filter((k) => k.startsWith(prefix))
      .map((k) => Number(k.slice(prefix.length))),
  );
  let tail: Records = JSON.parse(pages[prefix + n] ?? "{}");
  const writes: Pages = {};
  const encode = (data: Records) => {
    const json = JSON.stringify(data);
    if (new TextEncoder().encode(json).length <= 4096) return json;
  };
  for (const [key, row] of Object.entries(rows)) {
    if (!wins(row, seen[key])) continue;
    const next = { ...tail, [key]: row };
    let value = encode(next);
    if (value) tail = next;
    else {
      n++;
      tail = { [key]: row };
      value = encode(tail);
      if (!value) throw Error("Record too large");
    }
    writes[prefix + n] = value;
  }
  if (Object.keys(writes).filter((k) => !(k in pages)).length > free)
    throw Error("Cloud full");
  for (const [key, value] of Object.entries(writes))
    await remote.put(key, value);
  if (bootstrap) localStorage.setItem(transferred, "1");
}
