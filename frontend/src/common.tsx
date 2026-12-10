import { AlertTriangle, X } from "lucide-react";
export function StatusChip({ fraud }: { fraud: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-semibold ${fraud ? "bg-[#fff1ec] text-[#bb634a]" : "bg-[#eaf7f2] text-[#278266]"}`}
    >
      <i
        className={`size-1.5 rounded-full ${fraud ? "bg-[#dd7c5c]" : "bg-[#3eb88f]"}`}
      />
      {fraud ? "Potential fraud" : "Legitimate"}
    </span>
  );
}
export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-3 rounded-xl border border-[#f2d1c8] bg-[#fff6f3] px-4 py-3 text-[12px] text-[#a44436]"
    >
      <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      <span className="flex-1">{message}</span>
      <button onClick={onDismiss} aria-label="Dismiss error">
        <X size={16} />
      </button>
    </div>
  );
}
