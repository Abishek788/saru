"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  Check,
  CircleDollarSign,
  CreditCard,
  Gift,
  Home,
  LockKeyhole,
  PiggyBank,
  Pin,
  Sparkles,
  WalletCards,
} from "lucide-react";
import { useEffect, useState } from "react";

import { formatCurrency, formatDate } from "@/lib/format";
import type {
  PaycheckRoadmapEvent,
  PaycheckRoadmapNode,
  PaycheckRoadmapProjection,
} from "@/types/finance";

type PaycheckRoadmapProps = {
  projection: PaycheckRoadmapProjection;
};

export function PaycheckRoadmap({ projection }: PaycheckRoadmapProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="paycheck-journey-heading"
      className="rounded-[28px] border border-[#E8E3DB] bg-white px-4 py-6 shadow-[0_14px_45px_rgba(55,47,39,0.06)] dark:border-white/8 dark:bg-[#1B1A18] sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="flex flex-col gap-4 border-b border-[#ECE8E1] pb-6 dark:border-white/8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B65F1A] dark:text-[#E99550]">
            <WalletCards aria-hidden="true" className="h-3.5 w-3.5" />
            Paycheck journey
          </div>
          <h2
            id="paycheck-journey-heading"
            className="text-2xl font-semibold tracking-[-0.025em] text-[#25221F] dark:text-[#F3EFEA]"
          >
            One paycheck. One clear step closer.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#716B64] dark:text-[#AAA39B]">
            Every lesson has a job: protect today, reduce debt, and build the
            cash you need for your first home.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex w-fit items-center gap-2 rounded-full border border-[#E7D8C7] bg-[#FFF8F0] px-3 py-2 text-xs font-medium text-[#A65313] dark:border-[#6B4729] dark:bg-[#31251B] dark:text-[#ED9C56]"><CircleDollarSign aria-hidden="true" className="h-3.5 w-3.5" />{projection.completedPaychecks} complete · {projection.remainingPaychecks} remaining</div>
          {projection.entries.some((entry) => entry.kind === "paycheck" && entry.paycheck.status === "current") ? <button type="button" onClick={() => document.getElementById("current-paycheck")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="rounded-full border border-[#E7D8C7] bg-white px-3 py-2 text-xs font-semibold text-[#A65313] transition hover:border-[#E67E22] hover:bg-[#FFF8F0] dark:border-white/10 dark:bg-white/[0.05] dark:text-[#ED9C56] dark:hover:bg-[#31251B]">Jump to current paycheck</button> : null}
        </div>
      </div>

      <div className="relative mx-auto mt-8 max-w-4xl pb-2">
        <div
          aria-hidden="true"
          className="absolute bottom-8 left-5 top-4 w-px bg-gradient-to-b from-[#6F9375] via-[#E67E22] to-[#DED8CF] dark:from-[#6F9375] dark:via-[#E67E22] dark:to-white/10 sm:left-7"
        />
        <ol className="relative space-y-5 sm:space-y-7">
          {projection.entries.map((entry, index) =>
            entry.kind === "paycheck" ? (
              <PaycheckTimelineItem
                key={entry.paycheck.id}
                node={entry.paycheck}
                index={index}
                reduceMotion={Boolean(reduceMotion)}
              />
            ) : (
              <CelebrationTimelineItem
                key={entry.event.id}
                event={entry.event}
                autoCelebrate={entry.event.afterPaycheck <= projection.completedPaychecks}
                reduceMotion={Boolean(reduceMotion)}
              />
            ),
          )}
        </ol>
      </div>
    </section>
  );
}

function PaycheckTimelineItem({
  node,
  index,
  reduceMotion,
}: {
  node: PaycheckRoadmapNode;
  index: number;
  reduceMotion: boolean;
}) {
  const completed = node.status === "completed";
  const current = node.status === "current";
  const billsPaidTotal = node.billsPaid.reduce((sum, bill) => sum + bill.amount, 0);

  return (
    <li id={current ? "current-paycheck" : undefined} className="grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-4">
      <div className="relative z-10 flex justify-center pt-5">
        {current ? (
          <motion.span
            aria-hidden="true"
            className="absolute h-10 w-10 rounded-full bg-[#E67E22]"
            animate={reduceMotion ? undefined : { scale: [1, 1.45, 1], opacity: [0.2, 0, 0.2] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : null}
        <motion.div
          initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }}
          whileInView={reduceMotion ? undefined : { scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 260, damping: 22, delay: Math.min(index * 0.015, 0.25) }}
          className={`relative grid h-10 w-10 place-items-center rounded-full border-[4px] border-white shadow-[0_6px_18px_rgba(51,43,35,0.12)] dark:border-[#1B1A18] ${
            completed
              ? "bg-[#6F9375] text-white"
              : current
                ? "bg-[#E67E22] text-white shadow-[0_7px_22px_rgba(198,103,25,0.35)]"
                : "bg-[#E8E5DF] text-[#918B83] dark:bg-[#35322F] dark:text-[#817B75]"
          }`}
        >
          {completed ? <Check className="h-4 w-4 stroke-[2.7]" /> : current ? <ArrowDown className="h-4 w-4" /> : <LockKeyhole className="h-3.5 w-3.5" />}
        </motion.div>
      </div>

      <motion.article
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={reduceMotion ? undefined : { opacity: node.status === "locked" ? 0.72 : 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.38, delay: Math.min(index * 0.02, 0.3) }}
        className={`rounded-[22px] border p-4 transition-shadow sm:p-5 ${
          current
            ? "border-[#E67E22]/55 bg-[#FFF9F2] shadow-[0_14px_35px_rgba(230,126,34,0.16)] dark:border-[#E67E22]/45 dark:bg-[#332419]"
            : completed
              ? "border-[#B9D1BE] bg-[#F5FAF5] dark:border-[#51735A]/50 dark:bg-[#1E2A21]"
              : "border-[#E8E3DB] bg-[#FAF9F7] dark:border-white/8 dark:bg-white/[0.025]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-[#9A9187] dark:text-[#968E85]">
              <span>Paycheck #{node.number}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDate(node.date, { month: "short", day: "numeric", year: "numeric" })}</span>
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#25221F] dark:text-[#F3EFEA]">
              +{formatCurrency(node.amount)}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#B65F1A] dark:text-[#ED9C56]">{phaseLabel(node.phase)}</p>
          </div>
          <StatusPill status={node.status} />
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <CashFlowRow label="Bills paid" value={formatCurrency(billsPaidTotal)} />
          <CashFlowRow label="Spending recorded" value={formatCurrency(node.spendingRecorded.total)} />
          <CashFlowRow label="Credit-card payment" value={formatCurrency(node.debtPaid)} />
          <CashFlowRow label="House transfer" value={node.houseContribution > 0 ? formatCurrency(node.houseContribution) : node.phase === "debt-attack" ? "Locked" : formatCurrency(0)} />
        </div>

        <div className="mt-4 border-t border-[#E9E2D9] pt-4 dark:border-white/8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9A9187] dark:text-[#968E85]">Projected balances after completion</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Balance label="Debt" value={node.debtAfter} icon={CreditCard} />
            <Balance label="House fund" value={node.houseAfter} icon={Home} />
            <Balance label="Emergency" value={node.emergencyAfter} icon={PiggyBank} />
            <Balance label="Checking" value={node.endingCheckingBalance} icon={WalletCards} />
          </div>
        </div>
        <p className={`mt-4 text-xs font-semibold ${completed ? "text-[#4F8058] dark:text-[#9AC3A0]" : current ? "text-[#B65F1A] dark:text-[#ED9C56]" : "text-[#827A71] dark:text-[#968E85]"}`}>
          {completed ? "Completed — your money moved forward." : current ? `Current lesson · ${node.remainingPaychecksAfter} paychecks remain after this one` : "Locked until the paycheck before it is complete."}
        </p>
      </motion.article>
    </li>
  );
}

function CelebrationTimelineItem({ event, autoCelebrate, reduceMotion }: { event: PaycheckRoadmapEvent; autoCelebrate: boolean; reduceMotion: boolean }) {
  const [blossomCount, setBlossomCount] = useState(0);

  useEffect(() => {
    if (!autoCelebrate || reduceMotion) return;
    // Let the card enter the journey first, then bloom as the user reaches it.
    const timer = window.setTimeout(() => setBlossomCount(1), 420);
    return () => window.clearTimeout(timer);
  }, [autoCelebrate, reduceMotion]);

  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-4">
      <div className="relative z-10 grid h-10 w-10 place-items-center rounded-full border-[4px] border-white bg-[#D6AC55] text-white shadow-[0_6px_18px_rgba(150,105,31,0.2)] dark:border-[#1B1A18]">
        <Sparkles className="h-4 w-4" />
      </div>
      <motion.button
        type="button"
        onClick={() => setBlossomCount((count) => count + 1)}
        aria-label={`Celebrate achievement: ${event.title}`}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
        whileInView={reduceMotion ? undefined : { opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        animate={blossomCount > 0 ? { scale: [1, 1.035, 1], boxShadow: ["0 10px 26px rgba(150,105,31,0.12)", "0 0 0 7px rgba(214,172,85,0.2), 0 18px 38px rgba(150,105,31,0.25)", "0 10px 26px rgba(150,105,31,0.12)"] } : undefined}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative w-full rounded-2xl border border-[#E9D7A7] bg-[#FFF9E9] px-4 py-3 text-left shadow-[0_10px_26px_rgba(150,105,31,0.12)] transition-colors hover:bg-[#FFF5D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6AC55] dark:border-[#80632B]/60 dark:bg-[#332A19] dark:hover:bg-[#3A2F1B]"
      >
        <motion.span
          initial={reduceMotion ? false : { scale: 0, rotate: -18 }}
          whileInView={reduceMotion ? undefined : { scale: 1, rotate: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 330, damping: 18 }}
          className="absolute -left-2.5 -top-2.5 grid size-7 place-items-center rounded-full border-2 border-[#FFF9E9] bg-[#D6AC55] text-white shadow-md dark:border-[#332A19]"
          title="Pinned achievement"
        >
          <Pin className="size-3.5" fill="currentColor" aria-hidden="true" />
        </motion.span>
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9C741F] dark:text-[#E7C36C]">
          <Gift className="h-3.5 w-3.5" /> Pinned achievement · paycheck #{event.afterPaycheck}
        </div>
        <p className="mt-1.5 text-sm font-semibold text-[#5D4718] dark:text-[#F0D58B]">{event.title}</p>
        <p className="mt-1 text-xs leading-5 text-[#80682C] dark:text-[#CBB67B]">{event.description}</p>
        <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A47A25] dark:text-[#E7C36C]">Tap to celebrate <Sparkles className="size-3" /></span>
        <AnimatePresence>
          {blossomCount > 0 ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 5, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -4, height: 0 }}
              className="mt-3 flex items-center gap-2 border-t border-[#E9D7A7] pt-2 text-xs font-semibold text-[#7D5A1C] dark:border-[#80632B]/60 dark:text-[#F0D58B]"
            >
              <Sparkles className="size-3.5" /> Achievement secured — keep the momentum going.
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.button>
    </li>
  );
}

function CashFlowRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white/75 px-3 py-2.5 dark:bg-white/[0.045]">
      <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-[#70685F] dark:text-[#B1AAA1]">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E67E22]" />
        <span className="truncate">{label}</span>
      </span>
      <span className="shrink-0 text-xs font-bold tabular-nums text-[#302B26] dark:text-[#F1ECE6]">{value}</span>
    </div>
  );
}

function phaseLabel(phase: PaycheckRoadmapNode["phase"]) {
  if (phase === "debt-attack") return "Debt Attack";
  if (phase === "house-build") return "House Build";
  return "Ready for Next Step";
}

function Balance({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Home }) {
  return (
    <div className="rounded-xl bg-white/75 px-2.5 py-2.5 dark:bg-white/[0.045]">
      <div className="flex items-center gap-1.5 text-[#938A80] dark:text-[#948C83]"><Icon className="h-3.5 w-3.5" /><span className="truncate text-[10px] font-medium">{label}</span></div>
      <p className="mt-1 text-sm font-semibold tabular-nums text-[#302B26] dark:text-[#F1ECE6]">{formatCurrency(value)}</p>
    </div>
  );
}

function StatusPill({ status }: { status: PaycheckRoadmapNode["status"] }) {
  const config = {
    completed: { label: "Completed", className: "bg-[#EAF4EC] text-[#4F8058] dark:bg-[#294230] dark:text-[#A9D0AE]" },
    current: { label: "On track", className: "bg-[#FDEDDC] text-[#B65F1A] dark:bg-[#4A2E1B] dark:text-[#F0AA68]" },
    locked: { label: "Future lesson", className: "bg-[#EEEAE4] text-[#81786E] dark:bg-white/8 dark:text-[#A39A90]" },
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${config.className}`}>{config.label}</span>;
}
