import { useEffect, useState } from "react";
import { ArrowRight, Download, Search } from "lucide-react";
import { StatusChip } from "./common";
import { getHistory, saveCsv } from "./api";
import { MODEL_OPTIONS, fmtMoney, pct, type Prediction } from "./types";

export function History({ setPage }: { setPage: () => void }) {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<Prediction[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      getHistory(search).then((result) => setItems(result.items)).catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <>
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#172923]">Prediction history</h2>
          <p className="mt-1 text-sm text-[#53635b]">Search or export results from this session.</p>
        </div>
        <button
          onClick={() => saveCsv(items.map((item) => ({
            id: item.id,
            date: item.created_at,
            amount: item.amount,
            status: item.prediction ? "Fraud" : "Legitimate",
            fraud_probability: item.fraud_probability,
            model: MODEL_OPTIONS.find((model) => model[0] === item.model)?.[1],
            source: item.source,
          })), "fraud-detection-history.csv")}
          disabled={!items.length}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#bdc9c1] bg-white px-4 text-sm font-semibold text-[#26362f] hover:bg-[#f4f6f4] disabled:opacity-50"
        >
          <Download size={16} /> Export history
        </button>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#dfe5e1] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#e3e7e4] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-[#26362f]">{items.length.toLocaleString()} results</p>
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-[#cbd5ce] px-3 sm:w-[300px]">
            <Search size={16} aria-hidden="true" className="text-[#53635b]" />
            <span className="sr-only">Search history</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search amount, model, status"
              className="min-w-0 flex-1 bg-transparent text-base text-[#182521] outline-none placeholder:text-[#65746c]"
            />
          </label>
        </div>

        {items.length ? (
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[#f4f6f4] text-xs font-semibold text-[#53635b]">
                <tr>{["DECISION", "AMOUNT", "FRAUD PROBABILITY", "MODEL", "SOURCE", "DATE"].map((heading) => <th key={heading} className="whitespace-nowrap px-4 py-3 font-medium">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-[#e3e7e4]">
                    <td className="px-4 py-3"><StatusChip fraud={!!item.prediction} /></td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">{fmtMoney(item.amount)}</td>
                    <td className="px-4 py-3 tabular-nums">{pct(item.fraud_probability)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{MODEL_OPTIONS.find((model) => model[0] === item.model)?.[1]}</td>
                    <td className="px-4 py-3 text-[#53635b]">{item.source || "single"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#53635b]">{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <h3 className="text-base font-semibold text-[#26362f]">{search ? "No matching results" : "No predictions yet"}</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#53635b]">{search ? "Try another model, amount, or status." : "Evaluate a sample or upload a CSV. Your prediction results will appear here."}</p>
            {!search && <button onClick={setPage} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#176b50]">Screen a transaction <ArrowRight size={15} /></button>}
          </div>
        )}
      </section>
    </>
  );
}
