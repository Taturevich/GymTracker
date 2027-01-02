import { recoverLocalHistory } from "./localHistory";
export type Unit = "kg" | "lb";
export type Entry = {
  id: string;
  date: string;
  exercise: string;
  sets: { kg: number; reps: number; unit?: Unit }[];
  revision: number;
};
type WebApp = {
  BackButton?: {
    show(): void;
    hide(): void;
    onClick(fn: () => void): void;
    offClick(fn: () => void): void;
  };
  isVersionAtLeast?: (version: string) => boolean;
  initDataUnsafe?: { user?: { id: number } };
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  ready: () => void;
  expand: () => void;
  initData: string;
  Serverless?: {
    call: (
      name: string,
      body: object,
      done: (err: { message: string } | null, result: any) => void,
    ) => void;
  };
};
export const tg = (window as Window & { Telegram?: { WebApp: WebApp } })
  .Telegram?.WebApp;
export const cloud = location.hostname.endsWith(".tgcloud.ai");
// A local namespace only. Serverless always uses the verified endpoint identity.
export const preview = location.hostname === "taturevich.github.io";
const logKey = preview
  ? "gymtracker.preview." + (tg?.initDataUnsafe?.user?.id ?? "browser")
  : "gym.log";
export const profileKey =
  "gymtracker.profile." + (tg?.initDataUnsafe?.user?.id ?? "browser");
const call = <T>(input: object) =>
  new Promise<T>((resolve, reject) => {
    if (!tg?.initData || !tg.Serverless)
      return reject(Error("Open in Telegram."));
    const timeout = setTimeout(
      () => reject(Error("Connection timed out. Reload.")),
      20000,
    );
    tg.Serverless.call("log", input, (err, data) => {
      clearTimeout(timeout);
      if (err) reject(Error(err.message));
      else resolve(data);
    });
  });
export async function read(): Promise<Entry[]> {
  if (!cloud) {
    recoverLocalHistory(
      String(tg?.initDataUnsafe?.user?.id ?? "browser"),
      logKey,
      profileKey,
    );
    return JSON.parse(localStorage.getItem(logKey) || "[]");
  }
  const all: Entry[] = [];
  for (;;) {
    const page = await call<Entry[]>({
      action: "list",
      after: all.at(-1)?.id ?? "",
    });
    all.push(...page);
    if (page.length < 50) return all;
  }
}
export async function change(entries: Entry[], entry: Entry, remove: boolean) {
  let revision = entry.revision + 1;
  if (cloud)
    revision = (
      await call<{ revision: number }>({
        ...entry,
        action: remove ? "delete" : "save",
      })
    ).revision;
  const updated = entries.filter((e) => e.id !== entry.id);
  if (!remove) updated.push({ ...entry, revision });
  if (!cloud) localStorage.setItem(logKey, JSON.stringify(updated));
  return updated;
}
export const common = [
  "Bench Press",
  "Back Squat",
  "Deadlift",
  "Overhead Press",
  "Barbell Row",
  "Pull-up",
  "Leg Press",
  "Dumbbell Curl",
  "Lat Pulldown",
  "Lateral Raise",
  "Hip Thrust",
  "Romanian Deadlift",
  "Push-up",
  "Incline Bench Press",
  "Cable Row",
  "Front Squat",
  "Goblet Squat",
  "Bulgarian Split Squat",
  "Hack Squat",
  "Leg Extension",
  "Leg Curl",
  "Calf Raise",
  "Walking Lunge",
  "Glute Bridge",
  "Sumo Deadlift",
  "Dumbbell Bench Press",
  "Incline Dumbbell Press",
  "Chest Fly",
  "Chest Press",
  "Dumbbell Row",
  "Seated Cable Row",
  "Face Pull",
  "Hammer Curl",
  "Barbell Curl",
  "Triceps Pushdown",
  "Triceps Extension",
  "Shoulder Press",
  "Chin-up",
  "Dip",
  "Crunch",
  "Hanging Leg Raise",
  "Rear Delt Fly",
  "Cable Fly",
  "Arnold Press",
];
