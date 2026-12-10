import { BarChart3, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MODEL_OPTIONS, pct, type Metric } from "./types";
export function ModelComparison({
  metrics,
}: {
  metrics: Record<string, Metric>;
}) {
  return (
    <>
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#edf3ff] px-2.5 py-1 text-[10px] font-semibold text-[#5873ae]">
          <BarChart3 size={12} />
          HOLDOUT EVALUATION
        </div>
        <h1 className="text-[26px] font-semibold tracking-[-.045em]">
          Model comparison
        </h1>
        <p className="mt-1 text-[12px] text-[#8391a0]">
          Three models evaluated on the same stratified holdout set.
        </p>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#e9edf2] bg-white px-4 py-3 text-[10px] text-[#788999]">
        <span className="size-2 rounded-full bg-[#42c39a]" />
        Real holdout metrics · 80/20 stratified split · Training-only
        preprocessing · No SMOTE
        {metrics.logistic_regression && (
          <span className="ml-auto text-[#a0acb6]">
            {metrics.logistic_regression.test_rows.toLocaleString()} test
            transactions
          </span>
        )}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {MODEL_OPTIONS.map(([id, name, desc]) => {
          const m = metrics[id];
          return (
            <article
              key={id}
              className="rounded-2xl border border-[#e9edf2] bg-white p-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf7f2] px-2 py-1 text-[9px] font-semibold text-[#25846b]">
                    <span className="size-1.5 rounded-full bg-[#44c89b]" />
                    EVALUATED
                  </span>
                  <h2 className="mt-3 text-[14px] font-semibold">{name}</h2>
                  <p className="mt-1 text-[10px] text-[#8f9ca8]">{desc}</p>
                </div>
                <span className="text-[9px] text-[#9aa6b0]">
                  {m ? `n = ${m.test_rows.toLocaleString()}` : "—"}
                </span>
              </div>
              {m ? (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {[
                      ["Accuracy", m.accuracy],
                      ["Precision", m.precision],
                      ["Recall", m.recall],
                      ["F1 score", m.f1],
                      ["ROC–AUC", m.roc_auc],
                      ["PR–AUC", m.pr_auc],
                    ].map(([k, v]) => (
                      <div
                        key={String(k)}
                        className="rounded-xl bg-[#f7f9fb] px-3 py-2.5"
                      >
                        <div className="text-[9px] text-[#8796a5]">{k}</div>
                        <div className="mt-1 text-[16px] font-semibold tracking-tight">
                          {pct(Number(v))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4">
                    <div className="mb-2 text-[9px] font-semibold tracking-[.1em] text-[#92a0ac]">
                      CONFUSION MATRIX · ACTUAL CLASS BY ROW
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-center text-[10px]">
                      <div className="rounded-lg bg-[#e9f7f1] py-2.5">
                        <strong>
                          {m.confusion_matrix[0][0].toLocaleString()}
                        </strong>
                        <div className="mt-0.5 text-[8px] text-[#488a72]">
                          Legitimate → Legitimate
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#fff4f0] py-2.5">
                        <strong>
                          {m.confusion_matrix[0][1].toLocaleString()}
                        </strong>
                        <div className="mt-0.5 text-[8px] text-[#bc7561]">
                          Legitimate → Fraud
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#fff4f0] py-2.5">
                        <strong>
                          {m.confusion_matrix[1][0].toLocaleString()}
                        </strong>
                        <div className="mt-0.5 text-[8px] text-[#bc7561]">
                          Fraud → Legitimate
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#e9f7f1] py-2.5">
                        <strong>
                          {m.confusion_matrix[1][1].toLocaleString()}
                        </strong>
                        <div className="mt-0.5 text-[8px] text-[#488a72]">
                          Fraud → Fraud
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center text-[11px] text-[#98a4af]">
                  Train models to view real metrics.
                </div>
              )}
            </article>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-6">
          <h2 className="text-[13px] font-semibold">Metric overview</h2>
          <p className="mt-1 text-[10px] text-[#8e9ca9]">
            Score comparison using the holdout set
          </p>
          <div className="mt-4 h-[265px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={MODEL_OPTIONS.map(([id, n]) => ({
                  name: n.replace(" ", "\n"),
                  Precision: metrics[id]?.precision || 0,
                  Recall: metrics[id]?.recall || 0,
                  "F1 score": metrics[id]?.f1 || 0,
                  "PR-AUC": metrics[id]?.pr_auc || 0,
                }))}
                margin={{ top: 4, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  stroke="#eef1f4"
                  vertical={false}
                  strokeDasharray="3 5"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: "#8796a4" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 1]}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  tick={{ fontSize: 9, fill: "#98a5b1" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(v) => pct(Number(v))}
                  contentStyle={{ borderRadius: 12, fontSize: 10 }}
                />
                <Legend wrapperStyle={{ fontSize: 9 }} />
                <Bar dataKey="Precision" fill="#7b9bee" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Recall" fill="#43c39a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="F1 score" fill="#efad59" radius={[3, 3, 0, 0]} />
                <Bar dataKey="PR-AUC" fill="#ba98de" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-[#239273]" />
            <h2 className="text-[13px] font-semibold">
              How to read these scores
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {[
              [
                "Precision",
                "Of all transactions flagged, how many were fraud. Higher precision means fewer false alerts.",
              ],
              [
                "Recall",
                "Of all actual fraudulent transactions, how many the model caught. Higher recall means fewer missed cases.",
              ],
              [
                "ROC–AUC",
                "How well scores separate both classes across thresholds.",
              ],
              [
                "PR–AUC",
                "Precision–recall performance, especially useful for fraud detection.",
              ],
            ].map(([title, copy]) => (
              <div key={title} className="rounded-xl bg-[#f7f9fb] p-3">
                <div className="text-[10px] font-semibold">{title}</div>
                <p className="mt-1 text-[9px] leading-4 text-[#7e8e9c]">
                  {copy}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9px] leading-4 text-[#a0aab4]">
            Metrics reflect the dataset’s balanced class distribution.
            Production fraud rates may differ.
          </p>
        </section>
      </div>
    </>
  );
}
