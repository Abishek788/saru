"use client";

import { motion } from "framer-motion";
import {
  Banknote,
  CircleDollarSign,
  CreditCard,
  Ellipsis,
  HeartHandshake,
  Landmark,
  ReceiptText,
  ShieldCheck,
  ShoppingBasket,
} from "lucide-react";
import type { AllocationCategory, PaycheckAllocation } from "@/types/finance";
import { formatCurrency } from "@/lib/format";
import { ProgressBar } from "@/components/ui/progress-bar";

const allocationVisuals: Record<AllocationCategory, { icon: React.ElementType; tone: string }> = {
  billsReserve: { icon: ReceiptText, tone: "bg-stone-100 text-stone-700 dark:bg-white/[0.08] dark:text-stone-300" },
  nepalTransfer: { icon: HeartHandshake, tone: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400" },
  spending: { icon: ShoppingBasket, tone: "bg-yellow-50 text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-400" },
  emergencySavings: { icon: ShieldCheck, tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400" },
  creditCardDebt: { icon: CreditCard, tone: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-400" },
  houseSavings: { icon: Landmark, tone: "bg-orange-50 text-orange-700 dark:bg-orange-400/10 dark:text-orange-400" },
  buffer: { icon: Ellipsis, tone: "bg-stone-100 text-stone-600 dark:bg-white/[0.08] dark:text-stone-300" },
};

export function AllocationEditor({
  allocations,
  paycheckAmount,
  onChange,
}: {
  allocations: PaycheckAllocation[];
  paycheckAmount: number;
  onChange: (allocations: PaycheckAllocation[]) => void;
}) {
  const total = allocations.reduce((sum, allocation) => sum + allocation.amount, 0);
  const remaining = paycheckAmount - total;
  const percentage = paycheckAmount > 0 ? (total / paycheckAmount) * 100 : 0;

  function updateAmount(category: AllocationCategory, amount: number) {
    onChange(
      allocations.map((allocation) =>
        allocation.category === category
          ? { ...allocation, amount: Math.max(0, Number.isFinite(amount) ? amount : 0) }
          : allocation,
      ),
    );
  }

  return (
    <section className="overflow-hidden rounded-[20px] border border-stone-200/80 bg-white shadow-[0_16px_42px_-30px_rgba(41,37,36,0.42)] dark:border-white/[0.08] dark:bg-white/[0.045]">
      <div className="flex flex-col gap-4 border-b border-stone-100 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6 dark:border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-amber-700 dark:text-amber-400">
            <CircleDollarSign className="size-4" aria-hidden="true" />
            Recommended allocation
          </div>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-stone-950 dark:text-white">Give every dollar a next step.</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-stone-500 dark:text-stone-400">Adjust any amount. The explanation beneath each recommendation shows exactly how it was calculated.</p>
        </div>
        <div className="shrink-0 text-left sm:text-right">
          <p className="text-xs font-medium text-stone-400">Allocated</p>
          <p className={`mt-1 text-xl font-semibold ${remaining < -0.005 ? "text-rose-700 dark:text-rose-400" : "text-stone-950 dark:text-white"}`}>{formatCurrency(total)}</p>
        </div>
      </div>

      <div className="divide-y divide-stone-100 px-5 sm:px-6 dark:divide-white/[0.07]">
        {allocations.map((allocation, index) => {
          const visual = allocationVisuals[allocation.category] ?? { icon: Banknote, tone: "bg-stone-100 text-stone-600" };
          const Icon = visual.icon;
          const changed = Math.abs(allocation.amount - allocation.recommendedAmount) > 0.009;
          return (
            <motion.div
              key={allocation.category}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.035, duration: 0.3 }}
              className="grid gap-3 py-4 sm:grid-cols-[44px_minmax(0,1fr)_150px] sm:items-center"
            >
              <div className={`grid size-10 place-items-center rounded-xl ${visual.tone}`}>
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">{allocation.label}</p>
                  {changed ? (
                    <button type="button" onClick={() => updateAmount(allocation.category, allocation.recommendedAmount)} className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500 transition hover:text-stone-900 dark:bg-white/[0.07] dark:text-stone-400 dark:hover:text-white">
                      Reset to {formatCurrency(allocation.recommendedAmount)}
                    </button>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-5 text-stone-500 dark:text-stone-400">{allocation.explanation}</p>
              </div>
              <label className="flex h-11 items-center rounded-xl border border-stone-200 bg-stone-50 px-3 transition focus-within:border-amber-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10 dark:border-white/10 dark:bg-white/[0.035] dark:focus-within:bg-white/[0.06]">
                <span className="mr-2 text-sm text-stone-400">$</span>
                <input
                  aria-label={`${allocation.label} allocation`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={allocation.amount}
                  onChange={(event) => updateAmount(allocation.category, Number(event.target.value))}
                  className="min-w-0 flex-1 bg-transparent text-right text-sm font-semibold text-stone-950 outline-none dark:text-white"
                />
              </label>
            </motion.div>
          );
        })}
      </div>

      <div className="border-t border-stone-100 bg-stone-50/70 p-5 sm:p-6 dark:border-white/[0.07] dark:bg-white/[0.02]">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="font-medium text-stone-600 dark:text-stone-300">Paycheck used</span>
          <span className="font-semibold text-stone-950 dark:text-white">{Math.max(0, Math.round(percentage))}%</span>
        </div>
        <ProgressBar value={Math.min(100, Math.max(0, percentage))} className="mt-2.5" />
        <div className={`mt-4 flex items-center justify-between gap-4 rounded-xl px-3.5 py-3 text-sm ${remaining < -0.005 ? "bg-rose-50 text-rose-800 dark:bg-rose-400/10 dark:text-rose-300" : "bg-white text-stone-600 shadow-sm dark:bg-white/[0.04] dark:text-stone-300"}`}>
          <span>{remaining < -0.005 ? "Over paycheck by" : "Still unallocated"}</span>
          <span className="font-semibold">{formatCurrency(Math.abs(remaining))}</span>
        </div>
      </div>
    </section>
  );
}
