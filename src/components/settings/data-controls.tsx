"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Download, RefreshCcw, Trash2, Upload, X } from "lucide-react";
import { useFinance } from "@/context/finance-context";

type PendingAction = "reset" | "clear" | null;

export function DataControls() {
  const { exportData, importData, resetDemo, clearAll } = useFinance();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);

  function downloadExport() {
    const blob = new Blob([exportData()], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `saru-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(href);
    setStatus({ tone: "success", message: "Your Saru data was exported." });
  }

  async function handleImport(file?: File) {
    if (!file) return;
    try {
      const result = importData(await file.text());
      setStatus(
        result.success
          ? { tone: "success", message: "Your Saru data was imported successfully." }
          : { tone: "error", message: result.error ?? "That file is not a valid Saru export." },
      );
    } catch {
      setStatus({ tone: "error", message: "That file could not be read. Choose a valid JSON export." });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function confirmAction() {
    if (pending === "reset") {
      resetDemo();
      setStatus({ tone: "success", message: "The editable demo profile has been restored." });
    }
    if (pending === "clear") {
      clearAll();
      setStatus({ tone: "success", message: "All local financial data has been cleared." });
    }
    setPending(null);
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <ControlButton icon={Download} title="Export JSON" description="Keep a portable backup" onClick={downloadExport} />
        <ControlButton icon={Upload} title="Import JSON" description="Restore a Saru export" onClick={() => inputRef.current?.click()} />
        <ControlButton icon={RefreshCcw} title="Reset demo data" description="Restore the sample profile" onClick={() => setPending("reset")} />
        <ControlButton icon={Trash2} title="Clear all data" description="Start with a blank profile" onClick={() => setPending("clear")} destructive />
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={(event) => void handleImport(event.target.files?.[0])}
      />
      {status ? (
        <div className={`mt-4 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ${status.tone === "success" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-rose-50 text-rose-800 dark:bg-rose-400/10 dark:text-rose-300"}`} role="status">
          {status.tone === "success" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
          <span className="flex-1">{status.message}</span>
          <button type="button" onClick={() => setStatus(null)} aria-label="Dismiss message" className="rounded p-0.5 opacity-65 transition hover:opacity-100"><X className="size-4" /></button>
        </div>
      ) : null}

      <AnimatePresence>
        {pending ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-stone-950/35 p-5 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="data-confirm-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 6 }}
              className="w-full max-w-md rounded-[22px] bg-white p-6 shadow-2xl dark:bg-stone-900"
            >
              <div className={`grid size-11 place-items-center rounded-xl ${pending === "clear" ? "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-400" : "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400"}`}>
                {pending === "clear" ? <Trash2 className="size-5" /> : <RefreshCcw className="size-5" />}
              </div>
              <h3 id="data-confirm-title" className="mt-5 text-xl font-semibold text-stone-950 dark:text-white">
                {pending === "clear" ? "Clear all Saru data?" : "Restore the demo profile?"}
              </h3>
              <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
                {pending === "clear"
                  ? "This removes the financial information stored on this device. Export a backup first if you may need it later."
                  : "This replaces your current values and paycheck history with the original editable sample data."}
              </p>
              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setPending(null)} className="h-11 flex-1 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 dark:border-white/10 dark:text-stone-200 dark:hover:bg-white/[0.06]">Cancel</button>
                <button type="button" onClick={confirmAction} className={`h-11 flex-1 rounded-xl text-sm font-semibold text-white transition ${pending === "clear" ? "bg-rose-700 hover:bg-rose-800" : "bg-amber-600 hover:bg-amber-700"}`}>
                  {pending === "clear" ? "Clear data" : "Reset demo"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function ControlButton({ icon: Icon, title, description, onClick, destructive = false }: { icon: React.ElementType; title: string; description: string; onClick: () => void; destructive?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.985 }}
      className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${destructive ? "border-rose-200/80 hover:border-rose-300 hover:bg-rose-50/60 dark:border-rose-400/15 dark:hover:bg-rose-400/[0.06]" : "border-stone-200/80 hover:border-amber-300 hover:bg-amber-50/40 dark:border-white/[0.08] dark:hover:bg-white/[0.04]"}`}
    >
      <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${destructive ? "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-400" : "bg-stone-100 text-stone-700 dark:bg-white/[0.07] dark:text-stone-300"}`}>
        <Icon className="size-4.5" aria-hidden="true" />
      </div>
      <div>
        <p className={`text-sm font-semibold ${destructive ? "text-rose-800 dark:text-rose-300" : "text-stone-900 dark:text-white"}`}>{title}</p>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{description}</p>
      </div>
    </motion.button>
  );
}
