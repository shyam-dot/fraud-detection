import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ExternalLink, ShieldCheck } from "lucide-react";
import { ErrorBanner } from "./common";
import { Detection } from "./Detection";
import { History } from "./History";
import { ModelComparison } from "./ModelComparison";
import { getDashboard, getMetrics, getSamples, request } from "./api";
import type { Dashboard, Metric, ModelId, Prediction, Sample } from "./types";

const DATASET_URL = "https://www.kaggle.com/datasets/nelgiriyewithana/credit-card-fraud-detection-dataset-2023?utm_source=chatgpt.com";

export default function App() {
  const [model, setModel] = useState<ModelId>("random_forest");
  const [metrics, setMetrics] = useState<Record<string, Metric>>({});
  const [samples, setSamples] = useState<Sample[]>([]);
  const [activity, setActivity] = useState<Dashboard | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Prediction | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const [health, dashboard, evaluation, examples] = await Promise.all([
        request<{ model_ready: boolean }>("/health"),
        getDashboard(), getMetrics(), getSamples(),
      ]);
      setReady(health.model_ready);
      setActivity(dashboard);
      setMetrics(evaluation.models);
      setSamples(examples);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not connect to the fraud detection service.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const handlePrediction = async () => {
    setActivity(await getDashboard());
    setHistoryVersion((version) => version + 1);
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-[#182521]">
      <header className="border-b border-[#e3e7e4] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a href="#top" className="flex items-center gap-3 text-[#172923]"><ShieldCheck aria-hidden="true" className="text-[#176b50]" size={24} /><span className="font-semibold tracking-tight">Credit card fraud detection</span></a>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#52625a]">
            <span className="inline-flex items-center gap-2" aria-live="polite"><span className={`size-2 rounded-full ${ready ? "bg-[#16805b]" : "bg-[#a36c14]"}`} />{ready ? "Models ready" : "Models need training"}</span>
            <a href="#screening" className="hover:text-[#176b50]">Screen a transaction</a>
            <a href="#models" className="hover:text-[#176b50]">Model evaluation</a>
            <a href="#history" className="hover:text-[#176b50]">History</a>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-12">
        <section aria-labelledby="page-title" className="mb-8 max-w-3xl">
          <p className="text-sm font-medium text-[#176b50]">TRANSACTION RISK TOOL</p>
          <h1 id="page-title" className="mt-2 text-3xl font-semibold tracking-tight text-[#172923] sm:text-4xl">Credit card fraud detection</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#53635b]">Choose a real sample or upload transactions. The selected model returns a fraud probability from 0% to 100% and a predicted result.</p>
          <a href={DATASET_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm text-[#176b50] underline decoration-[#a5c2b3] underline-offset-4 hover:decoration-[#176b50]">Kaggle 2023 dataset <ExternalLink size={13} aria-hidden="true" /></a>
        </section>

        <ErrorBanner message={error} onDismiss={() => setError("")} />
        <section id="screening" aria-label="Transaction screening" className="scroll-mt-6">
          <Detection model={model} setModel={setModel} samples={samples} ready={ready} result={result} setResult={setResult} onPredicted={handlePrediction} setError={setError} />
        </section>

        {activity && activity.total_analysed > 0 && <p className="mt-5 text-sm text-[#58675f]" aria-live="polite">Recorded predictions: <strong>{activity.total_analysed.toLocaleString()}</strong> transactions · <strong>{activity.fraudulent.toLocaleString()}</strong> flagged as fraud.</p>}

        <section id="models" aria-label="Model evaluation" className="mt-16 scroll-mt-6 border-t border-[#dfe5e1] pt-8"><ModelComparison metrics={metrics} /></section>
        <section id="history" aria-label="Prediction history" className="mt-16 scroll-mt-6 border-t border-[#dfe5e1] pt-8"><History key={historyVersion} setPage={() => document.getElementById("screening")?.scrollIntoView({ behavior: "smooth" })} /></section>
      </main>

      <footer className="border-t border-[#e3e7e4] bg-white"><div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-sm text-[#53635b] sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>Scores are model estimates based on anonymized transaction data.</span><a href="#top" className="inline-flex items-center gap-1 text-[#176b50] hover:underline">Back to top <ArrowDown className="rotate-180" size={14} /></a></div></footer>
    </div>
  );
}
