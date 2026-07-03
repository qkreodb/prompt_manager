export interface ToastState {
  message: string;
  tone: "success" | "error";
}

export default function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
      <div
        className={`rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-lg ${
          toast.tone === "success" ? "bg-slate-800 dark:bg-slate-600" : "bg-red-600"
        }`}
        role="status"
      >
        {toast.message}
      </div>
    </div>
  );
}
