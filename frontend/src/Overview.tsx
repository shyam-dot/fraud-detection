import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Clock3,
  ShieldCheck,
  Sparkles,
  WalletCards,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Dashboard, Metric } from "./types";
import { dateLabel, fmtMoney, pct, MODEL_OPTIONS } from "./types";
import { StatusChip } from "./common";
export function Overview({
  data,
  metrics,
  onScreen,
  onHistory,
  onCompare,
}: {
  data: Dashboard | null;
  metrics: Record<string, Metric>;
  onScreen: () => void;
  onHistory: () => void;
  onCompare: () => void;
}) {
  const stats: any[] = [
    [
      "Transactions screened",
      data?.total_analysed ?? 0,
      WalletCards,
      "#edf3ff",
      "#466bca",
      "Across all prediction activity",
    ],
    [
      "Legitimate transactions",
      data?.legitimate ?? 0,
      ShieldCheck,
      "#e9f7f1",
      "#1b9874",
      "Cleared by the model",
    ],
    [
      "Potential fraud",
      data?.fraudulent ?? 0,
      AlertTriangle,
      "#fff2ed",
      "#d16a4b",
      "Flagged for review",
    ],
    [
      "Fraud rate",
      data?.fraud_rate ?? 0,
      Activity,
      "#fff7e9",
      "#c39130",
      "Of all screened activity",
    ],
  ];
  return (
    <>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e8f7f2] px-2.5 py-1 text-[10px] font-semibold text-[#187f63]">
            <Sparkles size={12} />
            LIVE RISK MONITORING
          </div>
          <h1 className="text-[25px] font-semibold tracking-[-.045em] sm:text-[29px]">
            Good afternoon, Jordan <span className="text-[#e5a64b]">✳</span>
          </h1>
          <p className="mt-1 text-[12px] text-[#8391a0]">
            Here’s how your transaction screening is performing.
          </p>
        </div>
        <button
          onClick={onScreen}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#137e68] px-4 text-[12px] font-semibold text-white shadow-[0_5px_14px_rgba(19,126,104,.17)] transition hover:bg-[#106b58]"
        >
          <ShieldCheck size={15} />
          Screen a transaction
          <ArrowRight size={14} />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, val, Icon, bg, color, foot], i) => (
          <div
            key={label}
            className="rounded-2xl border border-[#e9edf2] bg-white p-4 shadow-[0_2px_9px_rgba(26,52,75,.025)] sm:p-5"
          >
            <div className="flex items-start justify-between">
              <div className="text-[11px] font-medium text-[#8190a0]">
                {label}
              </div>
              <span
                className="grid size-8 place-items-center rounded-xl"
                style={{ background: bg, color }}
              >
                <Icon size={16} />
              </span>
            </div>
            <div className="mt-3 text-[26px] font-semibold tracking-[-.045em]">
              {i === 3 ? pct(val) : val.toLocaleString()}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[10px] text-[#93a0ad]">
              <span>{foot}</span>
              {i === 2 && data?.fraudulent ? (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#fff2ed] px-2 py-1 font-semibold text-[#c46648]">
                  <ArrowUpRight size={12} />
                  Review
                </span>
              ) : i === 1 ? (
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#e9f7f1] px-2 py-1 font-semibold text-[#208565]">
                  <Check size={11} />
                  Clear
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.72fr_1fr]">
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[13px] font-semibold">Screening activity</h2>
              <p className="mt-1 text-[10px] text-[#8c9aaa]">
                Daily fraud and legitimate transaction decisions
              </p>
            </div>
            <div className="rounded-lg bg-[#f7f9fb] px-3 py-1.5 text-[10px] font-medium text-[#647689]">
              Last 7 days <ChevronDown size={12} className="ml-1 inline" />
            </div>
          </div>
          <div className="mt-4 h-[222px] w-full">
            {data ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.weekly_activity}
                  margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
                >
                  <defs>
                    <linearGradient id="legitFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor="#52cda5"
                        stopOpacity={0.18}
                      />
                      <stop offset="100%" stopColor="#52cda5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="#eef1f4"
                    strokeDasharray="3 5"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={dateLabel}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#94a2b0", fontSize: 10 }}
                    dy={10}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#94a2b0", fontSize: 10 }}
                  />
                  <Tooltip
                    labelFormatter={(v) => dateLabel(String(v))}
                    contentStyle={{
                      border: "1px solid #e9edf2",
                      borderRadius: 12,
                      fontSize: 11,
                    }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={7}
                    wrapperStyle={{ fontSize: 10, paddingTop: 12 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="legitimate"
                    name="Legitimate"
                    stroke="#36b68e"
                    strokeWidth={2.4}
                    fill="url(#legitFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="fraud"
                    name="Fraud flagged"
                    stroke="#e28364"
                    strokeWidth={2}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-xs text-[#96a4b0]">
                Loading activity…
              </div>
            )}
          </div>
        </section>
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[13px] font-semibold">Decision breakdown</h2>
              <p className="mt-1 text-[10px] text-[#8c9aaa]">
                Screened transactions by outcome
              </p>
            </div>
            <span className="grid size-8 place-items-center rounded-xl bg-[#f3f6fa] text-[#67809a]">
              <BarChart3 size={16} />
            </span>
          </div>
          <div className="relative mx-auto mt-2 h-[190px] max-w-[250px]">
            {data && data.total_analysed > 0 ? (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Legitimate", value: data.legitimate },
                        { name: "Potential fraud", value: data.fraudulent },
                      ]}
                      dataKey="value"
                      innerRadius={63}
                      outerRadius={83}
                      strokeWidth={0}
                      paddingAngle={3}
                      startAngle={90}
                      endAngle={-270}
                    >
                      <Cell fill="#45c69a" />
                      <Cell fill="#e48160" />
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 12, fontSize: 11 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[23px] font-semibold tracking-tight">
                    {data.total_analysed.toLocaleString()}
                  </span>
                  <span className="text-[9px] text-[#93a0ad]">
                    transactions
                  </span>
                </div>
              </>
            ) : (
              <div className="grid h-full place-items-center text-xs text-[#a1acb7]">
                No screened activity yet
              </div>
            )}
          </div>
          <div className="flex justify-center gap-5">
            <span className="flex items-center gap-1.5 text-[10px] text-[#6e7d8b]">
              <i className="size-2 rounded-full bg-[#45c69a]" />
              Legitimate{" "}
              <b className="text-[#2c3e50]">{data?.legitimate ?? 0}</b>
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-[#6e7d8b]">
              <i className="size-2 rounded-full bg-[#e48160]" />
              Fraud <b className="text-[#2c3e50]">{data?.fraudulent ?? 0}</b>
            </span>
          </div>
        </section>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-[#e9edf2] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0f3] px-5 py-4">
            <div>
              <h2 className="text-[13px] font-semibold">Recent decisions</h2>
              <p className="mt-1 text-[10px] text-[#8c9aaa]">
                Your latest prediction activity
              </p>
            </div>
            <button
              onClick={onHistory}
              className="text-[10px] font-semibold text-[#16846a]"
            >
              View all <ArrowRight size={12} className="ml-1 inline" />
            </button>
          </div>
          {data?.recent.length ? (
            <div className="overflow-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[9px] font-semibold text-[#95a3b0]">
                    <th className="px-5 py-2.5 font-medium">DECISION</th>
                    <th className="px-4 py-2.5 font-medium">AMOUNT</th>
                    <th className="px-4 py-2.5 font-medium">MODEL</th>
                    <th className="px-5 py-2.5 text-right font-medium">TIME</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.slice(0, 5).map((r, i) => (
                    <tr
                      key={i}
                      className="border-t border-[#f0f2f4] text-[10px]"
                    >
                      <td className="px-5 py-3">
                        <StatusChip fraud={!!r.prediction} />
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {fmtMoney(r.amount)}
                      </td>
                      <td className="px-4 py-3 text-[#66798b]">
                        {MODEL_OPTIONS.find((x) => x[0] === r.model)?.[1]}
                      </td>
                      <td className="px-5 py-3 text-right text-[#91a0ae]">
                        {new Intl.DateTimeFormat("en", {
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(new Date(r.created_at))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="mx-auto grid size-9 place-items-center rounded-xl bg-[#f0f5f7] text-[#7890a0]">
                <Clock3 size={17} />
              </div>
              <p className="mt-3 text-[11px] font-medium">
                Your decisions will appear here
              </p>
              <p className="mt-1 text-[10px] text-[#94a2af]">
                Screen your first transaction to get started.
              </p>
              <button
                onClick={onScreen}
                className="mt-3 text-[10px] font-semibold text-[#148269]"
              >
                Start screening <ArrowRight size={11} className="ml-1 inline" />
              </button>
            </div>
          )}
        </section>
        <section className="relative overflow-hidden rounded-2xl bg-[#14384a] p-5 text-white sm:p-6">
          <div className="absolute -right-8 -top-10 size-40 rounded-full border border-white/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold tracking-[.1em] text-[#85dfc0]">
                <Sparkles size={11} />
                MODEL HEALTH
              </div>
              <h2 className="mt-3 text-[15px] font-semibold">
                Your models are ready
              </h2>
              <p className="mt-1 max-w-[240px] text-[10px] leading-4 text-[#a8bdc7]">
                Three models trained on the 2023 Kaggle transaction dataset.
              </p>
            </div>
            <div className="grid size-10 place-items-center rounded-xl bg-[#255264] text-[#63d6b3]">
              <ShieldCheck size={19} />
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2">
            {MODEL_OPTIONS.map(([id, name]) => (
              <div
                key={id}
                className="rounded-xl border border-white/10 bg-white/[.045] p-2.5"
              >
                <div className="mb-2 flex items-center gap-1.5">
                  <i className="size-1.5 rounded-full bg-[#55d1ab]" />
                  <span className="text-[9px] font-medium text-[#c3d3d9]">
                    Ready
                  </span>
                </div>
                <div className="text-[10px] font-semibold">{name}</div>
                <div className="mt-1 text-[9px] text-[#92adb8]">
                  {metrics[id] ? `F1 ${pct(metrics[id].f1)}` : "—"}
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={onCompare}
            className="relative mt-4 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#75dfbd]"
          >
            Explore model performance <ArrowRight size={12} />
          </button>
        </section>
      </div>
    </>
  );
}
