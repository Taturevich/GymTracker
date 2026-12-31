import { Strength } from "./Strength";
import { Tip, Help } from "./Tip";
import { useEffect, useRef, useState } from "react";
import { X, Check, Trash2 } from "lucide-react";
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
            fail("Device storage unavailable.");
          }
        }}
      >
        <div className="heading">
          <h2>Settings</h2>
          <Help
            label="Storage"
            tip="Saved on this device. One weight per day."
          />
          <Tip
            tip="Close"
            aria-label="Close settings"
            type="button"
            onClick={close}
          >
            <X />
          </Tip>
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
          <button className="primary" aria-label="Save settings">
            <Check /> Save
          </button>
        </div>
        {error && <p role="alert">{error}</p>}

        {history.length > 0 && (
          <details>
            <summary>
              Weight history{" "}
              {history.length > 1 && (
                <Spark values={history.map((x) => x[1]).reverse()} />
              )}
            </summary>
            {history.map(([date, kg]) => (
              <div className="weightEntry" key={date}>
                {dateLabel(date, true)}
                <strong>
                  {fmt(displayMass(kg, u))} {u}
                </strong>
              </div>
            ))}
            <Tip
              tip="Clear weight history on save"
              type="button"
              className="danger"
              onClick={() => {
                update({ ...p, history: {}, kg: 0 });
                show("");
              }}
            >
              <Trash2 /> Clear history
            </Tip>
          </details>
        )}
        <Strength profile={p} factor={displayMass(1, u)} unit={u} />
      </form>
    </dialog>
  );
}
