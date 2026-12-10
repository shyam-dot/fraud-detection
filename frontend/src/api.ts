import type { Dashboard, Metric, Prediction, Sample } from "./types";
export const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API + path, init);
  if (!res.ok) {
    let msg = "Something went wrong. Try again.";
    try {
      const b = await res.json();
      msg =
        typeof b.detail === "string"
          ? b.detail
          : b.detail
            ? JSON.stringify(b.detail)
            : msg;
    } catch {}
    throw Error(msg);
  }
  return res.json();
}
export const getDashboard = () => request<Dashboard>("/dashboard");
export const getHistory = (q = "") =>
  request<{ items: Prediction[] }>(
    "/history" + (q ? "?q=" + encodeURIComponent(q) : ""),
  );
export const getMetrics = () =>
  request<{ models: Record<string, Metric> }>("/model-metrics");
export const getSamples = () => request<Sample[]>("/sample-transactions");
export function saveCsv(rows: Record<string, unknown>[], filename: string) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const csv = [
    cols.join(","),
    ...rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? "")).join(",")),
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
