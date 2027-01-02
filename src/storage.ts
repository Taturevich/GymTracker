import { tg, cloud, type Entry, type Unit } from "./data";
import {
  check,
  merge,
  legacy,
  workout,
  settings,
  snapshot,
  type Profile,
  type Records,
} from "./records";
import { exchange, remote } from "./remote";
const user = tg?.initDataUnsafe?.user?.id ?? "browser";
const key = "gymtracker.v1." + user;
const legacyKey =
  location.hostname === "taturevich.github.io"
    ? "gymtracker.preview." + user
    : "gym.log";
function parse(text: string): Records {
  const data = JSON.parse(text);
  if (data?.version !== 1) throw SyntaxError();
  return check(data.records);
}
const encode = (records: Records) => JSON.stringify({ version: 1, records });
function read() {
  const data = localStorage.getItem(key);
  if (data !== null) return parse(data);
  if (cloud) return {};
  return legacy(
    JSON.parse(localStorage.getItem(legacyKey) ?? "[]"),
    JSON.parse(localStorage.getItem("gymtracker.profile." + user) ?? "null"),
    localStorage.getItem("gym.unit") === "lb" ? "lb" : undefined,
  );
}
export const backup = () => encode(read());
export type Status =
  "Device only" | "Syncing" | "Synced" | "Sync pending" | "Cloud full";
export const enabled = !!remote;
let publish: (value: ReturnType<typeof snapshot>) => void;
let status: (value: Status) => void;
function commit(rows: Records) {
  const data = encode(check(rows));
  if (Object.keys(rows).length && localStorage.getItem(key) !== data)
    localStorage.setItem(key, data);
  publish(snapshot(rows));
  return rows;
}
function update(rows: Records) {
  commit(rows);
  void sync();
}
export function restore(text: string) {
  const rows = parse(text);
  update(merge(read(), rows));
}
export function change(entry: Entry, remove: boolean) {
  const rows = read(),
    k = "e:" + entry.id;
  if ((rows[k]?.[0] ?? 0) !== entry.revision)
    throw Error("Workout changed. Reopen it.");
  rows[k] = [entry.revision + 1, Date.now(), remove ? null : workout(entry)];
  update(rows);
}
export function configureProfile(
  profile: Profile,
  unit: Unit,
  previous: Profile,
  oldUnit: Unit,
) {
  const rows = read(),
    before = settings(previous, oldUnit),
    after = settings(profile, unit);
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[k] !== after[k])
      rows[k] = [(rows[k]?.[0] ?? 0) + 1, Date.now(), after[k] ?? null];
  }
  update(rows);
}
let running = false,
  again = false;
let sessionWriter: string | undefined;
async function run() {
  const idKey = key + ".writer";
  let writer = navigator.locks ? localStorage.getItem(idKey) : sessionWriter;
  if (!writer) {
    writer = crypto.randomUUID().replaceAll("-", "");
    sessionWriter = writer;
    if (navigator.locks) localStorage.setItem(idKey, writer);
  }
  await exchange(writer, (rows) => commit(merge(read(), rows)));
}
export async function sync() {
  if (!remote) return;
  again = true;
  if (running) return;
  running = true;
  do {
    again = false;
    status("Syncing");
    try {
      if (!navigator.onLine) throw Error();
      if (navigator.locks) await navigator.locks.request(key, run);
      else await run();
      if (!again) status("Synced");
    } catch (e) {
      status(
        e instanceof Error && e.message === "Cloud full"
          ? "Cloud full"
          : "Sync pending",
      );
    }
  } while (again);
  running = false;
}
export function start(show: typeof publish, report: typeof status) {
  publish = show;
  status = report;
  publish(snapshot(read()));
  const refresh = () => {
    if (!document.hidden) void sync();
  };
  const offline = () => {
    if (remote) status("Sync pending");
  };
  const reload = (event: StorageEvent) => {
    if (event.key === key) publish(snapshot(read()));
  };
  window.addEventListener("storage", reload);
  window.addEventListener("online", refresh);
  window.addEventListener("offline", offline);
  document.addEventListener("visibilitychange", refresh);
  const timer = setInterval(refresh, 60000);
  void sync();
  return () => {
    clearInterval(timer);
    window.removeEventListener("storage", reload);
    window.removeEventListener("online", refresh);
    window.removeEventListener("offline", offline);
    document.removeEventListener("visibilitychange", refresh);
  };
}
