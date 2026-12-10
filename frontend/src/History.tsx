import { useEffect, useState } from "react";
import { Clock3, Download, Search, ArrowRight } from "lucide-react";
import { StatusChip } from "./common";
import { getHistory, saveCsv } from "./api";
import { MODEL_OPTIONS, fmtMoney, pct, type Prediction } from "./types";
export function History({
  setPage,
}: {
  setPage: (p: "Fraud detection") => void;
}) {
  const [search, setSearch] = useState(""),
    [items, setItems] = useState<Prediction[]>([]);
  useEffect(() => {
    const t = setTimeout(
      () =>
        getHistory(search)
          .then((x) => setItems(x.items))
          .catch(() => {}),
      200,
    );
    return () => clearTimeout(t);
  }, [search]);
  return (
    <>
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#f2effb] px-2.5 py-1 text-[10px] font-semibold text-[#7862ab]">
            <Clock3 size={12} />
            PREDICTION LOG
          </div>
          <h1 className="text-[26px] font-semibold tracking-[-.045em]">
            History
          </h1>
          <p className="mt-1 text-[12px] text-[#8391a0]">
            Search and export your recorded model decisions.
          </p>
        </div>
        <button
          onClick={() =>
            saveCsv(
              items.map((h) => ({
                id: h.id,
                date: h.created_at,
                amount: h.amount,
                status: h.prediction ? "Fraud" : "Legitimate",
                fraud_probability: h.fraud_probability,
                model: MODEL_OPTIONS.find((x) => x[0] === h.model)?.[1],
                source: h.source,
              })),
              "clearline-history.csv",
            )
          }
          disabled={!items.length}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#dfe7eb] bg-white px-3 text-[10px] font-semibold text-[#52697d] disabled:opacity-50"
        >
          <Download size={14} />
          Export history
        </button>
      </div>
      <section className="overflow-hidden rounded-2xl border border-[#e9edf2] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#edf0f3] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] font-semibold">
            All predictions{" "}
            <span className="ml-1 font-normal text-[#94a1ad]">
              {items.length} records
            </span>
          </div>
          <div className="flex h-9 items-center gap-2 rounded-lg border border-[#e6ebf0] px-3 sm:w-[250px]">
            <Search size={14} className="text-[#91a0ae]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search amount, model, status…"
              className="min-w-0 flex-1 bg-transparent text-[10px] outline-none placeholder:text-[#a1acb6]"
            />
          </div>
        </div>
        {items.length ? (
          <div className="max-h-[640px] overflow-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-[#fbfcfd] text-[9px] font-semibold text-[#8e9ba8]">
                <tr>
                  {[
                    "DECISION",
                    "TRANSACTION AMOUNT",
                    "FRAUD PROBABILITY",
                    "MODEL",
                    "SOURCE",
                    "DATE & TIME",
                  ].map((x) => (
                    <th
                      key={x}
                      className="whitespace-nowrap px-5 py-3 font-medium"
                    >
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((x) => (
                  <tr
                    key={x.id}
                    className="border-t border-[#f0f2f4] text-[10px]"
                  >
                    <td className="px-5 py-3">
                      <StatusChip fraud={!!x.prediction} />
                    </td>
                    <td className="px-5 py-3 font-semibold">
                      {fmtMoney(x.amount)}
                    </td>
                    <td className="px-5 py-3">{pct(x.fraud_probability)}</td>
                    <td className="px-5 py-3 text-[#61768a]">
                      {MODEL_OPTIONS.find((m) => m[0] === x.model)?.[1]}
                    </td>
                    <td className="px-5 py-3 text-[#8796a4]">
                      {x.source || "single"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-[#8796a4]">
                      {new Intl.DateTimeFormat("en", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(x.created_at))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid min-h-[270px] place-items-center p-5 text-center">
            <div>
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#f0f5f7] text-[#8198a5]">
                <Search size={20} />
              </div>
              <div className="mt-3 text-[12px] font-semibold">
                {search ? "No matching predictions" : "No predictions yet"}
              </div>
              <p className="mt-1 text-[10px] text-[#95a2ae]">
                {search
                  ? "Try a different search term."
                  : "Screen a transaction to see your saved decisions here."}
              </p>
              {!search && (
                <button
                  onClick={() => setPage("Fraud detection")}
                  className="mt-3 text-[10px] font-semibold text-[#188269]"
                >
                  Screen a transaction{" "}
                  <ArrowRight size={11} className="ml-1 inline" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
