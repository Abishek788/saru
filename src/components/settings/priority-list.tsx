"use client";

import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Banknote,
  CreditCard,
  Ellipsis,
  HeartHandshake,
  Landmark,
  ReceiptText,
  ShieldCheck,
  ShoppingBasket,
} from "lucide-react";
import type { AllocationCategory } from "@/types/finance";

const priorityDetails: Record<AllocationCategory, { label: string; description: string; icon: React.ElementType }> = {
  billsReserve: { label: "Essential bills", description: "Housing, transport, and insurance", icon: ReceiptText },
  nepalTransfer: { label: "Nepal family transfer", description: "Your monthly family commitment", icon: HeartHandshake },
  spending: { label: "Basic spending", description: "Groceries and personal allowance", icon: ShoppingBasket },
  emergencySavings: { label: "Emergency savings", description: "Build a starter safety cushion", icon: ShieldCheck },
  creditCardDebt: { label: "Credit-card debt", description: "Reduce high-interest debt", icon: CreditCard },
  houseSavings: { label: "House savings", description: "Move closer to your first home", icon: Landmark },
  buffer: { label: "Extra buffer", description: "Leave breathing room in checking", icon: Ellipsis },
};

export function PriorityList({
  priorities,
  onChange,
}: {
  priorities: AllocationCategory[];
  onChange: (priorities: AllocationCategory[]) => void;
}) {
  function move(index: number, direction: -1 | 1) {
    const destination = index + direction;
    if (destination < 0 || destination >= priorities.length) return;
    const next = [...priorities];
    [next[index], next[destination]] = [next[destination], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-2.5">
      {priorities.map((priority, index) => {
        const detail = priorityDetails[priority] ?? { label: priority, description: "Allocation priority", icon: Banknote };
        const Icon = detail.icon;
        return (
          <motion.div
            layout
            key={priority}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3 dark:border-white/[0.08] dark:bg-white/[0.025]"
          >
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-xs font-bold text-amber-700 shadow-sm dark:bg-white/[0.08] dark:text-amber-400">
              {index + 1}
            </div>
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400">
              <Icon className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">{detail.label}</p>
              <p className="truncate text-xs text-stone-500 dark:text-stone-400">{detail.description}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="grid size-8 place-items-center rounded-lg text-stone-500 transition hover:bg-white hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-25 dark:hover:bg-white/[0.08] dark:hover:text-white"
                aria-label={`Move ${detail.label} up`}
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === priorities.length - 1}
                className="grid size-8 place-items-center rounded-lg text-stone-500 transition hover:bg-white hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-25 dark:hover:bg-white/[0.08] dark:hover:text-white"
                aria-label={`Move ${detail.label} down`}
              >
                <ArrowDown className="size-4" />
              </button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
