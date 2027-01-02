import { Overview } from "./Overview";
import type { View } from "./Chart";
import { Strength } from "./Strength";
import { Tip } from "./Tip";
import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import {
  Dumbbell,
  ChartNoAxesCombined,
  Check,
  Copy,
  ChevronDown,
  Minus,
  Plus,
  ChevronLeft,
  Settings,
  ChevronRight,
  X,
  Trash2,
  Pencil,
  Trophy,
  Search,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { tg, type Unit, common, type Entry } from "./data";
import { Chart, Spark, fmt, dateLabel } from "./Chart";
import { day, metrics } from "./stats";
const errorText = (e: unknown) =>
  e instanceof SyntaxError
    ? "Cannot read saved workouts."
    : e instanceof DOMException
      ? "Storage unavailable."
      : e instanceof Error
        ? e.message
        : "Save failed. Try again.";
const byDate = (a: Entry, b: Entry) => b.date.localeCompare(a.date);
const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
function matches(name: string, query: string) {
  const key = normalize(name);
  const alias = name
    .replace(/deadlift/gi, "dead lift")
    .replace(/overhead/gi, "over head")
    .replace(/dumbbell/gi, "dumb bell")
    .replace(/barbell/gi, "bar bell")
    .split(/[ -]+/)
    .map((part) => part[0])
    .join("")
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => key.includes(normalize(word)) || alias === word);
}
import { ProfileSettings, displayMass, toKg } from "./Profile";
import { Sync } from "./Sync";
import { empty } from "./records";
import {
  start as connect,
  change,
  configureProfile,
  type Status,
} from "./storage";
function App() {
  const [state, report] = useState<Status>("Device only");
  const [entries, setEntries] = useState<Entry[]>([]),
    [loaded, setLoaded] = useState(false),
    [error, setError] = useState("");
  const [profile, setProfile] = useState(empty);
  const [settings, configure] = useState(false),
    [choice, choose] = useState(""),
    [search, filter] = useState("");
  const [editing, edit] = useState<Entry | null>(),
    [limit, show] = useState(6);
  const [fresh, setFresh] = useState<string>();
  const [overview, charts] = useState(false);
  const [view, setView] = useState<View>({
    metric: "Top weight",
    period: "All",
  });
  const [combined, combine] = useState(false);
  const [excluded, exclude] = useState<string[]>([]);
  const scroll = useRef(0);
  const finder = useRef<HTMLInputElement>(null);
  const [unit, setUnit] = useState<Unit>("kg");
  const factor = displayMass(1, unit);
  useEffect(() => {
    tg?.ready();
    tg?.expand();
    try {
      const stop = connect((v) => {
        setEntries(v.entries);
        setProfile(v.profile);
        setUnit(v.unit);
      }, report);
      setLoaded(true);
      return stop;
    } catch (e) {
      setError(errorText(e));
    }
  }, []);
  const list = [...entries].sort(byDate);
  const names = [...new Set(list.map((e) => e.exercise))];
  const found = names.filter((name) => matches(name, search));
  const suggestions = common.filter(
    (name) => !names.includes(name) && matches(name, search),
  );
  const selected = names.includes(choice) ? choice : "";
  const rows = list.filter((e) => e.exercise === selected);
  const record = Math.max(...rows.map((e) => metrics(e.sets)["Top weight"]));
  const recordRow = [...rows]
    .reverse()
    .find((e) => metrics(e.sets)["Top weight"] === record);
  function showCharts() {
    scroll.current = 0;
    choose("");
    filter("");
    charts(true);
    window.scrollTo(0, 0);
  }
  function home() {
    if (overview && selected) {
      choose("");
      show(6);
      requestAnimationFrame(() => window.scrollTo(0, scroll.current));
      return;
    }
    charts(false);
    choose("");
    filter("");
    show(6);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    if (editing !== undefined) return;
    if (!selected && !settings && !overview && loaded) finder.current?.focus();
    if (
      !tg?.isVersionAtLeast?.("6.1") ||
      (!selected && !settings && !search && !overview)
    )
      return;
    const back = tg.BackButton;
    const dismiss = () => {
      if (!document.querySelector("dialog.backups"))
        settings ? configure(false) : home();
    };
    back?.show();
    back?.onClick(dismiss);
    return () => {
      back?.offClick(dismiss);
      back?.hide();
    };
  }, [editing, settings, selected, loaded, overview, !!search]);
  function open(name: string) {
    choose(name);
    filter("");
    show(6);
    window.scrollTo(0, 0);
  }
  function start(name: string) {
    setFresh(name);
    edit(null);
  }
  function close() {
    setFresh(undefined);
    edit(undefined);
  }
  async function save(entry: Entry, remove = false) {
    change(entry, remove);
    open(entry.exercise);
    close();
  }
  const typed = search.trim();
  return (
    <>
      <header>
        <nav>
          {selected || overview ? (
            <Tip
              tip={selected && overview ? "Charts" : "Exercises"}
              onClick={home}
              aria-label={
                selected && overview ? "Back to charts" : "Find exercise"
              }
            >
              <ChevronLeft />
            </Tip>
          ) : (
            <strong>
              <Dumbbell />
              GymTracker
            </strong>
          )}
          <div className="actions">
            {!overview && (
              <Tip
                aria-label="Charts"
                className="chartsLink"
                tip="All exercises"
                onClick={showCharts}
              >
                <ChartNoAxesCombined /> {!selected && "Charts"}
              </Tip>
            )}
            {selected && (
              <Tip
                tip="Log sets"
                aria-label="Log sets"
                className="primary"
                onClick={() => edit(null)}
              >
                <Plus /> Log
              </Tip>
            )}
            {loaded && (
              <Sync
                state={state}
                backVisible={!!(selected || overview || search)}
              />
            )}
            <Tip
              tip="Settings"
              aria-label="Settings"
              onClick={() => configure(true)}
            >
              <Settings />
            </Tip>
          </div>
        </nav>
      </header>
      <main>
        {error ? (
          <div role="alert">
            {error}
            <button onClick={() => location.reload()}>Reload</button>
          </div>
        ) : !loaded ? (
          <div className="empty">Loading…</div>
        ) : overview && !selected ? (
          <Overview
            entries={list}
            view={view}
            update={setView}
            factor={factor}
            unit={unit}
            combined={combined}
            combine={combine}
            excluded={excluded}
            exclude={exclude}
            open={(name) => {
              scroll.current = window.scrollY;
              open(name);
            }}
            home={home}
          />
        ) : !selected ? (
          <section className="directory">
            <label className="search">
              <Search />
              <input
                ref={finder}
                type="search"
                autoComplete="off"
                maxLength={60}
                placeholder="Find exercise"
                aria-label="Find exercise"
                value={search}
                onChange={(e) => filter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") filter("");
                  if (e.key === "Enter" && typed) {
                    const first =
                      [...found, ...suggestions].find(
                        (n) => normalize(n) === normalize(typed),
                      ) ??
                      found[0] ??
                      suggestions[0] ??
                      typed;
                    if (names.includes(first)) open(first);
                    else start(first);
                  }
                }}
              />
            </label>
            {!!found.length && (
              <>
                <h2>{typed ? "History" : "Recent"}</h2>
                {found.map((n) => {
                  const all = list.filter((e) => e.exercise === n);
                  return (
                    <button
                      className="exercise"
                      key={n}
                      onClick={() => open(n)}
                    >
                      <div>
                        {n}
                        <small>
                          {dateLabel(all[0].date)} · {all[0].sets.length}{" "}
                          {all[0].sets.length === 1 ? "set" : "sets"}
                        </small>
                      </div>
                      {all.length > 1 && (
                        <Spark
                          values={all
                            .reverse()
                            .map((e) => metrics(e.sets)["Top weight"])}
                        />
                      )}
                      <ChevronRight />
                    </button>
                  );
                })}
              </>
            )}
            {suggestions.length > 0 && (
              <>
                <h2>{typed ? "Matches" : "Exercises"}</h2>
                {suggestions.map((n) => (
                  <button key={n} className="exercise" onClick={() => start(n)}>
                    {n}
                    <Plus />
                  </button>
                ))}
              </>
            )}
            {typed &&
              ![...names, ...common].some(
                (n) => normalize(n) === normalize(typed),
              ) && (
                <button className="new custom" onClick={() => start(typed)}>
                  <Plus />
                  {typed}
                </button>
              )}
          </section>
        ) : (
          <article className="detail">
            <div className="heading title">
              <h1>{selected}</h1>
              <Tip
                className="best"
                help
                tip="Heaviest set"
                aria-label={
                  "Personal record " + fmt(record * factor) + " " + unit
                }
              >
                <Trophy />
                {fmt(record * factor)} {unit}
              </Tip>
            </div>
            {profile.kg > 0 && record > 0 && (
              <p className="relative">
                {fmt(record / profile.kg)}× body weight
              </p>
            )}
            <Chart
              key={selected}
              rows={rows}
              factor={factor}
              unit={unit}
              shared={overview ? { view, update: setView } : undefined}
            />
            <Strength
              profile={profile}
              rows={rows}
              unit={unit}
              factor={factor}
            />
            <div className="heading">
              <h2>History</h2>
              <small>
                {rows.length} {rows.length === 1 ? "entry" : "entries"}
              </small>
            </div>
            {rows.slice(0, limit).map((e) => (
              <Tip
                tip="Edit sets"
                key={e.id}
                className="history"
                onClick={() => edit(e)}
              >
                <div>
                  {dateLabel(e.date, true)}{" "}
                  {e === recordRow && record > 0 && (
                    <Trophy aria-label="Personal record" />
                  )}
                  <small>
                    {e.sets.length} {e.sets.length === 1 ? "set" : "sets"} ·{" "}
                    {metrics(e.sets).Reps}{" "}
                    {metrics(e.sets).Reps === 1 ? "rep" : "reps"}
                  </small>
                </div>
                <div className="sets">
                  {e.sets.map((s, i) => (
                    <span key={i}>
                      {fmt(displayMass(s.kg, s.unit ?? unit))} {s.unit ?? unit}{" "}
                      × {s.reps}
                    </span>
                  ))}
                </div>
                <Pencil />
              </Tip>
            ))}
            {limit < rows.length && (
              <Tip
                tip="Older entries"
                className="new"
                onClick={() => show(limit + 10)}
              >
                <ChevronDown /> More
              </Tip>
            )}
          </article>
        )}
        {settings && (
          <ProfileSettings
            profile={profile}
            unit={unit}
            close={() => configure(false)}
            save={(value, u, previous, oldUnit) => {
              configureProfile(value, u, previous, oldUnit);
              configure(false);
            }}
          />
        )}
        {editing !== undefined && (
          <Editor
            initial={editing}
            entries={list}
            previous={fresh === undefined ? rows[0] : undefined}
            preset={fresh}
            unit={unit}
            close={close}
            save={save}
          />
        )}
      </main>
    </>
  );
}
type EditorProps = {
  initial: Entry | null;
  entries: Entry[];
  previous?: Entry;
  preset?: string;

  unit: Unit;
  close: () => void;
  save: (e: Entry, remove?: boolean) => Promise<void>;
};
function Editor({
  initial,
  entries,
  previous,
  preset,

  unit,
  close,
  save,
}: EditorProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(
      initial?.exercise ?? preset ?? previous?.exercise ?? "",
    ),
    [date, setDate] = useState(initial?.date ?? day());
  const [busy, setBusy] = useState(false),
    [confirm, ask] = useState(false),
    [error, fail] = useState("");
  const inputSet = (s?: Entry["sets"][number]) => ({
    unit: s?.unit ?? unit,
    kg: s?.kg,
    weight: s ? String(+displayMass(s.kg, s.unit ?? unit).toFixed(4)) : "",
    reps: s ? String(s.reps) : "",
  });
  const [sets, set] = useState(
    initial?.sets.map(inputSet) ?? [inputSet(previous?.sets[0])],
  );
  const [suggest, display] = useState(false);
  const options = [...new Set([...entries.map((e) => e.exercise), ...common])];
  const results = options
    .filter((n) => matches(n, name) && n !== name.trim())
    .slice(0, 6);
  const exercise =
    options.find((n) => n.toLowerCase() === name.trim().toLowerCase()) ??
    name.trim();
  const last = entries.find(
    (e) => e.exercise === exercise && e.id !== initial?.id,
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (!tg?.isVersionAtLeast?.("6.1")) return;
    const back = tg.BackButton;
    const dismiss = () => {
      if (!busy) close();
    };
    back?.show();
    back?.onClick(dismiss);
    if (tg.isVersionAtLeast("6.2")) tg.enableClosingConfirmation?.();
    return () => {
      back?.offClick(dismiss);
      back?.hide();
      if (tg?.isVersionAtLeast?.("6.2")) tg.disableClosingConfirmation?.();
    };
  }, [busy, close]);
  async function submit(remove = false) {
    if (!exercise) return fail("Enter an exercise.");
    setBusy(true);
    fail("");
    try {
      await save(
        {
          id: initial?.id ?? crypto.randomUUID(),
          date,
          exercise,
          revision: initial?.revision ?? 0,
          sets: sets.map((s) => ({
            kg: s.kg ?? 0,
            unit: s.unit,
            reps: +s.reps,
          })),
        },
        remove,
      );
    } catch (e) {
      fail(errorText(e));
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-label="Set editor"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="heading">
          <h2>{initial ? "Edit sets" : "Log sets"}</h2>
          <Tip
            tip="Close"
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X />
          </Tip>
        </div>
        <fieldset disabled={busy}>
          <label>
            Exercise
            <input
              required
              maxLength={60}
              placeholder="Exercise name"
              autoComplete="off"
              onBlur={() => display(false)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && suggest) {
                  e.preventDefault();
                  display(false);
                }
              }}
              value={name}
              onFocus={(e) => {
                e.target.select();
                display(true);
              }}
              onChange={(e) => {
                setName(e.target.value);
                display(true);
                if (!initial) set([inputSet()]);
              }}
            />
          </label>
          {suggest && results.length > 0 && (
            <div className="results">
              {results.map((n) => (
                <button
                  type="button"
                  key={n}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setName(n);
                    display(false);
                    if (!initial)
                      set([
                        inputSet(
                          entries.find((e) => e.exercise === n)?.sets[0],
                        ),
                      ]);
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          <label>
            Date
            <input
              type="date"
              required
              min="1900-01-01"
              max={day()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          {last && (
            <Tip
              tip={"Copy sets from " + dateLabel(last.date, true)}
              aria-label="Copy previous sets"
              className="copy"
              type="button"
              onClick={() => set(last.sets.map(inputSet))}
            >
              <Copy /> {dateLabel(last.date)}
            </Tip>
          )}
          <div className="row">
            <span aria-label="Set number">#</span>
            <span>Weight</span>
            <span>Unit</span>
            <span>Reps</span>
          </div>
          {sets.map((s, i) => {
            const patch = (updates: Partial<typeof s>) =>
              set(sets.map((v, j) => (i === j ? { ...v, ...updates } : v)));
            const other = s.unit === "kg" ? "lb" : "kg";
            return (
              <div className="setLine" key={i}>
                <div className="row">
                  <span>{i + 1}</span>
                  <input
                    aria-label={"weight " + (i + 1)}
                    required
                    type="number"
                    step="any"
                    inputMode="decimal"
                    min="0"
                    max={displayMass(5000, s.unit)}
                    value={s.weight}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) =>
                      patch({
                        weight: e.target.value,
                        kg:
                          e.target.value === ""
                            ? undefined
                            : toKg(+e.target.value, s.unit),
                      })
                    }
                  />
                  <select
                    aria-label={"Unit for set " + (i + 1)}
                    value={s.unit}
                    onChange={(e) => {
                      const u = e.target.value as Unit;
                      patch({
                        unit: u,
                        weight:
                          s.kg === undefined
                            ? ""
                            : String(+displayMass(s.kg, u).toFixed(4)),
                      });
                    }}
                  >
                    <option>kg</option>
                    <option>lb</option>
                  </select>
                  <input
                    aria-label={"reps " + (i + 1)}
                    required
                    type="number"
                    step="1"
                    inputMode="numeric"
                    min="1"
                    max="999"
                    value={s.reps}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => patch({ reps: e.target.value })}
                  />
                  <Tip
                    tip={"Remove set " + (i + 1)}
                    type="button"
                    aria-label={"Remove set " + (i + 1)}
                    disabled={sets.length === 1}
                    onClick={() => set(sets.filter((_, j) => i !== j))}
                  >
                    <Minus />
                  </Tip>
                </div>
                {s.kg !== undefined && (
                  <small className="equiv">
                    ≈ {fmt(displayMass(s.kg, other))} {other}
                  </small>
                )}
              </div>
            );
          })}
          <Tip
            tip="Add set"
            className="new addSet"
            type="button"
            aria-label="Add set"
            disabled={sets.length >= 50}
            onClick={() => set([...sets, { ...sets.at(-1)! }])}
          >
            <Plus />
          </Tip>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            {initial && (
              <Tip
                tip={confirm ? "Confirm deletion" : "Delete entry"}
                type="button"
                className="danger"
                aria-label="Delete entry"
                onClick={() => (confirm ? submit(true) : ask(true))}
              >
                <Trash2 />
                {confirm ? "Delete?" : ""}
              </Tip>
            )}
            <Tip
              tip="Save sets"
              type="submit"
              className="primary"
              aria-label="Save sets"
            >
              <Check />
              {busy ? "Saving…" : "Save"}
            </Tip>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
