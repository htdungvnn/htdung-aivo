import { METRICS } from "./metrics";

export function MetricsBar() {
  return (
    <section className="w-full border-b border-outline bg-surface py-10">
      <div className="mx-auto max-w-7xl px-margin">
        <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {METRICS.map((metric) => (
            <div
              key={metric.label}
              className="flex flex-col items-center gap-1"
            >
              <span
                className="font-headline-md text-headline-md font-bold"
                style={
                  metric.accent ? { color: "#f97316" } : { color: "#f1f1f1" }
                }
              >
                {metric.value}
              </span>
              <span className="text-caption text-on-surface-variant">
                {metric.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
