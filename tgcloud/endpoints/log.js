import { db, EndpointError } from "sdk";
function reject() {
  throw new EndpointError("Check the exercise, date and sets.");
}
export default async function (input, ctx) {
  const owner = ctx.initData?.user?.id;
  if (!Number.isSafeInteger(owner) || owner <= 0)
    throw new EndpointError("Open GymTracker in Telegram.");
  const { action, id, revision, exercise, date, sets, after = "" } = input;
  const validId = (value) =>
    typeof value === "string" && /^[a-f0-9-]{36}$/.test(value);
  if (action === "list") {
    if (after !== "" && !validId(after)) reject();
    const rows = await db.all(
      "SELECT payload, revision FROM sessions WHERE owner=:owner AND entry_key>:after ORDER BY entry_key LIMIT 50",
      { ":owner": owner, ":after": owner + ":" + after },
    );
    return rows.map((row) => ({
      ...JSON.parse(row.payload),
      revision: row.revision,
    }));
  }
  if (!validId(id) || !Number.isSafeInteger(revision) || revision < 0) reject();
  const params = {
    ":key": owner + ":" + id,
    ":owner": owner,
    ":rev": revision,
  };
  let result;
  if (action === "delete" && revision > 0) {
    result = await db.run(
      "DELETE FROM sessions WHERE entry_key=:key AND owner=:owner AND revision=:rev",
      params,
    );
  } else if (action === "save") {
    if (
      typeof exercise !== "string" ||
      !exercise.trim() ||
      exercise.length > 60 ||
      typeof date !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      !Array.isArray(sets) ||
      !sets.length ||
      sets.length > 50
    )
      reject();
    const clean = sets.map((s) => {
      if (
        !s ||
        !Number.isInteger(s.reps) ||
        s.reps < 1 ||
        s.reps > 999 ||
        !Number.isFinite(s.kg) ||
        s.kg < 0 ||
        s.kg > 5000
      )
        reject();
      if (s.unit !== undefined && !["kg", "lb"].includes(s.unit)) reject();
      return { kg: s.kg, reps: s.reps, unit: s.unit ?? "kg" };
    });
    params[":payload"] = JSON.stringify({
      id,
      date,
      exercise: exercise.trim(),
      sets: clean,
    });
    result = await db.run(
      revision === 0
        ? "INSERT OR IGNORE INTO sessions(entry_key,owner,revision,payload) VALUES(:key,:owner,:rev+1,:payload)"
        : "UPDATE sessions SET payload=:payload, revision=revision+1 WHERE entry_key=:key AND owner=:owner AND revision=:rev",
      params,
    );
  } else reject();
  if (result.rowsAffected !== 1)
    throw new EndpointError("Entry changed. Reload before editing again.");
  return { revision: revision + 1 };
}
