import { Icon } from "./icon";

const STAT_CARDS = [
  {
    label: "Cân nặng",
    value: "68.2",
    unit: "kg",
    delta: "-3.4kg",
    trend: "down",
    footnote: "Mục tiêu: 66.0kg (đạt 78%)",
    accent: false,
  },
  {
    label: "Tỷ lệ mỡ (% Bodyfat)",
    value: "17.2",
    unit: "%",
    delta: "-2.8%",
    trend: "down",
    footnote: "Vùng thể thao lý tưởng",
    accent: true,
  },
  {
    label: "Tỷ lệ cơ bắp",
    value: "34.2",
    unit: "%",
    delta: "+1.8%",
    trend: "up",
    footnote: "Đang tăng trưởng tích cực",
    accent: false,
  },
  {
    label: "Nhịp tim nghỉ (RHR)",
    value: "58",
    unit: "bpm",
    delta: "Ổn định",
    trend: "heart",
    footnote: "Chỉ số phục hồi tim mạch: 92/100",
    accent: false,
  },
];

const LEGEND_METRICS = [
  {
    name: "Cân nặng",
    value: "68.2",
    unit: "kg",
    delta: "-3.3 kg",
    color: "#f97316",
    trend: "down" as const,
  },
  {
    name: "Tỷ lệ mỡ (% Bodyfat)",
    value: "17.2",
    unit: "%",
    delta: "-3.6%",
    color: "#06b6d4",
    trend: "down" as const,
  },
  {
    name: "Tỷ lệ cơ bắp",
    value: "34.2",
    unit: "%",
    delta: "+1.8%",
    color: "#a855f7",
    trend: "up" as const,
  },
];

export function ProgressFeature() {
  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-outline bg-surface-container p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="rounded bg-surface-container-high px-2.5 py-1 text-caption font-bold text-secondary">
              TÍNH NĂNG 04
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#f97316]">
              Chỉ số &amp; dự báo xu hướng
            </span>
          </div>
          <h3 className="font-headline-md text-headline-md font-bold text-primary">
            Phân tích chỉ số cơ thể &amp; xu hướng sức khỏe
          </h3>
          <p className="mt-1 max-w-2xl text-body-sm text-on-surface-variant">
            Theo dõi biến thiên cân nặng, tỷ lệ % mỡ, chỉ số BMI, khối lượng cơ
            nạc và nhịp tim phục hồi. Trí tuệ nhân tạo dự phóng chu kỳ đạt mục
            tiêu thể hình trong 30 đến 90 ngày tới.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-outline bg-surface-container-lowest px-3 py-1.5 text-[11px] lg:self-auto">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#f97316]" />
          <span className="text-secondary">
            Mô hình dự báo Bayesian 90 ngày
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {STAT_CARDS.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-outline bg-surface p-3.5"
          >
            <div className="mb-1 flex items-center justify-between text-caption text-on-surface-variant">
              <span>{card.label}</span>
              <span className="flex items-center gap-0.5 text-[10px] font-semibold text-success">
                <Icon
                  name={
                    card.trend === "heart"
                      ? "favorite"
                      : card.trend === "up"
                        ? "trending_up"
                        : "trending_down"
                  }
                  size={14}
                />
                {card.delta}
              </span>
            </div>
            <p
              className="font-title-md text-title-md font-bold"
              style={card.accent ? { color: "#f97316" } : { color: "#f1f1f1" }}
            >
              {card.value}{" "}
              <span className="text-caption font-normal text-on-surface-variant">
                {card.unit}
              </span>
            </p>
            <span className="text-[10px] text-secondary">{card.footnote}</span>
          </div>
        ))}
      </div>

      <TrendChart />
    </div>
  );
}

function TrendChart() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-outline bg-surface-container-lowest p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/70 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Icon name="monitoring" size={20} style={{ color: "#f97316" }} />
            <span className="text-body-sm font-bold text-primary">
              Biểu đồ xu hướng sức khỏe đa chiều
            </span>
          </div>
          <span className="flex items-center gap-1.5 rounded border border-outline bg-surface-container px-2.5 py-0.5 text-[11px] font-semibold text-[#f97316]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f97316]" />{" "}
            30 Ngày Gần Nhất (1 Tháng)
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="hidden text-on-surface-variant sm:inline">
            Chu kỳ:
          </span>
          <div className="inline-flex items-center rounded-lg border border-outline bg-surface-container p-0.5">
            <button className="rounded-md px-2.5 py-1 text-[10px] font-semibold text-secondary transition-colors hover:text-primary">
              7 Ngày
            </button>
            <button className="rounded-md bg-[#f97316] px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
              30 Ngày
            </button>
            <button className="rounded-md px-2.5 py-1 text-[10px] font-semibold text-secondary transition-colors hover:text-primary">
              90 Ngày
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {LEGEND_METRICS.map((metric) => (
          <div
            key={metric.name}
            className="flex items-center justify-between rounded-lg border border-outline/80 bg-surface p-2.5"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 flex-shrink-0 rounded-full"
                style={{
                  backgroundColor: metric.color,
                  boxShadow: `0 0 8px ${metric.color}99`,
                }}
              />
              <div>
                <span className="block text-[11px] font-medium leading-none text-secondary">
                  {metric.name}
                </span>
                <span
                  className="text-[15px] font-bold"
                  style={{ color: metric.color }}
                >
                  {metric.value}{" "}
                  <span className="text-[11px] font-normal text-on-surface-variant">
                    {metric.unit}
                  </span>
                </span>
              </div>
            </div>
            <span className="flex items-center gap-0.5 rounded bg-success/10 px-1.5 py-0.5 text-[11px] font-bold text-success">
              <Icon
                name={metric.trend === "up" ? "trending_up" : "trending_down"}
                size={13}
              />
              {metric.delta}
            </span>
          </div>
        ))}
      </div>

      <div className="relative h-56 w-full overflow-hidden rounded-xl border border-outline/60 bg-surface/60 p-2">
        <div className="pointer-events-none absolute bottom-6 left-3 top-2 z-10 flex select-none flex-col justify-between text-[9px] font-mono text-on-surface-variant">
          <span className="font-semibold text-[#f97316]">72.0 kg / 21%</span>
          <span>70.0 kg / 19%</span>
          <span>68.5 kg / 18%</span>
          <span className="font-semibold text-success">
            66.0 kg / 16% (Mục tiêu)
          </span>
        </div>

        <svg
          className="h-full w-full"
          fill="none"
          preserveAspectRatio="none"
          viewBox="0 0 720 180"
        >
          <defs>
            <linearGradient id="gradWeightArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="gradFatArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <filter
              id="glowPurple"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="0"
                floodColor="#a855f7"
                floodOpacity="0.6"
                stdDeviation="2"
              />
            </filter>
          </defs>

          <line
            x1="50"
            y1="25"
            x2="710"
            y2="25"
            stroke="#2a2a2a"
            strokeDasharray="3 3"
          />
          <line
            x1="50"
            y1="65"
            x2="710"
            y2="65"
            stroke="#2a2a2a"
            strokeDasharray="3 3"
          />
          <line
            x1="50"
            y1="105"
            x2="710"
            y2="105"
            stroke="#2a2a2a"
            strokeDasharray="3 3"
          />
          <line
            x1="50"
            y1="145"
            x2="710"
            y2="145"
            stroke="#22C55E"
            strokeDasharray="4 4"
            strokeOpacity="0.4"
          />
          {[70, 170, 280, 390, 500, 700].map((x) => (
            <line key={x} x1={x} y1="15" x2={x} y2="150" stroke="#242424" />
          ))}
          <line
            x1="580"
            y1="15"
            x2="580"
            y2="150"
            stroke="#f97316"
            strokeDasharray="3 3"
            strokeOpacity="0.8"
            strokeWidth="1.5"
          />

          <path
            d="M70 42 C120 44, 170 56, 230 64 C290 72, 350 82, 410 88 C470 94, 530 102, 580 108 L580 150 L70 150 Z"
            fill="url(#gradWeightArea)"
          />
          <path
            d="M70 70 C130 73, 190 85, 260 94 C330 103, 400 114, 480 120 C540 125, 620 131, 700 135 L700 150 L70 150 Z"
            fill="url(#gradFatArea)"
          />

          <path
            d="M70 132 C130 126, 200 120, 280 112 C360 104, 440 92, 510 84 C540 80, 560 76, 580 72"
            stroke="#a855f7"
            strokeWidth="2.5"
            strokeLinecap="round"
            filter="url(#glowPurple)"
          />
          <path
            d="M580 72 C620 66, 660 62, 700 58"
            stroke="#a855f7"
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <path
            d="M70 70 C130 73, 190 85, 260 94 C330 103, 400 114, 480 120 C540 125, 620 131, 700 135"
            stroke="#06b6d4"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
          <path
            d="M70 42 C120 44, 170 56, 230 64 C290 72, 350 82, 410 88 C470 94, 530 102, 580 108"
            stroke="#f97316"
            strokeLinecap="round"
            strokeWidth="3.5"
          />
          <path
            d="M580 108 C620 114, 660 120, 700 124"
            stroke="#ea580c"
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeWidth="2.5"
          />

          <circle
            cx="70"
            cy="42"
            r="3.5"
            fill="#f97316"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="70"
            cy="70"
            r="3"
            fill="#06b6d4"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="70"
            cy="132"
            r="3"
            fill="#a855f7"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="280"
            cy="70"
            r="3.5"
            fill="#f97316"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="280"
            cy="96"
            r="3"
            fill="#06b6d4"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="280"
            cy="112"
            r="3"
            fill="#a855f7"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="500"
            cy="100"
            r="3.5"
            fill="#f97316"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="500"
            cy="122"
            r="3"
            fill="#06b6d4"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="500"
            cy="86"
            r="3"
            fill="#a855f7"
            stroke="#181818"
            strokeWidth="2"
          />
          <circle
            cx="580"
            cy="108"
            r="5"
            fill="#ffffff"
            stroke="#f97316"
            strokeWidth="3"
          />
          <circle
            cx="580"
            cy="128"
            r="4"
            fill="#ffffff"
            stroke="#06b6d4"
            strokeWidth="2.5"
          />
          <circle
            cx="580"
            cy="72"
            r="4"
            fill="#ffffff"
            stroke="#a855f7"
            strokeWidth="2.5"
          />
          <circle
            cx="700"
            cy="124"
            r="4.5"
            fill="#22C55E"
            stroke="#ffffff"
            strokeWidth="2"
          />
          <circle
            cx="700"
            cy="58"
            r="3.5"
            fill="#a855f7"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>

        <div className="pointer-events-none absolute left-[72%] top-2 z-20 flex min-w-[190px] -translate-x-1/2 flex-col gap-1.5 rounded-xl border border-[#f97316] bg-surface/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md sm:left-[75%]">
          <div className="flex items-center justify-between border-b border-outline/70 pb-1">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f97316]" />{" "}
              Ngày 24 (Hôm nay)
            </span>
            <span className="rounded bg-surface-container px-1 text-[9px] font-semibold uppercase text-secondary">
              Đo tự động
            </span>
          </div>
          <div className="flex flex-col gap-1 text-[10px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-secondary">
                <span className="h-0.5 w-2 rounded-full bg-[#f97316]" /> Cân
                nặng:
              </span>
              <span className="font-bold text-primary">
                68.2 kg{" "}
                <span className="font-semibold text-success">(-3.3)</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-secondary">
                <span className="h-0.5 w-2 rounded-full bg-[#06b6d4]" /> % Mỡ:
              </span>
              <span className="font-bold text-[#06b6d4]">
                17.2%{" "}
                <span className="font-semibold text-success">(-3.6%)</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-secondary">
                <span className="h-0.5 w-2 rounded-full bg-[#a855f7]" /> Tỷ lệ
                cơ bắp:
              </span>
              <span className="font-bold text-[#a855f7]">
                34.2%{" "}
                <span className="font-semibold text-success">(+1.8%)</span>
              </span>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-2 z-10 hidden items-center gap-1.5 rounded-md border border-outline bg-surface/90 px-2 py-1 text-[10px] text-secondary backdrop-blur-sm sm:flex">
          <span className="h-2 w-2 rounded-full bg-success" />
          <span>
            Mục tiêu Ngày 30:{" "}
            <strong className="text-white">67.5kg / 16.8%</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-outline px-3 pt-1 text-[11px] font-medium text-on-surface-variant">
        <span className="font-semibold text-[#f97316]">Ngày 1</span>
        <span>Ngày 5</span>
        <span>Ngày 10</span>
        <span>Ngày 15</span>
        <span>Ngày 20</span>
        <span className="rounded bg-[#f97316]/10 px-2 py-0.5 font-bold text-[#f97316]">
          Ngày 24 (Hôm nay)
        </span>
        <span className="font-semibold text-success">Ngày 30 (Dự báo)</span>
      </div>
    </div>
  );
}
