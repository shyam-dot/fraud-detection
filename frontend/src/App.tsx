import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  ChevronDown,
  Clock3,
  Fingerprint,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { ErrorBanner } from "./common";
import { Overview } from "./Overview";
import { Detection } from "./Detection";
import { ModelComparison } from "./ModelComparison";
import { History } from "./History";
import { getDashboard, getMetrics, getSamples, request } from "./api";
import type {
  Dashboard,
  Metric,
  ModelId,
  Page,
  Prediction,
  Sample,
} from "./types";
export default function App() {
  const [page, setPage] = useState<Page>("Overview"),
    [model, setModel] = useState<ModelId>("random_forest"),
    [metrics, setMetrics] = useState<Record<string, Metric>>({}),
    [samples, setSamples] = useState<Sample[]>([]),
    [dashboard, setDashboard] = useState<Dashboard | null>(null),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<Prediction | null>(null),
    [mobileOpen, setMobileOpen] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const [h, d, m, s] = await Promise.all([
        request<{ model_ready: boolean }>("/health"),
        getDashboard(),
        getMetrics(),
        getSamples(),
      ]);
      setReady(h.model_ready);
      setDashboard(d);
      setMetrics(m.models);
      setSamples(s);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to reach the API. Check that the backend is running.",
      );
    }
  }, []);
  useEffect(() => {
    refresh();
    const t = setInterval(
      () =>
        getDashboard()
          .then(setDashboard)
          .catch(() => {}),
      20000,
    );
    return () => clearInterval(t);
  }, [refresh]);
  const onPredicted = async () => {
    setDashboard(await getDashboard());
  };
  const nav: [Page, typeof LayoutDashboard, string][] = [
    ["Overview", LayoutDashboard, "Overview"],
    ["Fraud detection", Shield, "Fraud detection"],
    ["Model comparison", BarChart3, "Model comparison"],
    ["History", Clock3, "History"],
  ];
  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#172a40]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[246px] flex-col bg-[#102b3d] px-4 py-5 text-white transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-10 place-items-center rounded-xl bg-[#35c69b] text-[#123647]">
            <Fingerprint size={23} />
          </div>
          <div>
            <div className="text-[17px] font-bold tracking-[-.04em]">
              clearline<span className="text-[#54d3ad]">.</span>
            </div>
            <div className="mt-[-2px] text-[10px] tracking-[.16em] text-[#8ca6b7]">
              FRAUD INTELLIGENCE
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-lg p-2 text-slate-300 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mx-2 mt-9 mb-2 text-[10px] font-semibold tracking-[.16em] text-[#718a9c]">
          WORKSPACE
        </div>
        <nav className="space-y-1">
          {nav.map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => {
                setPage(id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-medium transition ${page === id ? "bg-[#214458] text-white shadow-sm" : "text-[#9cb2c0] hover:bg-[#19394c] hover:text-white"}`}
            >
              <Icon size={17} strokeWidth={1.8} />
              {label}
              {id === "Fraud detection" && (
                <span className="ml-auto size-1.5 rounded-full bg-[#47d5ae]" />
              )}
            </button>
          ))}
        </nav>
        <div className="mx-2 mt-8 mb-3 text-[10px] font-semibold tracking-[.16em] text-[#718a9c]">
          YOUR TOOLS
        </div>
        <button
          onClick={() => setPage("Model comparison")}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium text-[#9cb2c0] hover:bg-[#19394c]"
        >
          <Sparkles size={17} />
          Model insights
          <ArrowRight size={14} className="ml-auto" />
        </button>
        <div className="mt-auto rounded-2xl border border-[#28495b] bg-[#173647] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span
              className={`size-2 rounded-full ${ready ? "bg-[#50d4ac]" : "animate-pulse bg-[#f4b84b]"}`}
            />
            {ready ? "Detection active" : "Models unavailable"}
          </div>
          <p className="mt-2 text-[11px] leading-5 text-[#9bb1bd]">
            {ready
              ? "All three trained models are ready to screen transactions."
              : "Start the API and train models to enable screening."}
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[10px] text-[#668396]">
            <LockKeyhole size={12} />
            Your data stays private
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-[#28495b] pt-4">
          <div className="grid size-9 place-items-center rounded-full bg-[#25495b] text-xs font-semibold text-[#b6d3de]">
            JD
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold">Jordan Davis</div>
            <div className="text-[10px] text-[#8ca6b7]">Risk analyst</div>
          </div>
          <ChevronDown size={15} className="ml-auto text-[#8ca6b7]" />
        </div>
      </aside>
      <div
        className="fixed inset-0 z-30 bg-[#06151e]/40 lg:hidden"
        onClick={() => setMobileOpen(false)}
        style={{ display: mobileOpen ? "block" : "none" }}
      />
      <div className="min-h-screen lg:ml-[246px]">
        <header className="sticky top-0 z-20 flex h-[67px] items-center justify-between border-b border-[#e9edf2] bg-white/90 px-4 backdrop-blur-xl sm:px-7 xl:px-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <div>
              <div className="text-[10px] font-medium text-[#93a1af]">
                {page === "Overview" ? "Good afternoon" : "Workspace"}
                <span className="px-1.5">/</span>
                <span className="text-[#506275]">{page}</span>
              </div>
              {page === "Overview" && (
                <div className="mt-0.5 text-[12px] font-semibold text-[#263e52]">
                  Your fraud activity at a glance
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 rounded-full border border-[#e7ecf0] bg-[#f8fafb] px-2.5 py-1.5 sm:flex">
              <span
                className={`size-1.5 rounded-full ${ready ? "bg-[#20b78b]" : "bg-amber-400"}`}
              />
              <span className="text-[10px] font-medium text-[#526679]">
                {ready ? "System operational" : "Training needed"}
              </span>
            </div>
            <button
              className="relative rounded-lg p-2 text-[#718397] hover:bg-[#f2f5f7]"
              aria-label="Activity"
            >
              <Activity size={17} />
              <i className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[#33c59a]" />
            </button>
            <div className="hidden h-7 w-px bg-[#e7ecf0] sm:block" />
            <button className="flex items-center gap-2 rounded-lg py-1 pr-1">
              <span className="grid size-8 place-items-center rounded-full bg-[#d9f2eb] text-[10px] font-bold text-[#157a60]">
                JD
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[11px] font-semibold">
                  Jordan Davis
                </span>
                <span className="block text-[9px] text-[#8a99a9]">
                  Personal workspace
                </span>
              </span>
              <ChevronDown
                size={14}
                className="hidden text-[#92a0ad] sm:block"
              />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 xl:px-9">
          <ErrorBanner message={error} onDismiss={() => setError("")} />
          {page === "Overview" && (
            <Overview
              data={dashboard}
              metrics={metrics}
              onScreen={() => setPage("Fraud detection")}
              onHistory={() => setPage("History")}
              onCompare={() => setPage("Model comparison")}
            />
          )}
          {page === "Fraud detection" && (
            <Detection
              model={model}
              setModel={setModel}
              samples={samples}
              ready={ready}
              result={result}
              setResult={setResult}
              onPredicted={onPredicted}
              setError={setError}
            />
          )}
          {page === "Model comparison" && <ModelComparison metrics={metrics} />}
          {page === "History" && <History setPage={setPage} />}
        </main>
        <footer className="mx-auto flex max-w-[1440px] flex-col gap-1 border-t border-[#e9edf2] px-4 py-4 text-[9px] text-[#99a5b0] sm:flex-row sm:justify-between sm:px-7 xl:px-9">
          <span>
            Clearline Fraud Intelligence <span className="px-1.5">·</span> 2023
            transaction dataset
          </span>
          <span>
            Model outputs are decision support and should be reviewed by an
            analyst.
          </span>
        </footer>
      </div>
    </div>
  );
}
