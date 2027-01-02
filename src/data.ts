export type Unit = "kg" | "lb";
export type Entry = {
  id: string;
  date: string;
  exercise: string;
  sets: { kg: number; reps: number; unit?: Unit }[];
  revision: number;
};
type Done<T> = (error: unknown, result: T) => void;
type WebApp = {
  CloudStorage?: {
    getKeys(cb: Done<string[]>): void;
    getItems(keys: string[], cb: Done<Record<string, string>>): void;
    setItem(key: string, value: string, cb: Done<boolean>): void;
  };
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
