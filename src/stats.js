export function day(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function ago(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return day(d);
}
/** @param {{kg:number,reps:number}[]} sets */
export function metrics(sets) {
  const estimates = sets
    .filter((s) => s.kg > 0 && s.reps <= 10)
    .map((s) => (s.kg * 36) / (37 - s.reps));
  return {
    "Top weight": Math.max(...sets.map((s) => s.kg)),
    Volume: sets.reduce((n, s) => n + s.kg * s.reps, 0),
    Reps: sets.reduce((n, s) => n + s.reps, 0),
    Sets: sets.length,
    "Est. 1RM": estimates.length ? Math.max(...estimates) : null,
  };
}
