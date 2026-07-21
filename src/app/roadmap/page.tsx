"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { MissionOverview } from "@/components/roadmap/mission-overview";
import { PaycheckRoadmap } from "@/components/roadmap/paycheck-roadmap";
import { RoadmapEmpty, RoadmapLoading } from "@/components/roadmap/roadmap-states";
import { useFinance } from "@/context/finance-context";
import {
  estimateCompletionDate,
  getAccount,
  getDebt,
  getFinancialSummary,
  getPaycheckRoadmapProjection,
} from "@/lib/finance";

export default function RoadmapPage() {
  const { data, hydrated } = useFinance();
  const reduceMotion = useReducedMotion();

  const view = useMemo(() => {
    const houseGoal = data.goals.find((goal) => goal.type === "house");
    const houseBalance = getAccount(data, houseGoal?.linkedAccountId ?? "house")?.balance ?? 0;
    const creditCard = getDebt(data, "creditCard");
    const summary = getFinancialSummary(data);
    const estimate = estimateCompletionDate(data);
    const projection = getPaycheckRoadmapProjection(data);

    return {
      houseGoal,
      projection,
      snapshot: houseGoal?.targetDate
        ? {
            mission: projection.planning.mission,
            houseBalance,
            houseTarget: houseGoal.targetAmount,
            debtRemaining: summary.creditCardDebt,
            targetDate: houseGoal.targetDate,
            estimatedDate: projection.projectedPurchaseDate ?? estimate.estimatedDate,
            scheduleDays: estimate.daysDifference,
            scheduleStatus: estimate.status,
            currentPaycheck: data.paychecks.length + 1,
            remainingPaychecks: projection.remainingPaychecks,
            scheduleMessage: projection.scheduleMessage,
            phase: projection.planning.phase,
            debtPaychecksRemaining: projection.planning.debtPaychecksRemaining,
            debtFreeDate: projection.planning.debtFreeDate,
            houseRequiredPerPaycheck: projection.planning.houseRequiredPerPaycheck,
            shortfallByTarget: projection.planning.shortfallByTarget,
            additionalPerPaycheck: projection.planning.additionalPerPaycheck,
            adjustableCategories: projection.planning.adjustableCategories,
          }
        : null,
      creditCard,
    };
  }, [data]);

  if (!hydrated) return <RoadmapLoading />;

  if (!view.houseGoal || view.houseGoal.targetAmount <= 0 || !view.snapshot) {
    return <RoadmapEmpty />;
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-6xl space-y-6 pb-8 sm:space-y-7"
    >
      <MissionOverview snapshot={view.snapshot} />
      <PaycheckRoadmap projection={view.projection} />
    </motion.div>
  );
}
