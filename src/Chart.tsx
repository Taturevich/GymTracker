import { useState } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { metrics, ago } from "./stats";
import type { Entry } from "./data";
export const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const dateLabel = (s: string, year = false) =>
  new Date(s + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
export function Spark({ values }: { values: number[] }) {
  const lo = Math.min(...values),
    range = Math.max(...values) - lo || 1;
  return (
    <svg className="spark" viewBox="0 0 64 24" aria-hidden>
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        points={values
          .map((v, i) =>
            [
              (i * 64) / (values.length - 1 || 1),
              21 - ((v - lo) / range) * 18,
            ].join(","),
          )
          .join(" ")}
      />
    </svg>
  );
}
const labels = ["Top weight", "Volume", "Reps", "Sets", "Est. 1RM"] as const;
const ranges = { "1M": 30, "3M": 90, "1Y": 365, All: Infinity };
export function Chart({
  rows,
  factor,
  unit,
}: {
  rows: Entry[];
  factor: number;
  unit: string;
}) {
  const [metric, setMetric] = useState<(typeof labels)[number]>("Top weight");
  const [period, setPeriod] = useState<keyof typeof ranges>("3M");
  const [focus, setFocus] = useState<string>();
  const days = new Map<string, Entry["sets"]>();
  for (const e of rows)
    days.set(e.date, [...(days.get(e.date) ?? []), ...e.sets]);
  const weighted = !["Reps", "Sets"].includes(metric);
  const data = [...days].reverse().flatMap(([date, sets]) => {
    const n = metrics(sets)[metric];
    return n === null || (period !== "All" && date < ago(ranges[period] - 1))
      ? []
      : [{ date, n: n * (weighted ? factor : 1), t: Date.parse(date) }];
  });
  const low = Math.min(...data.map((p) => p.n)),
    high = Math.max(...data.map((p) => p.n));
  const target = Math.max(
    weighted ? 0.25 : 1,
    (high - low) / 3 || high * 0.05 || 1,
  );
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    ([1, 2, 2.5, 5, 10].find(
      (n) =>
        n * magnitude >= target &&
        (weighted || Number.isInteger(n * magnitude)),
    ) ?? 10) * magnitude;
  const bottom = Math.max(
    0,
    Math.round((low + high) / 2 / step) * step - 2 * step,
  );
  const top = bottom + step * 4;
  const points = data.map((p) => ({
    ...p,
    x:
      data.length === 1
        ? 50
        : (100 * (p.t - data[0].t)) / (data.at(-1)!.t - data[0].t),
    y: (100 * (top - p.n)) / (top - bottom),
  }));
  const selected = points.find((p) => p.date === focus) ?? points.at(-1);
  const change = selected ? selected.n - data[0].n : 0;
  const line = points.map((p) => p.x + "," + p.y).join(" ");
  const title = weighted ? unit : metric.toLowerCase();
  return (
    <section className="panel">
      <div className="tabs">
        {labels.map((m) => (
          <button
            key={m}
            aria-pressed={metric === m}
            onClick={() => {
              setMetric(m);
              setFocus(undefined);
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="stats">
        <div>
          {selected ? (
            <>
              <div className="num">
                {fmt(selected.n)} <small>{title}</small>
                {!!change && (
                  <span className={change < 0 ? "negative" : "positive"}>
                    {change > 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                    {fmt(Math.abs(change))} {title}
                  </span>
                )}
              </div>
              <div className="muted">
                {dateLabel(selected.date, true)}
                {change !== 0
                  ? " · change since " + dateLabel(points[0].date)
                  : ""}
              </div>
            </>
          ) : (
            <strong>No data</strong>
          )}
        </div>
        <div className="range">
          {(Object.keys(ranges) as (keyof typeof ranges)[]).map((r) => (
            <button
              key={r}
              aria-pressed={period === r}
              onClick={() => {
                setPeriod(r);
                setFocus(undefined);
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      {!selected ? (
        <div className="empty">
          {metric === "Est. 1RM"
            ? "Log a weighted set of 1–10 reps to see an estimate."
            : "No sets in this period. Try All."}
        </div>
      ) : (
        <div
          className="plot"
          role="slider"
          aria-label={metric + " by day"}
          tabIndex={0}
          aria-valuemin={1}
          aria-valuemax={points.length}
          aria-valuenow={points.indexOf(selected) + 1}
          aria-valuetext={
            dateLabel(selected.date, true) + " " + fmt(selected.n) + " " + title
          }
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              setFocus(
                points[
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? points.length - 1
                      : Math.min(
                          points.length - 1,
                          Math.max(
                            0,
                            points.indexOf(selected) +
                              (e.key === "ArrowRight" ? 1 : -1),
                          ),
                        )
                ].date,
              );
            }
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" || e.buttons)
              track(e.currentTarget, e.clientX);
          }}
          onPointerDown={(e) => track(e.currentTarget, e.clientX)}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setFocus(undefined);
          }}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <div className="gridline" key={i} style={{ top: i * 25 + "%" }}>
              <span>
                {(top - i * step).toLocaleString("en-US", {
                  notation: top >= 10000 ? "compact" : "standard",
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".24" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon
              fill="url(#area)"
              points={
                line + " " + points.at(-1)!.x + ",100 " + points[0].x + ",100"
              }
            />
            <polyline
              vectorEffect="non-scaling-stroke"
              strokeWidth="3"
              strokeLinejoin="round"
              stroke="currentColor"
              fill="none"
              points={line}
            />
          </svg>
          <b className="guide" style={{ left: selected.x + "%" }} />
          {points.map((p, i) => (
            <span key={p.date}>
              {(points.length < 40 || selected === p) && (
                <i
                  className={selected === p ? "dot active" : "dot"}
                  style={{ left: p.x + "%", top: p.y + "%" }}
                />
              )}
            </span>
          ))}
          {Array.from({ length: Math.min(5, points.length) }, (_, i) => {
            const count = Math.min(5, points.length),
              ratio = count === 1 ? 0.5 : i / (count - 1);
            const t = points[0].t + ratio * (points.at(-1)!.t - points[0].t);
            return (
              <span
                key={i}
                className="axis"
                style={{ left: ratio * 100 + "%" }}
              >
                {dateLabel(new Date(t).toISOString().slice(0, 10))}
              </span>
            );
          })}
        </div>
      )}
      {metric === "Est. 1RM" && (
        <small>Brzycki estimate from weighted sets of 1–10 reps.</small>
      )}
    </section>
  );
  function track(el: HTMLElement, x: number) {
    const box = el.getBoundingClientRect(),
      at = ((x - box.left) / box.width) * 100;
    setFocus(
      points.reduce((a, b) => (Math.abs(a.x - at) < Math.abs(b.x - at) ? a : b))
        .date,
    );
  }
}
