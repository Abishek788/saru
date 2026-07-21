import { describe, expect, it } from "vitest";

import { createDemoData } from "@/lib/demo-data";
import {
  completePaycheck,
  completePaycheckReview,
  estimateCompletionDate,
  getAllocationTotal,
  getFinancialSummary,
  getFinancialPhase,
  getFixedObligationPerPaycheck,
  getPaycheckRoadmapProjection,
  getPaycheckReviewPlan,
  getPaycheckSequence,
  getReferencePaycheckSpending,
  getRoadmapMilestones,
  getScheduledBillsInPayPeriod,
  parseFinanceData,
  recommendPaycheckAllocation,
  toPerPaycheckAmount,
} from "@/lib/finance";

function allocationFor(data: ReturnType<typeof createDemoData>, category: string) {
  return recommendPaycheckAllocation(data).find((allocation) => allocation.category === category);
}

describe("PayPath financial calculations", () => {
  it("keeps recommended allocations within the paycheck and calculates the buffer", () => {
    const data = createDemoData();
    const allocations = recommendPaycheckAllocation(data);
    const total = getAllocationTotal(allocations);

    expect(total).toBeLessThanOrEqual(data.settings.paycheckAmount);
    expect(allocations.find((item) => item.category === "buffer")?.amount).toBeGreaterThan(0);

    const result = completePaycheck(data, allocations, {
      date: "2026-07-17",
      completedAt: "2026-07-17T12:00:00.000Z",
    });
    expect(result.record.remainingBuffer).toBeCloseTo(
      (allocationFor(data, "buffer")?.amount ?? 0) + data.settings.paycheckAmount - total,
      2,
    );
  });

  it("converts monthly expenses to a biweekly paycheck correctly", () => {
    expect(toPerPaycheckAmount(400, "monthly", "biweekly")).toBeCloseTo(184.62, 2);
    expect(toPerPaycheckAmount(1_100, "monthly", "biweekly")).toBeCloseTo(507.69, 2);

    const allocations = recommendPaycheckAllocation(createDemoData());
    expect(allocations.find((item) => item.category === "billsReserve")?.amount).toBeCloseTo(
      ((400 + 476 + 200) * 12) / 26,
      2,
    );
    expect(allocations.find((item) => item.category === "nepalTransfer")?.amount).toBeCloseTo(
      (1_100 * 12) / 26,
      2,
    );
  });

  it("calculates cash flow from due bills and actual spending instead of fake bucket transfers", () => {
    const data = createDemoData();
    const plan = getPaycheckReviewPlan(data, {
      date: "2026-07-17",
      checkingBalance: 3_200,
      spending: { groceries: 120, eatingOut: 80, miscellaneous: 50, total: 250 },
    });

    expect(plan.billsDue.map((bill) => bill.name)).toEqual(["Car insurance"]);
    expect(plan.billsDueTotal).toBe(200);
    expect(plan.spendingTotal).toBe(250);
    expect(plan.safeAmountAvailable).toBe(2_150);
    expect(plan.recommendedDebtPayment).toBe(2_150);
    expect(plan.recommendedHouseTransfer).toBe(0);
  });

  it("reduces the safe recommendation when actual spending is higher", () => {
    const data = createDemoData();
    data.settings.minimumCheckingBuffer = 1_000;
    const normal = getPaycheckReviewPlan(data, {
      date: "2026-07-24",
      checkingBalance: 2_000,
      spending: { groceries: 175, eatingOut: 0, miscellaneous: 100, nepalTransfer: 550, total: 825 },
    });
    const high = getPaycheckReviewPlan(data, {
      date: "2026-07-24",
      checkingBalance: 2_000,
      spending: { groceries: 175, eatingOut: 0, miscellaneous: 600, nepalTransfer: 550, total: 1_325 },
    });
    expect(high.recommendedDebtPayment).toBe(normal.recommendedDebtPayment - 500);
  });

  it("treats Nepal as per-paycheck spending and keeps it out of automatic bills", () => {
    const data = createDemoData();
    const reference = getReferencePaycheckSpending(data);
    expect(reference.nepalTransfer).toBeCloseTo((1_100 * 12) / 26, 2);
    expect(getScheduledBillsInPayPeriod(data, "2026-07-24").some((bill) => bill.name.includes("Nepal"))).toBe(false);
  });

  it("uses reference spending in future roadmap projections", () => {
    const data = createDemoData();
    const projection = getPaycheckRoadmapProjection(data, { maxPaychecks: 2 });
    expect(projection.paychecks[0]?.spendingRecorded.total).toBeGreaterThan(0);
    expect(projection.paychecks[0]?.spendingRecorded.nepalTransfer).toBeGreaterThan(0);
  });

  it("rejects a review that transfers more than safe cash", () => {
    const data = createDemoData();
    const plan = getPaycheckReviewPlan(data, { date: "2026-07-24", checkingBalance: 2_000, spending: { groceries: 175, eatingOut: 0, miscellaneous: 100, nepalTransfer: 550, total: 825 } });
    expect(() => completePaycheckReview(data, {
      date: "2026-07-24",
      checkingBalance: 2_000,
      billsPaid: getScheduledBillsInPayPeriod(data, "2026-07-24"),
      spending: { groceries: 175, eatingOut: 0, miscellaneous: 100, nepalTransfer: 550, total: 825 },
      debtPayment: plan.safeAmountAvailable + 2_000,
      houseTransfer: 0,
    })).toThrow(RangeError);
  });

  it("classifies biweekly paychecks by their actual calendar-month sequence", () => {
    const data = createDemoData();
    data.settings.nextPaydayDate = "2026-07-24";
    expect(getPaycheckSequence(data, "2026-07-24")).toMatchObject({ numberInMonth: 2, totalInMonth: 2, label: "Second paycheck" });
    expect(getPaycheckSequence(data, "2026-08-07")).toMatchObject({ numberInMonth: 1, totalInMonth: 2, label: "First paycheck" });
    expect(getPaycheckSequence(data, "2026-09-04")).toMatchObject({ numberInMonth: 1, totalInMonth: 2, label: "First paycheck" });
    expect(getPaycheckSequence(data, "2026-10-02")).toMatchObject({ numberInMonth: 1, totalInMonth: 3, label: "First paycheck" });
    expect(getPaycheckSequence(data, "2026-10-16")).toMatchObject({ numberInMonth: 2, totalInMonth: 3, label: "Second paycheck" });
    expect(getPaycheckSequence(data, "2026-10-30")).toMatchObject({ numberInMonth: 3, totalInMonth: 3, label: "Extra paycheck" });
  });

  it("records bills paid, actual spending, transfers, and ending checking", () => {
    const data = createDemoData();
    const plan = getPaycheckReviewPlan(data, {
      date: "2026-07-17",
      checkingBalance: 3_200,
      spending: { groceries: 120, eatingOut: 80, miscellaneous: 50, total: 250 },
    });
    const result = completePaycheckReview(data, {
      date: "2026-07-17",
      completedAt: "2026-07-17T12:00:00.000Z",
      checkingBalance: 3_200,
      billsPaid: plan.billsDue,
      spending: plan.spending,
      debtPayment: plan.recommendedDebtPayment,
      houseTransfer: plan.recommendedHouseTransfer,
    });

    expect(result.record.billsPaid).toHaveLength(1);
    expect(result.record.spendingRecorded.total).toBe(250);
    expect(result.record.debtPayment).toBe(2_150);
    expect(result.record.houseTransfer).toBe(0);
    expect(result.record.endingCheckingBalance).toBe(3_200);
    expect(result.data.debts.find((debt) => debt.type === "creditCard")?.balance).toBe(8_850);
  });

  it("keeps fixed obligations stable and locks house savings during Debt Attack", () => {
    const data = createDemoData();
    const allocations = recommendPaycheckAllocation(data);
    const fixed = allocations.find((item) => item.category === "billsReserve")?.amount ?? 0;
    const family = allocations.find((item) => item.category === "nepalTransfer")?.amount ?? 0;
    const spending = allocations.find((item) => item.category === "spending")?.amount ?? 0;
    const emergency = allocations.find((item) => item.category === "emergencySavings")?.amount ?? 0;
    const debt = allocations.find((item) => item.category === "creditCardDebt")?.amount ?? 0;
    const house = allocations.find((item) => item.category === "houseSavings")?.amount ?? 0;
    const buffer = allocations.find((item) => item.category === "buffer")?.amount ?? 0;

    expect(getFinancialPhase(data)).toBe("debt-attack");
    expect(fixed).toBe(getFixedObligationPerPaycheck(data));
    expect(house).toBe(0);
    expect(debt).toBeCloseTo(data.settings.paycheckAmount - fixed - family - spending - emergency - buffer, 2);
    expect(buffer).toBeGreaterThanOrEqual(data.settings.minimumCheckingBuffer);
  });

  it("redirects the former debt capacity into the house fund after payoff", () => {
    const data = createDemoData();
    data.debts.find((debt) => debt.type === "creditCard")!.balance = 0;
    data.savings.find((account) => account.type === "emergency")!.balance = 1_000;
    const allocations = recommendPaycheckAllocation(data);
    const house = allocations.find((item) => item.category === "houseSavings")?.amount ?? 0;
    const buffer = allocations.find((item) => item.category === "buffer")?.amount ?? 0;
    expect(getFinancialPhase(data)).toBe("house-build");
    expect(house).toBeGreaterThan(0);
    expect(house + buffer).toBeCloseTo(
      data.settings.paycheckAmount -
        (allocations.find((item) => item.category === "billsReserve")?.amount ?? 0) -
        (allocations.find((item) => item.category === "nepalTransfer")?.amount ?? 0) -
        (allocations.find((item) => item.category === "spending")?.amount ?? 0),
      2,
    );
  });

  it("applies debt, house, and emergency contributions and records history", () => {
    const data = createDemoData();
    const allocations = recommendPaycheckAllocation(data).map((allocation) => ({
      ...allocation,
      amount:
        allocation.category === "creditCardDebt"
          ? 200
          : allocation.category === "houseSavings"
            ? 300
            : allocation.category === "emergencySavings"
              ? 100
              : 0,
    }));
    const result = completePaycheck(data, allocations, {
      date: "2026-07-17",
      completedAt: "2026-07-17T12:00:00.000Z",
    });

    expect(result.data.debts.find((debt) => debt.type === "creditCard")?.balance).toBe(10_800);
    expect(result.data.savings.find((account) => account.type === "house")?.balance).toBe(300);
    expect(result.data.savings.find((account) => account.type === "emergency")?.balance).toBe(750);
    expect(result.data.paychecks).toHaveLength(1);
    expect(result.data.paychecks[0]).toMatchObject({ date: "2026-07-17", amount: 2_600 });
  });

  it("unlocks roadmap milestones at debt and savings thresholds", () => {
    const data = createDemoData();
    data.savings.find((account) => account.type === "emergency")!.balance = 1_000;
    data.debts.find((debt) => debt.type === "creditCard")!.balance = 9_999;
    data.savings.find((account) => account.type === "house")!.balance = 1_000;

    const milestones = getRoadmapMilestones(data);
    expect(milestones.find((item) => item.id === "emergency-starter")?.state).toBe("locked");
    expect(milestones.find((item) => item.id === "debt-below-10000")?.state).toBe("completed");
    expect(milestones.find((item) => item.id === "house-1000")?.state).toBe("locked");
    expect(milestones.find((item) => item.id === "debt-below-7500")?.state).toBe("current");

    data.debts.find((debt) => debt.type === "creditCard")!.balance = 0;
    data.savings.find((account) => account.type === "house")!.balance = 35_000;
    const completed = getRoadmapMilestones(data);
    expect(completed.every((item) => item.state === "completed")).toBe(true);

    data.savings.find((account) => account.type === "house")!.balance = 1_000;
    const debtFree = getRoadmapMilestones(data);
    expect(debtFree.find((item) => item.id === "house-1000")?.state).toBe("completed");
  });

  it("calculates net worth from savings, assets, and debt", () => {
    const summary = getFinancialSummary(createDemoData());
    expect(summary.totalSavings).toBe(3_850);
    expect(summary.totalDebt).toBe(29_400);
    expect(summary.netWorth).toBe(5_450);
  });

  it("updates the estimated completion date deterministically", () => {
    const data = createDemoData();
    data.debts.find((debt) => debt.type === "creditCard")!.balance = 0;
    data.savings.find((account) => account.type === "emergency")!.balance = 1_000;
    data.savings.find((account) => account.type === "house")!.balance = 0;
    data.goals.find((goal) => goal.type === "house")!.targetAmount = 1_000;

    const estimate = estimateCompletionDate(data, new Date("2026-07-11T12:00:00.000Z"));
    expect(estimate.estimatedDate).toBe("2026-09-05");
    expect(estimate.monthsRemaining).toBe(2);
  });

  it("projects a paycheck-by-paycheck journey and recalculates when inputs change", () => {
    const data = createDemoData();
    const base = getPaycheckRoadmapProjection(data, { maxPaychecks: 80 });
    expect(base.paychecks[0]?.status).toBe("current");
    expect(base.paychecks[1]?.status).toBe("locked");
    expect(base.paychecks[0]?.number).toBe(1);
    expect(base.entries.some((entry) => entry.kind === "event")).toBe(true);

    data.settings.paycheckAmount = 3_200;
    const boosted = getPaycheckRoadmapProjection(data, { maxPaychecks: 80 });
    expect(boosted.paychecks[0]?.allocations).not.toEqual(base.paychecks[0]?.allocations);
    expect(boosted.remainingPaychecks).toBeLessThanOrEqual(base.remainingPaychecks);
  });

  it("reports a target-date shortfall when fixed obligations make the goal impossible", () => {
    const data = createDemoData();
    data.settings.paycheckAmount = 1_000;
    const projection = getPaycheckRoadmapProjection(data, { maxPaychecks: 100 });

    expect(projection.planning.shortfallByTarget).toBeGreaterThan(0);
    expect(projection.planning.additionalPerPaycheck).toBeGreaterThan(0);
    expect(projection.planning.scheduleMessage).not.toContain("right on track");
  });
});

describe("PayPath validation and data portability", () => {
  it("rejects negative, empty, non-numeric, and over-allocated values safely", () => {
    const data = createDemoData();
    expect(() => completePaycheck(data, [], { paycheckAmount: -1 })).toThrow(RangeError);
    expect(() => completePaycheck(data, [{
      category: "buffer",
      label: "Remaining buffer",
      amount: Number.NaN,
      recommendedAmount: 0,
      explanation: "",
    }])).toThrow(RangeError);
    expect(() => completePaycheck(data, [{
      category: "buffer",
      label: "Remaining buffer",
      amount: 2_601,
      recommendedAmount: 2_601,
      explanation: "",
    }])).toThrow(RangeError);
    expect(parseFinanceData("").success).toBe(false);
    expect(parseFinanceData("not json").success).toBe(false);
    expect(parseFinanceData(JSON.stringify({ ...data, settings: { ...data.settings, paycheckAmount: -5 } })).success).toBe(false);
  });

  it("round-trips exported JSON and rejects corrupted imports", () => {
    const data = createDemoData();
    const imported = parseFinanceData(JSON.stringify(data));
    expect(imported.success).toBe(true);
    if (imported.success) {
      expect(imported.data.settings.paycheckAmount).toBe(data.settings.paycheckAmount);
      expect(imported.data.goals).toEqual(data.goals);
    }

    const corrupted = JSON.stringify({ ...data, savings: [{ ...data.savings[0], balance: "broken" }] });
    expect(parseFinanceData(corrupted).success).toBe(false);
    expect(() => parseFinanceData("{\"schemaVersion\":")).not.toThrow();
  });
});
