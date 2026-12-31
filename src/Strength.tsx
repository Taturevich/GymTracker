import { ExternalLink } from "lucide-react";
import { Help } from "./Tip";
import { benchmarks } from "./benchmarks";
import { metrics } from "./stats";
import type { Entry, Unit } from "./data";
import { dateLabel, fmt } from "./Chart";

const cooper =
  "https://www.unife.it/medicina/scienzemotorie/minisiti-LT/valutazioni-funzionali-I/materiale-didattico/valutazioni-funzionali-i-2015-2016/Forza%20e%20Resistenza%20muscolare.pdf/at_download/file#page=48";
const power = "https://pubmed.ncbi.nlm.nih.gov/39060209/";
type Props = {
  profile: { age: number; sex: string; kg: number };
  factor: number;
  unit: Unit;
  rows?: Entry[];
};
function Source({ url, label }: { url: string; label: string }) {
  return (
    <a className="source" href={url} target="_blank" rel="noopener noreferrer">
      {label} <ExternalLink size={13} />
    </a>
  );
}
export function Strength({ profile, factor, unit, rows }: Props) {
  const result = benchmarks(profile);
  const mass = (v: number) => fmt(Math.round(v * factor * 10 + 1e-8) / 10);
  if (!result)
    return rows ? null : (
      <div className="strength">
        <h3>Strength · 1RM</h3>
        <small>
          {profile.age > 0 && profile.age < 18
            ? "Ages 18+"
            : "Enter age, sex and weight."}
        </small>
      </div>
    );
  const { group, ranges, fitnessAge, medians, competitionAge } = result;
  const lift = rows?.[0]?.exercise;
  const range = ranges.find((r) => r.name === lift);
  const median = medians.find((r) => r.name === lift);
  const bounds = (r: (typeof ranges)[number]) =>
    mass(r.low) + "–" + mass(r.high) + " " + unit;
  const sexAge =
    group +
    " · " +
    (range || (!rows && ranges.length) ? fitnessAge : competitionAge);
  if (rows) {
    if (!range && !median) return null;
    const days = [...new Set(rows.map((r) => r.date))].sort().reverse();
    const byDay = new Map<string, Entry["sets"]>();
    for (const entry of rows) {
      if (!byDay.has(entry.date)) byDay.set(entry.date, []);
      byDay.get(entry.date)!.push(...entry.sets);
    }
    const eligible = days
      .map((date) => ({ date, value: metrics(byDay.get(date)!)["Est. 1RM"] }))
      .find((d) => d.value !== null);
    const value = eligible?.value;
    const lo = range?.low ?? median!.kg,
      hi = range?.high ?? median!.kg;
    const max = Math.max(hi, value ?? 0) * 1.1;
    return (
      <section className="strength comparison">
        <div className="sectionTitle">
          <h3>Strength · 1RM</h3>
          <Help
            label="Strength comparison"
            tip={
              range
                ? "Cooper Institute, 1997 · age, sex and weight. Height excluded."
                : "Competition median by age, sex and weight. Height excluded."
            }
          />
        </div>
        <div className="liftLine">
          <span>{range ? "Average 1RM range" : "Powerlifting median"}</span>
          <strong>{range ? bounds(range) : mass(hi) + " " + unit}</strong>
        </div>
        <div className="meter" aria-hidden="true">
          <i
            style={{
              left: (lo / max) * 100 + "%",
              width: ((hi - lo) / max) * 100 + "%",
            }}
          />
          {value != null && <b style={{ left: (value / max) * 100 + "%" }} />}
        </div>
        <div className="liftLine yours">
          <span>Your est. 1RM</span>
          <strong>{value == null ? "—" : mass(value) + " " + unit}</strong>
        </div>
        <div className="liftLine">
          <Source url={range ? cooper : power} label={sexAge} />
          <small>
            {eligible ? dateLabel(eligible.date, true) : "1–10 reps"}
          </small>
        </div>
      </section>
    );
  }
  return (
    <section className="strength">
      <div className="sectionTitle">
        <h3>Strength · 1RM</h3>
        <Help
          label="Strength comparison"
          tip="One-rep max by age, sex and weight. Height excluded."
        />
      </div>
      {ranges.length > 0 && (
        <>
          <div className="liftLine">
            <b>1RM range · 1997</b>
            <Source url={cooper} label={sexAge} />
          </div>
          {ranges.map((r) => (
            <div key={r.name} className="liftLine">
              <span>{r.name}</span>
              <strong>{bounds(r)}</strong>
            </div>
          ))}
        </>
      )}
      <details open={ranges.length === 0}>
        <summary>Powerlifting medians</summary>
        <Source url={power} label={group + " · " + competitionAge} />
        {medians.map((r) => (
          <div key={r.name} className="liftLine">
            <span>{r.name}</span>
            <strong>
              {mass(r.kg)} {unit}
            </strong>
          </div>
        ))}
      </details>
    </section>
  );
}
