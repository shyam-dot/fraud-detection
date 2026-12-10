import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CloudUpload,
  CreditCard,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  LockKeyhole,
  Shield,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { StatusChip } from "./common";
import { request, saveCsv } from "./api";
import {
  fmtMoney,
  pct,
  MODEL_OPTIONS,
  type ModelId,
  type Prediction,
  type Sample,
} from "./types";
function ResultCard({
  result: r,
  onExport,
}: {
  result: Prediction;
  onExport: () => void;
}) {
  const fraud = !!r.prediction;
  return (
    <div className="mt-6">
      <div
        className={`rounded-2xl border p-5 ${fraud ? "border-[#f4d2c6] bg-[#fff8f5]" : "border-[#cdeade] bg-[#f4fbf7]"}`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`grid size-11 place-items-center rounded-xl ${fraud ? "bg-[#ffebe3] text-[#c16549]" : "bg-[#e1f5ec] text-[#268568]"}`}
          >
            {fraud ? <AlertTriangle size={21} /> : <ShieldCheck size={21} />}
          </span>
          <div>
            <div
              className={`text-[14px] font-semibold ${fraud ? "text-[#a74f3b]" : "text-[#19785e]"}`}
            >
              {fraud
                ? "Potential fraud detected"
                : "Transaction appears legitimate"}
            </div>
            <div className="mt-1 text-[10px] text-[#8897a3]">
              {r.model_name} decision
            </div>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-white/80 p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[9px] text-[#8997a4]">
                Estimated fraud probability
              </div>
              <div
                className={`mt-1 text-[29px] font-semibold tracking-[-.05em] ${fraud ? "text-[#bd6247]" : "text-[#21836a]"}`}
              >
                {pct(r.fraud_probability)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] text-[#94a1ab]">
                Transaction amount
              </div>
              <div className="mt-1 text-[13px] font-semibold">
                {fmtMoney(r.amount)}
              </div>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#edf0f2]">
            <div
              className={`h-full rounded-full ${fraud ? "bg-[#df805f]" : "bg-[#3cbe94]"}`}
              style={{
                width: `${Math.max(1, Math.min(r.fraud_probability * 100, 100))}%`,
              }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[9px] text-[#92a0ab]">
            <span>Lower risk</span>
            <span>Higher risk</span>
          </div>
        </div>
        <div
          className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[9px] leading-4 ${fraud ? "bg-[#fff1ec] text-[#a95a46]" : "bg-[#eaf7f1] text-[#3b7964]"}`}
        >
          <Check size={13} className="shrink-0" />
          <span>
            This is a model estimate. Review the transaction before taking
            action.
          </span>
        </div>
      </div>
      <button
        onClick={onExport}
        className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#e2e9ed] bg-white text-[10px] font-semibold text-[#566b7c]"
      >
        <Download size={13} />
        Download this result
      </button>
    </div>
  );
}
export function Detection({
  model,
  setModel,
  samples,
  ready,
  result,
  setResult,
  onPredicted,
  setError,
}: {
  model: ModelId;
  setModel: (m: ModelId) => void;
  samples: Sample[];
  ready: boolean;
  result: Prediction | null;
  setResult: (p: Prediction) => void;
  onPredicted: () => Promise<void>;
  setError: (e: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [batch, setBatch] = useState<Prediction[]>([]),
    [batchName, setBatchName] = useState(""),
    [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const execute = async (s: Sample) => {
    setBusy(true);
    setError("");
    setBatch([]);
    try {
      const r = await request<Prediction>("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Amount: s.amount, features: s.features, model }),
      });
      setResult(r);
      await onPredicted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Prediction failed.");
    } finally {
      setBusy(false);
    }
  };
  const onFile = (f?: File) => {
    setError("");
    setBatch([]);
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".csv")) {
      setError("Please choose a .csv file.");
      return;
    }
    if (f.size > 12 * 1024 * 1024) {
      setError("This file is over the 12 MB upload limit.");
      return;
    }
    setFile(f);
  };
  const runBatch = async () => {
    if (!file) {
      setError("Choose a CSV file to continue.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await request<{ items: Prediction[] }>(
        "/predict-batch?model=" + model,
        { method: "POST", body: fd },
      );
      setBatch(r.items);
      setBatchName(file.name);
      await onPredicted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Batch prediction failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#e8f7f2] px-2.5 py-1 text-[10px] font-semibold text-[#187f63]">
          <ShieldCheck size={12} />
          TRANSACTION SCREENING
        </div>
        <h1 className="text-[26px] font-semibold tracking-[-.045em]">
          Fraud detection
        </h1>
        <p className="mt-1 text-[12px] text-[#8391a0]">
          Screen individual transactions or review an entire batch.
        </p>
      </div>
      <div className="mb-4 flex max-w-max gap-1 rounded-xl border border-[#e9edf2] bg-white p-1">
        <button className="rounded-lg bg-[#e9f6f2] px-4 py-2 text-[11px] font-semibold text-[#147e67]">
          Single transaction
        </button>
        <button
          onClick={() =>
            document
              .getElementById("batch-upload")
              ?.scrollIntoView({ behavior: "smooth" })
          }
          className="rounded-lg px-4 py-2 text-[11px] font-medium text-[#718295] hover:bg-slate-50"
        >
          Bulk CSV upload
        </button>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.22fr_.78fr]">
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-7">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[14px] font-semibold">
                Choose a sample transaction
              </h2>
              <p className="mt-1 text-[11px] text-[#8b99a7]">
                Explore how the model evaluates real examples.
              </p>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-[#eef4fb] text-[#6484b3]">
              <CreditCard size={17} />
            </span>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {samples.slice(0, 8).map((s) => (
              <button
                key={s.sample_id}
                onClick={() => execute(s)}
                disabled={busy || !ready}
                className="group rounded-xl border border-[#e9edf1] p-3 text-left transition hover:border-[#a5dccb] hover:bg-[#f7fcfa] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-medium text-[#9aa7b4]">
                    {s.sample_id}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${"bg-[#edf3f7] text-[#61788b]"}`}
                  >
                    {"Sample transaction"}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-[14px] font-semibold tracking-tight">
                    {fmtMoney(s.amount)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#6b8b91] opacity-0 transition group-hover:opacity-100">
                    Screen <ArrowRight size={11} />
                  </span>
                </div>
              </button>
            ))}
          </div>
          {samples.length === 0 && (
            <div className="mt-5 rounded-xl bg-[#f7f9fb] p-5 text-center text-[11px] text-[#91a0ad]">
              Train models to load real sample transactions.
            </div>
          )}
          <div className="mt-5 flex flex-col gap-3 rounded-xl bg-[#f7f9fb] p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="prediction-model"
                className="block text-[10px] font-semibold"
              >
                Prediction model
              </label>
              <p className="mt-1 text-[9px] text-[#8f9daa]">
                Choose which model will evaluate the sample.
              </p>
            </div>
            <select
              id="prediction-model"
              value={model}
              onChange={(e) => setModel(e.target.value as ModelId)}
              className="h-10 min-w-[190px] rounded-lg border border-[#e4eaf0] bg-white px-3 text-[11px] font-medium text-[#354a5e]"
            >
              {MODEL_OPTIONS.map(([id, n]) => (
                <option key={id} value={id}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </section>
        <section className="rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[14px] font-semibold">Latest result</h2>
              <p className="mt-1 text-[11px] text-[#8b99a7]">
                A clear risk readout for your transaction.
              </p>
            </div>
            {result && (
              <span className="rounded-full bg-[#f2f5f7] px-2 py-1 text-[9px] text-[#778999]">
                Just now
              </span>
            )}
          </div>
          {busy && (
            <div className="my-10 flex flex-col items-center">
              <LoaderCircle className="animate-spin text-[#26876e]" />
              <span className="mt-3 text-[11px] text-[#8493a2]">
                Evaluating transaction…
              </span>
            </div>
          )}
          {!result && !busy && (
            <div className="grid min-h-[256px] place-items-center">
              <div className="text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eef6f3] text-[#45957b]">
                  <Shield size={25} />
                </div>
                <div className="mt-4 text-[12px] font-semibold">
                  Ready to screen
                </div>
                <p className="mx-auto mt-1 max-w-[220px] text-[10px] leading-4 text-[#96a3af]">
                  Select any real sample to see a model prediction and fraud
                  probability.
                </p>
              </div>
            </div>
          )}
          {result && !busy && (
            <ResultCard
              result={result}
              onExport={() =>
                saveCsv(
                  [result as unknown as Record<string, unknown>],
                  "clearline-prediction.csv",
                )
              }
            />
          )}
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#f8fafb] px-3 py-2.5 text-[9px] leading-4 text-[#8b99a7]">
            <LockKeyhole size={13} className="shrink-0 text-[#7d929b]" />
            Anonymized PCA data stays behind the scenes. No manual entry needed.
          </div>
        </section>
      </div>
      <section
        id="batch-upload"
        className="mt-4 rounded-2xl border border-[#e9edf2] bg-white p-5 sm:p-7"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold">
              Bulk transaction screening
            </h2>
            <p className="mt-1 text-[11px] text-[#8b99a7]">
              Upload a CSV with Amount and V1–V28. Optional ID or Class columns
              are ignored.
            </p>
          </div>
          <button
            onClick={() => {
              if (!samples.length) {
                setError("Train models before downloading the template.");
                return;
              }
              saveCsv(
                samples
                  .slice(0, 3)
                  .map((s) => ({
                    id: s.sample_id,
                    ...s.features,
                    Amount: s.amount,
                  })),
                "clearline-upload-template.csv",
              );
            }}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#dfe7eb] px-3 text-[10px] font-semibold text-[#52697d] hover:bg-[#f7fafb]"
          >
            <Download size={14} />
            Download template
          </button>
        </div>
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload a transaction CSV file"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            onFile(e.dataTransfer.files[0]);
          }}
          onClick={() => fileRef.current?.click()}
          className={`upload-dash mt-5 flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-xl text-center transition ${drag ? "bg-[#eff9f5]" : "bg-[#fbfcfd] hover:bg-[#f6faf9]"}`}
        >
          <input
            ref={fileRef}
            id="batch-file"
            name="file"
            aria-label="Upload CSV transactions"
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onFile(e.target.files?.[0])
            }
          />
          {file ? (
            <>
              <div className="grid size-10 place-items-center rounded-xl bg-[#e8f7f1] text-[#21866b]">
                <FileSpreadsheet size={18} />
              </div>
              <div className="mt-2 text-[11px] font-semibold">{file.name}</div>
              <div className="mt-0.5 text-[9px] text-[#8c9aa7]">
                {(file.size / 1024).toFixed(0)} KB · Click to replace
              </div>
            </>
          ) : (
            <>
              <div className="grid size-10 place-items-center rounded-xl bg-[#eef3f7] text-[#7790a2]">
                <CloudUpload size={19} />
              </div>
              <div className="mt-2 text-[11px] font-semibold">
                Drop your CSV here or{" "}
                <span className="text-[#21846c]">browse files</span>
              </div>
              <div className="mt-1 text-[9px] text-[#98a4af]">
                Up to 12 MB · 10,000 transactions · UTF-8 CSV
              </div>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 text-[10px] text-[#8391a0]">
            <span className="grid size-5 place-items-center rounded-full bg-[#eaf7f2] text-[#24866c]">
              ✓
            </span>
            Required: Amount and V1–V28
          </div>
          <button
            onClick={runBatch}
            disabled={busy || !file || !ready}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#137e68] px-5 text-[11px] font-semibold text-white transition hover:bg-[#106c58] disabled:cursor-not-allowed disabled:bg-[#b6c5c8]"
          >
            {busy ? (
              <LoaderCircle className="animate-spin" size={14} />
            ) : (
              <Upload size={14} />
            )}
            Run batch screening
          </button>
        </div>
        {batch.length > 0 && (
          <div className="mt-6 overflow-hidden rounded-xl border border-[#e9edf2]">
            <div className="flex flex-col justify-between gap-2 bg-[#f8fafb] px-4 py-3 sm:flex-row sm:items-center">
              <div className="text-[11px] font-semibold">
                {batch.length.toLocaleString()} transactions screened{" "}
                <span className="font-normal text-[#8d9aa7]">
                  · {batchName}
                </span>
              </div>
              <button
                onClick={() =>
                  saveCsv(
                    batch.map((x) => ({
                      row: x.row_number,
                      amount: x.amount,
                      status: x.status,
                      fraud_probability: x.fraud_probability,
                      model: x.model_name,
                      created_at: x.created_at,
                    })),
                    "clearline-results.csv",
                  )
                }
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#16836a]"
              >
                <Download size={13} />
                Download results
              </button>
            </div>
            <div className="max-h-[290px] overflow-auto">
              <table className="w-full text-left text-[10px]">
                <thead className="sticky top-0 bg-white text-[9px] text-[#8e9ba8]">
                  <tr>
                    {[
                      "ROW",
                      "AMOUNT",
                      "DECISION",
                      "FRAUD PROBABILITY",
                      "MODEL",
                    ].map((x) => (
                      <th key={x} className="px-4 py-2 font-medium">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batch.slice(0, 100).map((x) => (
                    <tr key={x.id} className="border-t border-[#f0f2f4]">
                      <td className="px-4 py-2.5 text-[#8291a0]">
                        {x.row_number}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {fmtMoney(x.amount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusChip fraud={!!x.prediction} />
                      </td>
                      <td className="px-4 py-2.5">
                        {pct(x.fraud_probability)}
                      </td>
                      <td className="px-4 py-2.5 text-[#718294]">
                        {x.model_name}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {batch.length > 100 && (
                <div className="p-2 text-center text-[9px] text-[#8c99a5]">
                  Showing first 100 rows. Download all results.
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
