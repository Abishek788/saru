"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, Compass, LockKeyhole, Target } from "lucide-react";

import { MilestoneCard } from "./milestone-card";
import type { RoadmapMilestoneView } from "./types";

type RoadmapJourneyProps = {
  milestones: RoadmapMilestoneView[];
};

export function RoadmapJourney({ milestones }: RoadmapJourneyProps) {
  const reduceMotion = useReducedMotion();
  const currentIndex = milestones.findIndex(
    (milestone) => milestone.status === "current",
  );
  const completedCount = milestones.filter(
    (milestone) => milestone.status === "completed",
  ).length;
  const activeIndex = currentIndex >= 0 ? currentIndex : completedCount - 1;
  const pathProgress =
    milestones.length > 1
      ? Math.max(0, (activeIndex / (milestones.length - 1)) * 100)
      : 0;

  return (
    <section
      aria-labelledby="roadmap-heading"
      className="rounded-[28px] border border-[#E8E3DB] bg-white px-4 py-6 shadow-[0_14px_45px_rgba(55,47,39,0.06)] dark:border-white/8 dark:bg-[#1B1A18] sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="flex flex-col gap-4 border-b border-[#ECE8E1] pb-6 dark:border-white/8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B65F1A] dark:text-[#E99550]">
            <Compass aria-hidden="true" className="h-3.5 w-3.5" />
            Your financial path
          </div>
          <h2
            id="roadmap-heading"
            className="text-2xl font-semibold tracking-[-0.025em] text-[#25221F] dark:text-[#F3EFEA]"
          >
            One meaningful step at a time
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#716B64] dark:text-[#AAA39B]">
            The path adapts as your balances change. Complete each checkpoint
            to unlock what comes next.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-full border border-[#E7D8C7] bg-[#FFF8F0] px-3 py-2 text-xs font-medium text-[#A65313] dark:border-[#6B4729] dark:bg-[#31251B] dark:text-[#ED9C56]">
          <Target aria-hidden="true" className="h-3.5 w-3.5" />
          {completedCount} of {milestones.length} complete
        </div>
      </div>

      <div className="relative mt-8 pb-2">
        <div
          aria-hidden="true"
          className="absolute bottom-10 left-[27px] top-7 w-[2px] -translate-x-1/2 overflow-hidden rounded-full bg-[#EAE6DF] dark:bg-white/8 md:left-1/2"
        >
          <motion.div
            className="w-full rounded-full bg-gradient-to-b from-[#719678] via-[#D39A51] to-[#E67E22]"
            initial={{ height: reduceMotion ? `${pathProgress}%` : 0 }}
            animate={{ height: `${pathProgress}%` }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 1.1, ease: [0.22, 1, 0.36, 1] }
            }
          />
        </div>

        <ol className="relative space-y-5 sm:space-y-7">
          {milestones.map((milestone, index) => {
            const placeOnLeft = index % 2 === 0;

            return (
              <li
                key={milestone.id}
                className="grid min-h-[132px] grid-cols-[56px_minmax(0,1fr)] items-start md:grid-cols-[minmax(0,1fr)_76px_minmax(0,1fr)]"
              >
                <div
                  className={`hidden md:block ${placeOnLeft ? "md:col-start-1" : "md:col-start-3"}`}
                >
                  <MilestoneCard milestone={milestone} index={index} />
                </div>

                <div className="col-start-1 row-start-1 flex justify-center pt-1 md:col-start-2">
                  <MilestoneNode
                    status={milestone.status}
                    label={`${milestone.title}: ${milestone.status}`}
                  />
                </div>

                <div className="col-start-2 row-start-1 md:hidden">
                  <MilestoneCard milestone={milestone} index={index} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

type MilestoneNodeProps = {
  status: RoadmapMilestoneView["status"];
  label: string;
};

function MilestoneNode({ status, label }: MilestoneNodeProps) {
  const reduceMotion = useReducedMotion();
  const isCompleted = status === "completed";
  const isCurrent = status === "current";

  return (
    <div className="relative z-10" role="img" aria-label={label}>
      {isCurrent ? (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#E67E22]"
          animate={
            reduceMotion
              ? undefined
              : { scale: [1, 1.38, 1], opacity: [0.2, 0, 0.2] }
          }
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      ) : null}

      <motion.div
        initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }}
        whileInView={reduceMotion ? undefined : { scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full border-[5px] border-white shadow-[0_6px_18px_rgba(51,43,35,0.12)] dark:border-[#1B1A18] ${
          isCompleted
            ? "bg-[#6F9375] text-white"
            : isCurrent
              ? "bg-[#E67E22] text-white shadow-[0_7px_22px_rgba(198,103,25,0.3)]"
              : "bg-[#E8E5DF] text-[#918B83] dark:bg-[#35322F] dark:text-[#817B75]"
        }`}
      >
        {isCompleted ? (
          <Check aria-hidden="true" className="h-4 w-4 stroke-[2.6]" />
        ) : isCurrent ? (
          <Target aria-hidden="true" className="h-4 w-4" />
        ) : (
          <LockKeyhole aria-hidden="true" className="h-3.5 w-3.5" />
        )}
      </motion.div>
    </div>
  );
}
