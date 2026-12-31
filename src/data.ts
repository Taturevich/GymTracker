import { ago } from "./stats";
export type Entry = {
  id: string;
  date: string;
  exercise: string;
  sets: { kg: number; reps: number }[];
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
const call = <T>(input: object) =>
  new Promise<T>((resolve, reject) => {
    if (!tg?.initData || !tg.Serverless)
      return reject(
        Error("Open this Mini App inside an updated Telegram client."),
      );
    const timeout = setTimeout(
      () => reject(Error("Connection timed out. Reload to check your log.")),
      20000,
    );
    tg.Serverless.call("log", input, (err, data) => {
      clearTimeout(timeout);
      if (err) reject(Error(err.message));
      else resolve(data);
    });
  });
export async function read(): Promise<Entry[]> {
  if (!cloud) return JSON.parse(localStorage.getItem(logKey) || "[]");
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
export async function change(
  entries: Entry[],
  entry: Entry,
  remove: boolean,
  demo: boolean,
) {
  let revision = entry.revision + 1;
  if (cloud && !demo)
    revision = (
      await call<{ revision: number }>({
        ...entry,
        action: remove ? "delete" : "save",
      })
    ).revision;
  const updated = entries.filter((e) => e.id !== entry.id);
  if (!remove) updated.push({ ...entry, revision });
  if (!cloud && !demo) localStorage.setItem(logKey, JSON.stringify(updated));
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
export function samples() {
  const trends = [
    [
      55, 57.5, 55, 60, 62.5, 60, 65, 65, 62.5, 67.5, 70, 67.5, 72.5, 75, 72.5,
      77.5, 75, 80,
    ],
    [85, 90, 90, 95, 92.5, 100, 95, 97.5, 100, 105, 107.5, 105, 110],
    [100, 110, 105, 115, 110, 115, 120, 125, 120, 130],
    [27.5, 30, 32.5, 30, 35, 32.5, 35, 37.5, 40, 37.5, 40],
    [45, 47.5, 50, 45, 50, 55, 52.5, 57.5, 60],
    [0, 0, 2.5, 5, 5, 7.5, 5, 10],
  ];
  return trends.flatMap((trend, i) =>
    trend.map((kg, j) => ({
      exercise: common[i],
      date: ago((trend.length - 1 - j) * (5 + i) + i),
      revision: 1,
      id: crypto.randomUUID(),
      sets: [
        { kg, reps: 6 + (j % 3) },
        { kg, reps: 6 },
        { kg: Math.max(0, kg - 2.5), reps: 8 },
      ],
    })),
  );
}
