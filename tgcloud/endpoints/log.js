import { db, EndpointError } from "sdk";

// One verified user namespace. The client shares its page format with CloudStorage.
export default async function (input, ctx) {
  const owner = ctx.initData?.user?.id;
  if (!Number.isSafeInteger(owner) || owner <= 0)
    throw new EndpointError("Open GymTracker in Telegram.");
  const { action, key, value, after = "" } = input;
  const valid = (k) =>
    typeof k === "string" && /^gt1_[a-f0-9]{32}_\d{1,8}$/.test(k);
  const prefix = owner + ":";
  if (action === "list" && (after === "" || valid(after))) {
    const rows = await db.all(
      "SELECT entry_key,payload FROM sessions WHERE owner=:owner AND entry_key>:after ORDER BY entry_key LIMIT 8",
      { ":owner": owner, ":after": prefix + after },
    );
    return rows.map((row) => [row.entry_key.slice(prefix.length), row.payload]);
  }
  if (
    action !== "put" ||
    !valid(key) ||
    typeof value !== "string" ||
    !value.startsWith("{") ||
    value.length > 4096
  )
    throw new EndpointError("Invalid page.");
  const rows = JSON.parse(value);
  if (
    !Object.keys(rows).length ||
    Object.values(rows).some(
      (r) =>
        !Array.isArray(r) ||
        r.length !== 3 ||
        !Number.isSafeInteger(r[0]) ||
        r[0] < 1,
    )
  )
    throw new EndpointError("Invalid records.");
  const result = await db.run(
    "INSERT INTO sessions(entry_key,owner,revision,payload) VALUES(:key,:owner,1,:payload) ON CONFLICT(entry_key) DO UPDATE SET payload=excluded.payload,revision=sessions.revision+1 WHERE sessions.owner=excluded.owner",
    { ":key": prefix + key, ":owner": owner, ":payload": value },
  );
  return result.rowsAffected === 1;
}
