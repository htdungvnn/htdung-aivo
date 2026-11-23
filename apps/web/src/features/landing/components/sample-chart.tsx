"use client";

import { useRef, useState, type KeyboardEvent } from "react";

/**
 * One point of a sample chart.
 *
 * Every text is written by the caller: the chart only places the points.
 */
export type SamplePoint = {
  id: string;
  /** The label under the point, such as "1" or "T2". */
  axisLabel: string;
  value: number;
  /** The value as the tooltip shows it, such as "78 kg". */
  valueText: string;
  /** The sentence a screen reader announces, such as "Tuần 1: 78 kg". */
  accessibleName: string;
};

const WIDTH = 560;
const HEIGHT = 220;
const PADDING = { top: 20, right: 16, bottom: 32, left: 44 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;

/**
 * A chart of the landing page that the visitor can explore.
 *
 * The chart is an SVG that renders on the server, so a visitor without
 * JavaScript still sees it. The data points are HTML elements laid over the
 * SVG at the same coordinates: they take one stop of the Tab key and move
 * with the arrow keys, and each one names its value for a screen reader.
 * Hovering or focusing a point shows its value. The line draws in once, with
 * the `aivo-draw` animation of the page, which respects reduced motion.
 *
 * The chart keeps the aspect ratio of its view box, so a percentage of the
 * box is a percentage of the drawing and the points never drift off the line.
 */
export function SampleChart({
  points,
  kind,
  min,
  max,
  ticks,
  color,
  target,
  label,
}: {
  points: readonly SamplePoint[];
  kind: "line" | "bar";
  min: number;
  max: number;
  ticks: readonly { value: number; label: string }[];
  /** A CSS color, such as `var(--aivo-chart-body)`. */
  color: string;
  target?: { value: number; label: string };
  /** The name of the chart. */
  label: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  // The point that holds the Tab stop. It follows the arrow keys, so a
  // visitor who leaves the chart comes back to the point they were reading.
  const [current, setCurrent] = useState(0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);

  const step = points.length > 1 ? PLOT_WIDTH / (points.length - 1) : 0;
  const barStep = PLOT_WIDTH / Math.max(1, points.length);

  const xOf = (index: number): number =>
    kind === "bar"
      ? PADDING.left + barStep * index + barStep / 2
      : PADDING.left + step * index;
  const yOf = (value: number): number =>
    PADDING.top + ((max - value) / (max - min)) * PLOT_HEIGHT;

  const path = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${xOf(index).toFixed(1)} ${yOf(point.value).toFixed(1)}`,
    )
    .join(" ");

  const move = (event: KeyboardEvent<HTMLSpanElement>, index: number) => {
    const last = points.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? Math.min(last, index + 1)
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? Math.max(0, index - 1)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;

    if (next === null) {
      return;
    }

    event.preventDefault();
    setCurrent(next);
    setActive(next);
    refs.current[next]?.focus();
  };

  const shown = active === null ? null : points[active];

  return (
    <figure aria-label={label} className="relative m-0" role="group">
      <div
        className="relative w-full rounded-[var(--radius-card)] border border-forest-800 bg-forest-950/60 p-4"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          fill="none"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        >
          {ticks.map((tick) => (
            <g key={tick.value}>
              <line
                stroke="rgba(35, 74, 56, 0.7)"
                strokeWidth="1"
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={yOf(tick.value)}
                y2={yOf(tick.value)}
              />
              <text
                fill="#64748b"
                fontSize="12"
                textAnchor="end"
                x={PADDING.left - 10}
                y={yOf(tick.value) + 4}
              >
                {tick.label}
              </text>
            </g>
          ))}

          {target ? (
            <line
              stroke="#64748b"
              strokeDasharray="5 5"
              strokeWidth="1.5"
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={yOf(target.value)}
              y2={yOf(target.value)}
            />
          ) : null}

          {kind === "bar"
            ? points.map((point, index) => {
                const width = Math.min(28, barStep * 0.56);
                const top = yOf(point.value);

                return (
                  <rect
                    fill={color}
                    fillOpacity={active === null || active === index ? 1 : 0.45}
                    height={Math.max(0, yOf(min) - top)}
                    key={point.id}
                    rx="6"
                    width={width}
                    x={xOf(index) - width / 2}
                    y={top}
                  />
                );
              })
            : (
                <path
                  className="aivo-draw"
                  d={path}
                  // The length is fixed, so the draw-in animation of the page
                  // fits every line whatever its real length.
                  key={path}
                  pathLength="420"
                  stroke={color}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
              )}

          {kind === "line"
            ? points.map((point, index) => (
                <circle
                  cx={xOf(index)}
                  cy={yOf(point.value)}
                  fill={active === index ? color : "#081610"}
                  key={point.id}
                  r={active === index ? 7 : 5}
                  stroke={color}
                  strokeWidth="2.5"
                />
              ))
            : null}

          {points.map((point, index) => (
            <text
              fill="#64748b"
              fontSize="12"
              key={point.id}
              textAnchor="middle"
              x={xOf(index)}
              y={HEIGHT - 10}
            >
              {point.axisLabel}
            </text>
          ))}
        </svg>

        {points.map((point, index) => (
          <span
            aria-label={point.accessibleName}
            className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-mint-400 focus-visible:ring-offset-2 focus-visible:ring-offset-forest-950"
            data-testid="sample-point"
            key={point.id}
            onBlur={() => setActive(null)}
            onFocus={() => {
              setCurrent(index);
              setActive(index);
            }}
            onKeyDown={(event) => move(event, index)}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            ref={(element) => {
              refs.current[index] = element;
            }}
            role="img"
            style={{
              left: `${(xOf(index) / WIDTH) * 100}%`,
              top: `${(yOf(point.value) / HEIGHT) * 100}%`,
            }}
            tabIndex={index === current ? 0 : -1}
          />
        ))}

        {shown && active !== null ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-[var(--radius-control)] border border-forest-600 bg-forest-800 px-3 py-2 text-[0.8125rem] whitespace-nowrap text-white shadow-[var(--shadow-lift)]"
            data-testid="sample-tooltip"
            style={{
              left: `${(xOf(active) / WIDTH) * 100}%`,
              top: `${(yOf(shown.value) / HEIGHT) * 100}%`,
            }}
          >
            <span className="font-semibold tabular-nums">{shown.valueText}</span>
          </div>
        ) : null}
      </div>

      {target ? (
        <figcaption className="mt-2 flex items-center gap-2 text-[0.8125rem] text-muted">
          <span
            aria-hidden="true"
            className="inline-block w-5 border-t-[1.5px] border-dashed border-muted"
          />
          {target.label}
        </figcaption>
      ) : null}
    </figure>
  );
}
