"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  ClipboardCheck,
  CreditCard,
  Home,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import type { RoadmapMilestoneStatus, RoadmapMilestoneView } from "./types";

type MilestoneCardProps = {
  milestone: RoadmapMilestoneView;
  index: number;
};

const statusLabels: Record<RoadmapMilestoneStatus, string> = {
  completed: "Completed",
  current: "In progress",
  locked: "Coming up",
};

function MilestoneIcon({ title }: { title: string }) {
  const normalized = title.toLowerCase();

  if (normalized.includes("ready to buy")) {
    return <KeyRound aria-hidden="true" className="h-[18px] w-[18px]" />;
  }
  if (normalized.includes("fund completed")) {
    return <BadgeCheck aria-hidden="true" className="h-[18px] w-[18px]" />;
  }
  if (normalized.includes("emergency")) {
    return <ShieldCheck aria-hidden="true" className="h-[18px] w-[18px]" />;
  }
  if (normalized.includes("debt") || normalized.includes("credit-card")) {
    return <CreditCard aria-hidden="true" className="h-[18px] w-[18px]" />;
  }
  if (normalized.includes("house")) {
    return <Home aria-hidden="true" className="h-[18px] w-[18px]" />;
  }
  return <ClipboardCheck aria-hidden="true" className="h-[18px] w-[18px]" />;
}

export function MilestoneCard({ milestone, index }: MilestoneCardProps) {
  const reduceMotion = useReducedMotion();
  const isCompleted = milestone.status === "completed";
  const isCurrent = milestone.status === "current";

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={
        isCompleted && !reduceMotion
          ? { scale: [1, 1.018, 1] }
          : { scale: 1 }
      }
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{
        duration: isCompleted ? 0.55 : 0.42,
        delay: Math.min(index * 0.025, 0.18),
      }}
      whileHover={
        milestone.status === "locked" || reduceMotion
          ? undefined
          : { y: -3, transition: { duration: 0.18 } }
      }
      aria-current={isCurrent ? "step" : undefined}
      className={`group relative w-full overflow-hidden rounded-[20px] border p-4 text-left transition-[border-color,box-shadow,background-color] sm:p-5 ${
        isCompleted
          ? "border-[#8CAF91]/28 bg-[#F4F8F3] shadow-[0_10px_30px_rgba(55,91,61,0.07)] dark:border-[#8CAF91]/20 dark:bg-[#20271f]"
          : isCurrent
            ? "border-[#E67E22]/45 bg-[#FFFAF4] shadow-[0_14px_36px_rgba(189,102,28,0.13)] dark:border-[#E67E22]/38 dark:bg-[#2B241E]"
            : "border-[#E8E4DC] bg-[#FBFAF8] text-[#817B73] shadow-[0_7px_22px_rgba(45,39,33,0.035)] dark:border-white/8 dark:bg-white/[0.025] dark:text-[#8F8A84]"
      }`}
    >
      {isCurrent ? (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-[#E67E22]"
        />
      ) : null}

      <div className="flex items-start gap-3.5">
        <div
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${
            isCompleted
              ? "bg-[#DDEBDD] text-[#4F7856] dark:bg-[#324332] dark:text-[#A7C8AA]"
              : isCurrent
                ? "bg-[#F8E3CC] text-[#C66718] dark:bg-[#51351F] dark:text-[#F0A660]"
                : "bg-[#F0EDE8] text-[#9D978F] dark:bg-white/[0.055] dark:text-[#77716B]"
          }`}
        >
          <MilestoneIcon title={milestone.title} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.15em] ${
                isCompleted
                  ? "text-[#5E8264] dark:text-[#91B596]"
                  : isCurrent
                    ? "text-[#C66718] dark:text-[#ED9C56]"
                    : "text-[#99938B] dark:text-[#77716B]"
              }`}
            >
              Step {String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${
                isCompleted
                  ? "bg-[#DDEBDD] text-[#4F7856] dark:bg-[#324332] dark:text-[#A7C8AA]"
                  : isCurrent
                    ? "bg-[#F8E3CC] text-[#B95C11] dark:bg-[#51351F] dark:text-[#F0A660]"
                    : "bg-[#F0EDE8] text-[#88827A] dark:bg-white/[0.05] dark:text-[#8E8983]"
              }`}
            >
              {isCompleted ? (
                <Check aria-hidden="true" className="h-3 w-3" />
              ) : milestone.status === "locked" ? (
                <LockKeyhole aria-hidden="true" className="h-2.5 w-2.5" />
              ) : null}
              {statusLabels[milestone.status]}
            </span>
          </div>

          <h3
            className={`mt-2 text-[15px] font-semibold leading-5 tracking-[-0.012em] sm:text-base ${
              isCompleted
                ? "text-[#27372A] dark:text-[#E5EEE4]"
                : isCurrent
                  ? "text-[#29241F] dark:text-[#F5EEE7]"
                  : "text-[#777169] dark:text-[#96908A]"
            }`}
          >
            {milestone.title}
          </h3>
          <p className="mt-1.5 text-xs leading-5 text-[#787169] dark:text-[#A19B94] sm:text-[13px]">
            {milestone.description}
          </p>

          {isCurrent && milestone.progress !== undefined ? (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px] font-medium text-[#7B736A] dark:text-[#B3AAA1]">
                <span>{milestone.progressLabel ?? "Milestone progress"}</span>
                <span className="tabular-nums">
                  {Math.round(milestone.progress)}%
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-[#EDE5DB] dark:bg-white/10"
                role="progressbar"
                aria-label={`${milestone.title} progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(milestone.progress)}
              >
                <motion.div
                  className="h-full rounded-full bg-[#E67E22]"
                  initial={{ width: reduceMotion ? `${milestone.progress}%` : 0 }}
                  whileInView={{ width: `${milestone.progress}%` }}
                  viewport={{ once: true }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
                  }
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {isCompleted ? (
        <motion.div
          aria-hidden="true"
          className="absolute right-3 top-3 text-[#6F9876]/60"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.6, rotate: -12 }}
          whileInView={
            reduceMotion
              ? undefined
              : { opacity: [0, 1, 0.65], scale: [0.6, 1.15, 1], rotate: 0 }
          }
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.14 }}
        >
          <Sparkles className="h-4 w-4" />
        </motion.div>
      ) : null}
    </motion.article>
  );
}
