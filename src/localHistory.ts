import type { Entry, Unit } from "./data";
type Profile = {
  height: number;
  kg: number;
  age: number;
  sex: string;
  history: Record<string, number>;
};
const empty: Profile = {
  height: 0,
  kg: 0,
  age: 0,
  sex: "",
  history: {},
};
type Workout = [string, string, [number, number, Unit?][]];
type Value = Workout | string | number | null;
type Row = [number, number, Value];
type Records = Record<string, Row>;
const fields = ["height", "kg", "age", "sex"] as const;
const validDate = (d: string) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
const mass = (x: unknown) => typeof x === "number" && x >= 0 && x <= 5000;
function valid(key: string, v: Value) {
  if (key.startsWith("e:") && /^e:[\w-]{1,128}$/.test(key)) {
    if (v === null) return true;
    if (!Array.isArray(v) || v.length !== 3) return false;
    const [date, name, sets] = v;
    return (
      validDate(date) &&
      typeof name === "string" &&
      name.trim() &&
      name.length <= 60 &&
      Array.isArray(sets) &&
      sets.length > 0 &&
      sets.length <= 50 &&
      sets.every(
        (s) =>
          Array.isArray(s) &&
          (s.length === 2 || s.length === 3) &&
          mass(s[0]) &&
          Number.isInteger(s[1]) &&
          s[1] > 0 &&
          s[1] <= 999 &&
          (s.length === 2 || s[2] === "lb" || s[2] === "kg"),
      )
    );
  }
  if (key.startsWith("w:"))
    return validDate(key.slice(2)) && (v === null || mass(v));
  if (key === "unit") return v === "kg" || v === "lb";
  if (key === "sex") return v === "" || v === "female" || v === "male";
  return (
    typeof v === "number" &&
    v >= 0 &&
    ((key === "kg" && v <= 1000) ||
      (key === "height" && v <= 300) ||
      (key === "age" && Number.isInteger(v) && v <= 125))
  );
}
function check(data: Records) {
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw SyntaxError();
  for (const [k, row] of Object.entries(data)) {
    if (
      !Array.isArray(row) ||
      row.length !== 3 ||
      !Number.isSafeInteger(row[0]) ||
      row[0] < 1 ||
      row[0] >= Number.MAX_SAFE_INTEGER ||
      !Number.isSafeInteger(row[1]) ||
      row[1] < 0 ||
      !valid(k, row[2])
    )
      throw SyntaxError();
  }
  return data;
}
function snapshot(rows: Records) {
  const profile = { ...empty, history: {} as Profile["history"] };
  const entries: Entry[] = [];
  for (const [key, [revision, , v]] of Object.entries(rows)) {
    if (v === null) continue;
    if (key.startsWith("e:")) {
      const [date, exercise, sets] = v as Workout;
      entries.push({
        id: key.slice(2),
        revision,
        date,
        exercise,
        sets: sets.map(([kg, reps, unit]) => ({
          kg,
          reps,
          unit: unit ?? "kg",
        })),
      });
    } else if (key.startsWith("w:"))
      profile.history[key.slice(2)] = v as number;
  }
  for (const k of fields)
    if (rows[k]) Object.assign(profile, { [k]: rows[k][2] });
  return { profile, entries, unit: (rows.unit?.[2] ?? "kg") as Unit };
}

// The previous release used one account-scoped local snapshot. Leave the
// source intact and convert it only once, before reading the standalone log.
export function recoverLocalHistory(
  user: string,
  logKey: string,
  profileKey: string,
) {
  const source = "gymtracker.v1." + user;
  const done = source + ".restored";
  if (localStorage.getItem(done)) return;
  const raw = localStorage.getItem(source);
  if (!raw) return;
  const data = JSON.parse(raw);
  if (data?.version !== 1) throw SyntaxError();
  const { entries, profile, unit } = snapshot(check(data.records));
  localStorage.setItem(logKey, JSON.stringify(entries));
  localStorage.setItem(profileKey, JSON.stringify(profile));
  localStorage.setItem("gym.unit", unit);
  localStorage.setItem(done, "1");
}
