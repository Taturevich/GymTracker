import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { profileKey, type Unit } from "./data";
import { fmt, dateLabel, Spark } from "./Chart";
import { day } from "./stats";
const pound = 0.45359237;
export const toKg = (value: number, unit: Unit) =>
  unit === "lb" ? value * pound : value;
export const displayMass = (kg: number, unit: Unit) =>
  unit === "lb" ? kg / pound : kg;

type Profile = {
  height: number;
  kg: number;
  age: number;
  sex: string;
  history: Record<string, number>;
};
const empty: Profile = { height: 0, kg: 0, age: 0, sex: "", history: {} };
export function loadProfile(): Profile {
  try {
    return JSON.parse(localStorage.getItem(profileKey) ?? "null") ?? empty;
  } catch {
    return empty;
  }
}
function Reference({
  label,
  value,
  baseline,
  unit,
  source,
  url,
}: {
  label: string;
  value: number;
  baseline: number;
  unit: string;
  source: string;
  url: string;
}) {
  const delta = value - baseline;
  return (
    <div className="reference">
      <div>
        <b>
          {label} · {fmt(baseline)} {unit}
        </b>
        <a href={url} target="_blank" rel="noopener noreferrer">
          {source} ↗
        </a>
      </div>
      {value > 0 && (
        <strong>
          {delta > 0 ? "+" : ""}
          {fmt(delta)} {unit}
        </strong>
      )}
    </div>
  );
}
type Props = {
  profile: Profile;
  unit: Unit;
  close: () => void;
  save: (p: Profile, u: Unit) => void;
};
export function ProfileSettings({ profile, unit, close, save }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [p, update] = useState(profile),
    [u, units] = useState(unit),
    [error, fail] = useState("");
  const [weight, show] = useState(
    profile.kg ? String(+displayMass(profile.kg, u).toFixed(3)) : "",
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const adult = p.age >= 18;
  const history = Object.entries(p.history).sort(([a], [b]) =>
    b.localeCompare(a),
  );
  return (
    <dialog
      className="profile"
      ref={ref}
      aria-label="Settings"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const history = { ...p.history };
          if (p.kg > 0 && p.kg !== profile.kg) history[day()] = p.kg;
          try {
            save({ ...p, history }, u);
          } catch {
            fail("Storage unavailable. Check your device settings.");
          }
        }}
      >
        <div className="heading">
          <h2>Settings</h2>
          <button aria-label="Close settings" type="button" onClick={close}>
            <X />
          </button>
        </div>
        <div className="profileFields">
          <label>
            Default unit
            <select
              value={u}
              onChange={(e) => {
                const next = e.target.value as Unit;
                units(next);
                show(p.kg ? String(+displayMass(p.kg, next).toFixed(3)) : "");
              }}
            >
              <option value="kg">Kilograms</option>
              <option value="lb">Pounds</option>
            </select>
          </label>
          <label>
            Body weight ({u})
            <input
              type="number"
              step="any"
              min="0.1"
              max={displayMass(1000, u)}
              inputMode="decimal"
              value={weight}
              onChange={(e) => {
                show(e.target.value);
                update({ ...p, kg: toKg(+e.target.value, u) });
              }}
            />
          </label>
          <label>
            Height (cm)
            <input
              type="number"
              min="1"
              max="300"
              step="any"
              inputMode="decimal"
              value={p.height || ""}
              onChange={(e) => update({ ...p, height: +e.target.value })}
            />
          </label>
          <label>
            Age (years)
            <input
              type="number"
              min="1"
              max="125"
              step="1"
              inputMode="numeric"
              value={p.age || ""}
              onChange={(e) => update({ ...p, age: +e.target.value })}
            />
          </label>
          <label>
            Sex
            <select
              value={p.sex}
              onChange={(e) => update({ ...p, sex: e.target.value })}
            >
              <option value="">Unspecified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
          <button className="primary">Save settings</button>
        </div>
        {error && <p role="alert">{error}</p>}
        <small>Profile saved on this device. One weight entry per day.</small>
        {history.length > 0 && (
          <details>
            <summary>
              Weight history{" "}
              {history.length > 1 && (
                <Spark values={history.map((x) => x[1]).reverse()} />
              )}
            </summary>
            {history.map(([date, kg]) => (
              <div className="reference" key={date}>
                {dateLabel(date, true)}
                <strong>
                  {fmt(displayMass(kg, u))} {u}
                </strong>
              </div>
            ))}
            <button
              type="button"
              className="danger"
              onClick={() => {
                update({ ...p, history: {}, kg: 0 });
                show("");
              }}
            >
              Clear weight history on save
            </button>
          </details>
        )}
        <h3>Worldwide comparisons</h3>
        <small>
          Differences show your measurement minus the reference. The studies
          cover different populations and years.
        </small>
        {adult && p.sex && (
          <Reference
            label="Mean height"
            value={p.height}
            baseline={p.sex === "male" ? 171 : 159}
            unit="cm"
            source={
              (p.sex === "male" ? "Men" : "Women") + " born in 1996 · OWID"
            }
            url="https://ourworldindata.org/human-height"
          />
        )}
        {adult && (
          <Reference
            label="Mean weight"
            value={displayMass(p.kg, u)}
            baseline={displayMass(62, u)}
            unit={u}
            source="All adults · 2005 estimate · Walpole et al."
            url="https://link.springer.com/article/10.1186/1471-2458-12-439"
          />
        )}
        {!adult ? (
          <small>
            Height and weight references apply to adults. Enter age 18 or above
            to compare.
          </small>
        ) : (
          !p.sex && <small>Choose sex to compare height.</small>
        )}
        <Reference
          label="Median age"
          value={p.age}
          baseline={30.4}
          unit="yr"
          source="All ages · 2023 · UN WPP 2024"
          url="https://population.un.org/dataportal/data/indicators/19%2C49/locations/900/start/2022/end/2100/table/pivotbyvariant?df=d93dac53-22b0-4ea4-9dfb-2323a0af5f6e"
        />
        <small>
          These figures describe populations. They are not training goals. The
          2005 weight estimate is historical.
        </small>
      </form>
    </dialog>
  );
}
