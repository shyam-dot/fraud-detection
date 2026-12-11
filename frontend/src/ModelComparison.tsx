import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MODEL_OPTIONS, pct, type Metric } from "./types";

export function ModelComparison({ metrics }: { metrics: Record<string, Metric> }) {
  const models = MODEL_OPTIONS.map(([id, name]) => ({ id, name, result: metrics[id] })).filter((model) => model.result);
  const chartData = models.map(({ name, result }) => ({
    model: name,
    "F1 score": result!.f1,
    "ROC-AUC": result!.roc_auc,
    "PR-AUC": result!.pr_auc,
  }));

  return (
    <>
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight text-[#172923]">Model performance</h2>
        <p className="mt-1 text-sm leading-6 text-[#53635b]">Each model was evaluated on the same stratified 20% test set. Scores are shown as percentages.</p>
      </div>

      {models.length ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-[#dfe5e1] bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">Holdout metrics for Logistic Regression, Random Forest, and XGBoost</caption>
              <thead className="bg-[#f1f4f1] text-xs font-semibold text-[#425249]">
                <tr>{["MODEL", "ACCURACY", "PRECISION", "RECALL", "F1 SCORE", "ROC-AUC", "PR-AUC"].map((heading) => <th key={heading} className="whitespace-nowrap px-4 py-3 font-medium">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {models.map(({ id, name, result }) => (
                  <tr key={id} className="border-t border-[#e3e7e4]">
                    <th scope="row" className="whitespace-nowrap px-4 py-4 font-semibold text-[#26362f]">{name}</th>
                    <td className="px-4 py-4 tabular-nums">{pct(result!.accuracy)}</td>
                    <td className="px-4 py-4 tabular-nums">{pct(result!.precision)}</td>
                    <td className="px-4 py-4 tabular-nums">{pct(result!.recall)}</td>
                    <td className="px-4 py-4 font-semibold tabular-nums">{pct(result!.f1)}</td>
                    <td className="px-4 py-4 tabular-nums">{pct(result!.roc_auc)}</td>
                    <td className="px-4 py-4 tabular-nums">{pct(result!.pr_auc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="mt-6 rounded-xl border border-[#dfe5e1] bg-white p-5" aria-labelledby="metric-chart-heading">
            <div className="mb-4">
              <h3 id="metric-chart-heading" className="text-base font-semibold text-[#26362f]">Score comparison</h3>
              <p className="mt-1 text-sm text-[#53635b]">F1 balances precision and recall. ROC-AUC and PR-AUC summarize ranking quality across thresholds.</p>
            </div>
            <div className="h-[280px] w-full" role="img" aria-label="Bar chart comparing F1 score, ROC-AUC, and PR-AUC for the three models">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid stroke="#e8ede9" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="model" tick={{ fontSize: 12, fill: "#53635b" }} tickLine={false} axisLine={{ stroke: "#cbd5ce" }} />
                  <YAxis domain={[0, 1]} tickFormatter={(value) => `${Math.round(value * 100)}%`} tick={{ fontSize: 12, fill: "#53635b" }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => pct(Number(value))} contentStyle={{ border: "1px solid #dfe5e1", borderRadius: 8, fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <Bar dataKey="F1 score" fill="#176b50" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="ROC-AUC" fill="#6b8275" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="PR-AUC" fill="#d29b3d" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <details className="mt-4 rounded-xl border border-[#dfe5e1] bg-white p-4">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-[#26362f]">Confusion matrices</summary>
            <p className="mb-4 text-sm text-[#53635b]">Rows are actual classes; columns are predicted classes.</p>
            <div className="grid gap-5 md:grid-cols-3">
              {models.map(({ id, name, result }) => (
                <div key={id}>
                  <h3 className="mb-2 text-sm font-semibold">{name}</h3>
                  <table className="w-full border-collapse text-center text-sm">
                    <thead><tr><th className="p-2 text-xs font-medium text-[#53635b]" /><th className="p-2 text-xs font-medium text-[#53635b]">Pred. legit</th><th className="p-2 text-xs font-medium text-[#53635b]">Pred. fraud</th></tr></thead>
                    <tbody>{result!.confusion_matrix.map((row, index) => <tr key={index} className="border-t border-[#e3e7e4]"><th className="p-2 text-left text-xs font-medium text-[#53635b]">{index === 0 ? "Actual legit" : "Actual fraud"}</th>{row.map((value, cell) => <td key={cell} className="p-2 tabular-nums">{value.toLocaleString()}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              ))}
            </div>
          </details>
          <p className="mt-4 text-sm leading-6 text-[#53635b]">The dataset has balanced classes. These test-set scores describe the Kaggle data and may not reflect a real payment stream’s fraud rate.</p>
        </>
      ) : (
        <p className="rounded-lg border border-[#dfe5e1] bg-white p-5 text-sm text-[#53635b]">Train the models to view their measured results.</p>
      )}
    </>
  );
}
