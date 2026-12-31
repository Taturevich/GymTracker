import { useState } from "react";
import {
  ChevronRight,
  ChartNoAxesCombined,
  LayoutGrid,
  Search,
} from "lucide-react";
import {
  Chart,
  Metrics,
  Periods,
  series,
  dateLabel,
  fmt,
  type View,
} from "./Chart";
import { Tip } from "./Tip";
import type { Entry, Unit } from "./data";
type Props = {
  entries: Entry[];
  unit: Unit;
  factor: number;
  view: View;
  update: (v: View) => void;
  combined: boolean;
  combine: (v: boolean) => void;
  excluded: string[];
  exclude: (names: string[]) => void;
  open: (name: string) => void;
  home: () => void;
};
export function Overview(props: Props) {
  const { entries, unit, factor, view, update, combined, combine, open, home } =
    props;
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!groups.has(e.exercise)) groups.set(e.exercise, []);
    groups.get(e.exercise)!.push(e);
  }
  const all = [...groups];
  return (
    <section className="overview">
      <div className="heading">
        <h1>Charts</h1>
        {!!all.length && (
          <div className="views">
            <Tip
              tip="Individual charts"
              aria-label="Grid"
              aria-pressed={!combined}
              onClick={() => combine(false)}
            >
              <LayoutGrid />
            </Tip>
            <Tip
              tip="Compare exercises"
              aria-label="Combined"
              aria-pressed={combined}
              onClick={() => combine(true)}
            >
              <ChartNoAxesCombined />
            </Tip>
          </div>
        )}
      </div>
      {!all.length ? (
        <div className="empty">
          <ChartNoAxesCombined size={44} />
          No exercises logged
          <button onClick={home}>
            <Search /> Find exercise
          </button>
        </div>
      ) : (
        <>
          <div className="filters">
            <Metrics view={view} update={update} />
            <Periods view={view} update={update} />
          </div>
          {combined ? (
            <Combined {...props} groups={all} />
          ) : (
            <div className="chartGrid">
              {all.map(([name, rows]) => (
                <article key={name}>
                  <button className="chartName" onClick={() => open(name)}>
                    {name}
                    <ChevronRight />
                  </button>
                  <Chart
                    compact
                    key={view.metric + view.period}
                    rows={rows}
                    factor={factor}
                    unit={unit}
                    shared={{ view, update }}
                  />
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
const colors = [
  "#c0f56a",
  "#74caff",
  "#ff9f72",
  "#d0a6ff",
  "#4adebf",
  "#ff84ab",
  "#ffe27c",
];
function Combined({
  groups,
  factor,
  unit,
  view,
  open,
  excluded,
  exclude,
}: Props & { groups: [string, Entry[]][] }) {
  const [date, inspect] = useState<string>();
  const lines = groups.map(([name, rows], i) => ({
    name,
    color: colors[i % colors.length],
    dash: Math.floor(i / colors.length) % 3,
    data: series(rows, factor, view),
    visible: !excluded.includes(name),
  }));
  const active = lines.filter((l) => l.visible);
  const values = active.flatMap((l) => l.data);
  const days = [...new Set(values.map((p) => p.date))].sort();
  const first = Date.parse(days[0]),
    last = Date.parse(days.at(-1) ?? "");
  const x = (t: number) =>
    last === first ? 50 : (100 * (t - first)) / (last - first);
  const max = values.reduce((m, p) => Math.max(m, p.n), 0);
  const scale = 10 ** Math.floor(Math.log10(Math.max(1, max / 4)));
  const top = Math.max(1, Math.ceil(max / 4 / scale)) * 4 * scale;
  const y = (n: number) => 100 - (100 * n) / top;
  const selected = date && days.includes(date) ? date : undefined;
  const title = ["Sets", "Reps"].includes(view.metric)
    ? view.metric.toLowerCase()
    : unit;
  function scrub(el: HTMLElement, clientX: number) {
    const box = el.getBoundingClientRect();
    const t = first + ((last - first) * (clientX - box.left)) / box.width;
    inspect(
      days.reduce((a, b) =>
        Math.abs(Date.parse(a) - t) < Math.abs(Date.parse(b) - t) ? a : b,
      ),
    );
  }
  const count = Math.min(last - first > 31536000000 ? 3 : 4, days.length);
  return (
    <article className="combined panel">
      <div className="heading">
        <h2>
          {selected ? dateLabel(selected, true) : "Latest"} · {title}
        </h2>
        {selected ? (
          <button onClick={() => inspect(undefined)}>Latest</button>
        ) : (
          excluded.length > 0 && (
            <button onClick={() => exclude([])}>Show all</button>
          )
        )}
      </div>
      {days.length ? (
        <div
          className="plot"
          role="slider"
          aria-label="Compare by date"
          tabIndex={0}
          aria-valuemin={1}
          aria-valuemax={days.length}
          aria-valuenow={selected ? days.indexOf(selected) + 1 : days.length}
          aria-valuetext={selected ? dateLabel(selected, true) : "Latest"}
          onPointerDown={(e) => scrub(e.currentTarget, e.clientX)}
          onPointerMove={(e) => {
            if (e.buttons) scrub(e.currentTarget, e.clientX);
          }}
          onKeyDown={(e) => {
            const i = selected ? days.indexOf(selected) : days.length - 1;
            const next: Record<string, string | undefined> = {
              ArrowLeft: days[Math.max(0, i - 1)],
              ArrowRight: days[Math.min(days.length - 1, i + 1)],
              Home: days[0],
              End: days.at(-1),
              Escape: undefined,
            };
            if (Object.hasOwn(next, e.key)) {
              e.preventDefault();
              inspect(next[e.key]);
            }
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="gridline" style={{ top: i * 25 + "%" }}>
              <span>
                {((top * (4 - i)) / 4).toLocaleString("en-US", {
                  notation: top >= 10000 ? "compact" : "standard",
                })}
              </span>
            </div>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {active.map((l) => (
              <polyline
                key={l.name}
                points={l.data.map((p) => x(p.t) + "," + y(p.n)).join(" ")}
                stroke={l.color}
                strokeWidth="2.5"
                strokeDasharray={["none", "7 4", "2 3"][l.dash]}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </svg>
          {selected && (
            <b
              className="guide"
              style={{ left: x(Date.parse(selected)) + "%" }}
            />
          )}
          {active.map((l) =>
            l.data.map(
              (p, i) =>
                (days.length <= 40 ||
                  p.date === selected ||
                  i === l.data.length - 1 ||
                  i === 0) && (
                  <i
                    key={l.name + p.date}
                    className={p.date === selected ? "dot active" : "dot"}
                    style={{
                      color: l.color,
                      left: x(p.t) + "%",
                      top: y(p.n) + "%",
                    }}
                  />
                ),
            ),
          )}
          {Array.from({ length: count }, (_, i) => {
            const f = count === 1 ? 0.5 : i / (count - 1);
            return (
              <span key={i} className="axis" style={{ left: f * 100 + "%" }}>
                {dateLabel(
                  new Date(first + (last - first) * f)
                    .toISOString()
                    .slice(0, 10),
                  last - first > 31536000000,
                )}
              </span>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          {active.length ? "No data in this period" : "No exercises selected"}
        </div>
      )}
      <div className="legend">
        {lines.map((l) => {
          const p = selected
            ? l.data.find((p) => p.date === selected)
            : l.data.at(-1);
          return (
            <div key={l.name}>
              <button
                aria-pressed={l.visible}
                aria-label={l.name}
                onClick={() => {
                  inspect(undefined);
                  exclude(
                    l.visible
                      ? [...excluded, l.name]
                      : excluded.filter((n) => n !== l.name),
                  );
                }}
              >
                <i
                  style={{
                    color: l.color,
                    borderTopStyle: (["solid", "dashed", "dotted"] as const)[
                      l.dash
                    ],
                  }}
                />
                <span>
                  {l.name}
                  {p && !selected && <small>{dateLabel(p.date, true)}</small>}
                </span>
                <b>{p ? fmt(p.n) : "—"}</b>
              </button>
              <Tip
                tip="History"
                aria-label={"Open " + l.name}
                onClick={() => open(l.name)}
              >
                <ChevronRight />
              </Tip>
            </div>
          );
        })}
      </div>
    </article>
  );
}
