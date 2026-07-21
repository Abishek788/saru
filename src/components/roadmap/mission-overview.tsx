"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarClock,
  CalendarDays,
  CreditCard,
  Flag,
  Home,
  TrendingUp,
} from "lucide-react";

import { formatCurrency, formatDate } from "@/lib/format";

import type { MissionSnapshot } from "./types";

type MissionOverviewProps = {
  snapshot: MissionSnapshot;
};

function clampPercent(value: number) {
  return Math.min(100, Math.max(0, value));
}

export function MissionOverview({ snapshot }: MissionOverviewProps) {
  const reduceMotion = useReducedMotion();
  const progress =
    snapshot.houseTarget > 0
      ? clampPercent((snapshot.houseBalance / snapshot.houseTarget) * 100)
      : 0;
  const onSchedule =
    snapshot.scheduleStatus === "ahead" ||
    snapshot.scheduleStatus === "on-track" ||
    snapshot.scheduleStatus === "complete";
  const scheduleLabel = snapshot.scheduleMessage;

  return (
    <section
      aria-labelledby="mission-title"
      className="relative overflow-hidden rounded-[28px] border border-[#302d28] bg-[#25231f] px-5 py-6 text-white shadow-[0_18px_50px_rgba(35,31,27,0.16)] sm:px-7 sm:py-8 lg:px-9"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#E67E22]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-[#D6AC55]/8 blur-3xl"
      />

      <div className="relative">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#DDB16A]">
              <Flag aria-hidden="true" className="h-3.5 w-3.5" />
              Current mission
            </div>
            <h1
              id="mission-title"
              className="text-balance text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]"
            >
              {snapshot.mission}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#C9C4BC] sm:text-base">
              Every paycheck is one lesson on the way to your first home. Your
              next allocation is ready, and the full journey is already mapped.
            </p>
          </div>

          <div
            className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold ${
              onSchedule
                ? "border-[#719678]/35 bg-[#719678]/12 text-[#B7D4BB]"
                : "border-[#D69A4C]/35 bg-[#D69A4C]/12 text-[#F1C98D]"
            }`}
          >
            <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
            {scheduleLabel}
          </div>
        </div>

        <div className="mt-8 rounded-[20px] border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#AAA49C]">
                House-fund progress
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
                  {formatCurrency(snapshot.houseBalance)}
                </span>
                <span className="text-sm text-[#AAA49C]">
                  of {formatCurrency(snapshot.houseTarget)}
                </span>
              </div>
            </div>
            <p className="text-sm font-semibold tabular-nums text-[#E9B66A]">
              {progress.toFixed(progress < 10 ? 1 : 0)}% funded
            </p>
          </div>

          <div
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="House fund progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <motion.div
              className="h-full rounded-full bg-[#E67E22] shadow-[0_0_18px_rgba(230,126,34,0.36)]"
              initial={{ width: reduceMotion ? `${progress}%` : 0 }}
              animate={{ width: `${progress}%` }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }
              }
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MissionMetric
            icon={CreditCard}
            label="Debt remaining"
            value={formatCurrency(snapshot.debtRemaining)}
          />
          <MissionMetric
            icon={TrendingUp}
            label="Current paycheck"
            value={`#${snapshot.currentPaycheck}`}
          />
          <MissionMetric
            icon={CalendarDays}
            label="Target date"
            value={formatDate(snapshot.targetDate)}
          />
          <MissionMetric
            icon={CalendarClock}
            label="Projected purchase"
            value={snapshot.estimatedDate ? formatDate(snapshot.estimatedDate) : "Set your pace"}
          />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-[18px] border border-white/10 bg-white/[0.045] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#AAA49C]">{phaseLabel(snapshot.phase)}</p>
            <p className="mt-1 text-sm font-medium text-[#F7F4EF]">
              {snapshot.phase === "debt-attack"
                ? `${snapshot.debtPaychecksRemaining} paychecks until debt-free${snapshot.debtFreeDate ? ` · ${formatDate(snapshot.debtFreeDate)}` : ""}`
                : snapshot.phase === "house-build"
                  ? `${formatCurrency(snapshot.houseRequiredPerPaycheck)} needed per paycheck for the house fund`
                  : "Your configured house fund is complete."}
            </p>
          </div>
          <div className="rounded-[18px] border border-white/10 bg-white/[0.045] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#AAA49C]">Target-date check</p>
            <p className="mt-1 text-sm font-medium text-[#DDB16A]">{snapshot.scheduleMessage}</p>
            {snapshot.shortfallByTarget > 0 ? (
              <>
                <p className="mt-1 text-xs text-[#F1C98D]">Need an additional {formatCurrency(snapshot.additionalPerPaycheck)} per paycheck to recover the target.</p>
                <p className="mt-1 text-xs text-[#DDB16A]">Adjustable levers: {snapshot.adjustableCategories.join(", ") || "income or target date"}.</p>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function phaseLabel(phase: MissionSnapshot["phase"]) {
  if (phase === "debt-attack") return "Debt Attack · Current mission";
  if (phase === "house-build") return "House Build · Current mission";
  return "Ready for next step";
}

type MissionMetricProps = {
  icon: typeof Home;
  label: string;
  value: string;
};

function MissionMetric({ icon: Icon, label, value }: MissionMetricProps) {
  return (
    <div className="rounded-[18px] border border-white/10 bg-white/[0.045] p-4 transition-colors hover:bg-white/[0.07]">
      <div className="flex items-center gap-2 text-[#AAA49C]">
        <Icon aria-hidden="true" className="h-4 w-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-2 text-[15px] font-semibold tracking-[-0.01em] text-[#F7F4EF]">
        {value}
      </p>
    </div>
  );
}
