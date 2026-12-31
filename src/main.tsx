import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import {
  Dumbbell,
  Plus,
  ChevronDown,
  X,
  Trash2,
  Pencil,
  Trophy,
  ChartNoAxesCombined,
  Search,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  read,
  change,
  cloud,
  preview,
  tg,
  samples,
  common,
  type Entry,
} from "./data";
import { Chart, Spark, fmt, dateLabel } from "./Chart";
import { day, metrics } from "./stats";
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Could not save. Try again.";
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
function App() {
  const [entries, setEntries] = useState<Entry[]>([]),
    [demo, setDemo] = useState(location.hash === "#demo" && !cloud),
    [sample, setSample] = useState<Entry[]>(samples);
  const [loaded, setLoaded] = useState(false),
    [error, setError] = useState(""),
    [choice, choose] = useState(""),
    [picker, pick] = useState(false),
    [search, filter] = useState("");
  const [lb, pounds] = useState(localStorage.getItem("gym.unit") === "lb");
  const [fresh, setFresh] = useState<string>();
  const finder = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (picker) finder.current?.focus();
    const back = tg?.BackButton;
    if (!back || !picker || !tg?.isVersionAtLeast?.("6.1")) return;
    const dismiss = () => {
      pick(false);
      filter("");
    };
    back.onClick(dismiss);
    back.show();
    return () => {
      back.offClick(dismiss);
      back.hide();
    };
  }, [picker]);
  const [editing, edit] = useState<Entry | null>(),
    [limit, show] = useState(6);
  const unit = lb ? "lb" : "kg",
    factor = lb ? 1 / 0.45359237 : 1;
  useEffect(() => {
    tg?.ready();
    tg?.expand();
    read()
      .then((v) => {
        setEntries(v);
        setLoaded(true);
      })
      .catch((e) => setError(errorText(e)));
  }, []);
  const list = [...(demo ? sample : entries)].sort(byDate);
  const names = [...new Set(list.map((e) => e.exercise))];
  const found = names.filter((name) => matches(name, search));
  const suggestions = common.filter(
    (name) => !names.includes(name) && matches(name, search),
  );
  function start(name: string) {
    pick(false);
    filter("");
    setFresh(name);
    edit(null);
  }
  const selected = names.includes(choice) ? choice : names[0];
  const rows = list.filter((e) => e.exercise === selected);
  const record = Math.max(...rows.map((e) => metrics(e.sets)["Top weight"]));
  const recordRow = [...rows]
    .reverse()
    .find((e) => metrics(e.sets)["Top weight"] === record);
  function toggle() {
    setDemo(!demo);
    choose("");
    filter("");
    show(6);
    pick(false);
    if (!cloud && !preview)
      history.replaceState(null, "", demo ? "#log" : "#demo");
  }
  function open(name: string) {
    choose(name);
    pick(false);
    filter("");
    show(6);
  }
  async function save(entry: Entry, remove = false) {
    const next = await change(demo ? sample : entries, entry, remove, demo);
    if (demo) setSample(next);
    else setEntries(next);
    open(entry.exercise);
    setFresh(undefined);
    edit(undefined);
  }
  return (
    <>
      <header>
        <nav>
          <strong>
            <Dumbbell />
            GymTracker
          </strong>
          <div className="actions">
            <button
              className="unit"
              title="Switch weight unit"
              onClick={() => {
                localStorage.setItem("gym.unit", lb ? "kg" : "lb");
                pounds(!lb);
              }}
            >
              {unit} ⇄
            </button>
            <button
              className="primary"
              disabled={!loaded}
              onClick={() => edit(null)}
            >
              <Plus />
              Log sets
            </button>
          </div>
        </nav>
      </header>
      <main>
        {error ? (
          <div className="empty" role="alert">
            {error}
            <button onClick={() => location.reload()}>Reload</button>
          </div>
        ) : !loaded ? (
          <div className="empty">Loading your log…</div>
        ) : (
          <>
            {demo ? (
              <div className="notice">
                Demo · Changes are temporary
                <button onClick={toggle}>My log →</button>
              </div>
            ) : (
              !cloud && (
                <div className="notice">
                  {preview
                    ? "Preview · Saved on this device only"
                    : "Saved in this browser only"}
                  <button onClick={toggle}>View demo →</button>
                </div>
              )
            )}
            {!list.length ? (
              <div className="empty intro">
                <ChartNoAxesCombined size={58} />
                <h1>{demo ? "Sample log cleared" : "Track your first lift"}</h1>
                <p>
                  Log the weight and reps for each set. Your progress chart
                  starts with the first entry.
                </p>
                <button className="primary" onClick={() => edit(null)}>
                  Log first exercise
                </button>
                {!demo && (
                  <button onClick={toggle}>Explore sample charts</button>
                )}
              </div>
            ) : (
              <>
                <button className="mobile quick" onClick={() => pick(true)}>
                  <Search />
                  Find exercise
                </button>
                <div className="layout">
                  <aside className={picker ? "open" : ""}>
                    <div className="heading">
                      <h2>Exercises</h2>
                      <button
                        className="mobile"
                        aria-label="Close exercises"
                        onClick={() => {
                          pick(false);
                          filter("");
                        }}
                      >
                        <X />
                      </button>
                    </div>
                    <label className="search">
                      <Search />
                      <input
                        ref={finder}
                        type="search"
                        maxLength={60}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            pick(false);
                            filter("");
                          }
                          if (e.key === "Enter" && search.trim()) {
                            if (found.length) open(found[0]);
                            else start(suggestions[0] ?? search.trim());
                          }
                        }}
                        placeholder="Find exercise"
                        value={search}
                        onChange={(e) => filter(e.target.value)}
                      />
                    </label>
                    {found.map((n) => {
                      const all = list.filter((e) => e.exercise === n);
                      return (
                        <button
                          key={n}
                          className="exercise"
                          aria-pressed={selected === n}
                          onClick={() => open(n)}
                        >
                          <div>
                            {n}
                            <small>
                              {all.length}{" "}
                              {all.length === 1 ? "entry" : "entries"}
                            </small>
                          </div>
                          <Spark
                            values={all
                              .reverse()
                              .map((e) => metrics(e.sets)["Top weight"])}
                          />
                        </button>
                      );
                    })}
                    {search.trim() &&
                      suggestions.slice(0, 8).map((n) => (
                        <button
                          key={n}
                          className="exercise"
                          onClick={() => start(n)}
                        >
                          {n}
                          <Plus />
                        </button>
                      ))}
                    {(!search.trim() ||
                      ![...names, ...common].some(
                        (n) => normalize(n) === normalize(search),
                      )) && (
                      <button
                        className="new custom"
                        onClick={() => start(search.trim())}
                      >
                        <Plus />
                        {search.trim()
                          ? "Create “" + search.trim() + "”"
                          : "New exercise"}
                      </button>
                    )}
                  </aside>
                  <article>
                    <div className="heading title">
                      <h1>{selected}</h1>
                      <button
                        className="mobile"
                        aria-label="Select exercise"
                        onClick={() => pick(true)}
                      >
                        <ChevronDown />
                      </button>
                      <div className="best">
                        <Trophy />
                        Best {fmt(record * factor)} {unit}
                      </div>
                    </div>
                    <Chart
                      key={selected}
                      rows={rows}
                      factor={factor}
                      unit={unit}
                    />
                    <div className="heading">
                      <h2>History</h2>
                      <small>
                        {rows.length} {rows.length === 1 ? "entry" : "entries"}
                      </small>
                    </div>
                    {rows.slice(0, limit).map((e) => (
                      <button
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
                            {e.sets.length}{" "}
                            {e.sets.length === 1 ? "set" : "sets"} ·{" "}
                            {metrics(e.sets).Reps} reps
                          </small>
                        </div>
                        <div className="sets">
                          {e.sets.map((s, i) => (
                            <span key={i}>
                              {fmt(s.kg * factor)} {unit} × {s.reps}
                            </span>
                          ))}
                        </div>
                        <Pencil />
                      </button>
                    ))}
                    {limit < rows.length && (
                      <button className="new" onClick={() => show(limit + 10)}>
                        Show older entries
                      </button>
                    )}
                  </article>
                </div>
              </>
            )}
            {editing !== undefined && (
              <Editor
                initial={editing}
                entries={list}
                previous={fresh !== undefined ? undefined : rows[0]}
                preset={fresh}
                factor={factor}
                unit={unit}
                close={() => {
                  setFresh(undefined);
                  edit(undefined);
                }}
                save={save}
              />
            )}
          </>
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
  factor: number;
  unit: string;
  close: () => void;
  save: (e: Entry, remove?: boolean) => Promise<void>;
};
function Editor({
  initial,
  entries,
  previous,
  preset,
  factor,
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
    weight: s ? String(+(s.kg * factor).toFixed(3)) : "",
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
    if (!exercise) return fail("Enter an exercise name.");
    setBusy(true);
    fail("");
    try {
      await save(
        {
          id: initial?.id ?? crypto.randomUUID(),
          date,
          exercise,
          revision: initial?.revision ?? 0,
          sets: sets.map((s, i) => {
            const old = initial?.sets[i];
            return {
              kg:
                old && inputSet(old).weight === s.weight
                  ? old.kg
                  : +s.weight / factor,
              reps: +s.reps,
            };
          }),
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
          <button
            type="button"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        <fieldset disabled={busy}>
          <label>
            Exercise
            <input
              required
              maxLength={60}
              placeholder="Choose or type a new exercise"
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
            <button
              className="copy"
              type="button"
              onClick={() => set(last.sets.map(inputSet))}
            >
              Copy {last.sets.length} sets from {dateLabel(last.date)}
            </button>
          )}
          <div className="row">
            <span>Set</span>
            <span>Weight ({unit})</span>
            <span>Reps</span>
          </div>
          {sets.map((s, i) => (
            <div className="row" key={i}>
              {i + 1}
              {(["weight", "reps"] as const).map((field) => (
                <input
                  key={field}
                  aria-label={field + " " + (i + 1)}
                  required
                  type="number"
                  step={field === "reps" ? 1 : "any"}
                  inputMode={field === "reps" ? "numeric" : "decimal"}
                  min={field === "reps" ? 1 : 0}
                  max={field === "reps" ? 999 : 5000 * factor}
                  value={s[field]}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    set(
                      sets.map((v, j) =>
                        j === i ? { ...v, [field]: e.target.value } : v,
                      ),
                    )
                  }
                />
              ))}
              <button
                type="button"
                aria-label={"Remove set " + (i + 1)}
                disabled={sets.length === 1}
                onClick={() => set(sets.filter((_, j) => i !== j))}
              >
                <X />
              </button>
            </div>
          ))}
          <button
            className="new"
            type="button"
            disabled={sets.length >= 50}
            onClick={() => set([...sets, { ...sets.at(-1)! }])}
          >
            <Plus /> Add set
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            {initial && (
              <button
                type="button"
                className="danger"
                aria-label="Delete entry"
                onClick={() => (confirm ? submit(true) : ask(true))}
              >
                <Trash2 />
                {confirm ? "Confirm delete" : ""}
              </button>
            )}
            <button className="primary">
              {busy ? "Saving…" : "Save sets"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
