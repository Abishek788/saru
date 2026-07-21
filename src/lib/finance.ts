import {
  ALLOCATION_CATEGORIES,
  FINANCE_DATA_VERSION,
  type AllocationCategory,
  type CompletePaycheckOptions,
  type CompletionEstimate,
  type Debt,
  type DebtType,
  type Expense,
  type ExpenseCategory,
  type FinanceData,
  type FinancialSummary,
  type Goal,
  type GoalType,
  type ImportResult,
  type PaycheckAllocation,
  type PaycheckCompletionResult,
  type PaycheckRoadmapEvent,
  type PaycheckRoadmapNode,
  type PaycheckRoadmapProjection,
  type PaycheckReviewInputs,
  type PaycheckReviewPlan,
  type PaycheckSpending,
  type ScheduledBill,
  type PaycheckBillPayment,
  type PayFrequency,
  type FinancialPhase,
  type PlanningSummary,
  type RoadmapMilestone,
  type SavingsAccount,
  type SavingsAccountType,
} from "@/types/finance";

const PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
};

const PERIOD_DAYS: Record<PayFrequency, number> = {
  weekly: 7,
  biweekly: 14,
  semimonthly: 15,
  monthly: 30,
};

const ALLOCATION_LABELS: Record<AllocationCategory, string> = {
  billsReserve: "Fixed obligations",
  nepalTransfer: "Nepal transfer",
  spending: "Groceries & spending",
  emergencySavings: "Emergency savings",
  creditCardDebt: "Credit-card debt",
  houseSavings: "House savings",
  buffer: "Remaining buffer",
};

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getPaychecksPerYear(frequency: PayFrequency): number {
  return PERIODS_PER_YEAR[frequency];
}

export function toMonthlyAmount(amount: number, frequency: PayFrequency): number {
  return roundMoney((amount * PERIODS_PER_YEAR[frequency]) / 12);
}

export function toPerPaycheckAmount(
  amount: number,
  sourceFrequency: PayFrequency,
  payFrequency: PayFrequency,
): number {
  const annualAmount = amount * PERIODS_PER_YEAR[sourceFrequency];
  return roundMoney(annualAmount / PERIODS_PER_YEAR[payFrequency]);
}

export function getAccount(
  data: FinanceData,
  typeOrId: SavingsAccountType | string,
): SavingsAccount | undefined {
  return data.savings.find(
    (account) => account.type === typeOrId || account.id === typeOrId,
  );
}

export function getDebt(
  data: FinanceData,
  typeOrId: DebtType | string,
): Debt | undefined {
  return data.debts.find((debt) => debt.type === typeOrId || debt.id === typeOrId);
}

export function getGoal(
  data: FinanceData,
  typeOrId: GoalType | string,
): Goal | undefined {
  return data.goals.find((goal) => goal.type === typeOrId || goal.id === typeOrId);
}

export function getMonthlyExpenseTotal(data: FinanceData): number {
  return roundMoney(
    data.expenses.reduce(
      (total, expense) => total + toMonthlyAmount(expense.amount, expense.frequency),
      0,
    ),
  );
}

export function getTotalDebt(data: FinanceData): number {
  return roundMoney(data.debts.reduce((total, debt) => total + debt.balance, 0));
}

export function getTotalSavings(data: FinanceData): number {
  return roundMoney(
    data.savings.reduce((total, account) => total + account.balance, 0),
  );
}

export function getFinancialSummary(data: FinanceData): FinancialSummary {
  const accountTotal = (type: SavingsAccountType) =>
    data.savings
      .filter((account) => account.type === type)
      .reduce((total, account) => total + account.balance, 0);
  const debtTotal = (type: DebtType) =>
    data.debts
      .filter((debt) => debt.type === type)
      .reduce((total, debt) => total + debt.balance, 0);
  const cash = accountTotal("checking");
  const emergencyFund = accountTotal("emergency");
  const houseFund = accountTotal("house");
  const investments = accountTotal("investment");
  const liquidCash = data.savings
    .filter((account) => account.type !== "investment")
    .reduce((total, account) => total + account.balance, 0);
  const totalSavings = getTotalSavings(data);
  const totalAssets = roundMoney((data.assets ?? []).reduce((total, asset) => total + asset.value, 0));
  const totalDebt = getTotalDebt(data);

  return {
    netWorth: roundMoney(totalSavings + totalAssets - totalDebt),
    cash: roundMoney(cash),
    liquidCash: roundMoney(liquidCash),
    emergencyFund: roundMoney(emergencyFund),
    houseFund: roundMoney(houseFund),
    investments: roundMoney(investments),
    totalSavings,
    totalDebt,
    carLoan: roundMoney(debtTotal("carLoan")),
    creditCardDebt: roundMoney(debtTotal("creditCard")),
  };
}

export function getAllocationTotal(allocations: PaycheckAllocation[]): number {
  return roundMoney(
    allocations.reduce((total, allocation) => total + allocation.amount, 0),
  );
}

export function getFinancialPhase(data: FinanceData): FinancialPhase {
  const cardBalance = getDebt(data, "creditCard")?.balance ?? 0;
  const houseBalance = getAccount(data, "house")?.balance ?? 0;
  const houseTarget = getGoal(data, "house")?.targetAmount ?? 0;
  if (cardBalance > 0) return "debt-attack";
  if (houseTarget <= 0 || houseBalance < houseTarget) return "house-build";
  return "ready-to-buy";
}

function sumExpensesForPaycheck(
  expenses: Expense[],
  payFrequency: PayFrequency,
  categories: ExpenseCategory[],
): number {
  return roundMoney(
    expenses
      .filter((expense) => categories.includes(expense.category))
      .reduce(
        (total, expense) =>
          total + toPerPaycheckAmount(expense.amount, expense.frequency, payFrequency),
        0,
      ),
  );
}

/** Fixed costs are intentionally stable. They only change when Settings changes. */
export function getFixedObligationPerPaycheck(data: FinanceData): number {
  const frequency = data.settings.payFrequency;
  const expenseObligations = sumExpensesForPaycheck(
    data.expenses,
    frequency,
    ["housing", "transportation", "insurance"],
  );
  const otherDebtMinimums = data.debts
    .filter((debt) => debt.type === "other")
    .reduce(
      (total, debt) => total + toPerPaycheckAmount(debt.minimumPayment, "monthly", frequency),
      0,
    );
  return roundMoney(expenseObligations + otherDebtMinimums);
}

export function recommendPaycheckAllocation(
  data: FinanceData,
  paycheckAmount = data.settings.paycheckAmount,
): PaycheckAllocation[] {
  const paycheck = Math.max(0, roundMoney(paycheckAmount));
  const frequency = data.settings.payFrequency;
  const emergency = getAccount(data, "emergency");
  const emergencyGoal =
    data.settings.emergencyFundTarget ||
    getGoal(data, "emergency")?.targetAmount ||
    emergency?.targetAmount ||
    1_000;
  const emergencyGap = Math.max(0, emergencyGoal - (emergency?.balance ?? 0));
  const creditCard = getDebt(data, "creditCard");
  const house = getAccount(data, "house");
  const houseGoal = getGoal(data, "house");
  const houseGap = Math.max(
    0,
    (houseGoal?.targetAmount ?? house?.targetAmount ?? 0) - (house?.balance ?? 0),
  );
  const fixedObligations = getFixedObligationPerPaycheck(data);
  const familyRequired = sumExpensesForPaycheck(data.expenses, frequency, ["family"]);
  const spendingRequired = sumExpensesForPaycheck(data.expenses, frequency, ["food", "personal", "other"]);
  const checkingBuffer = Math.max(0, roundMoney(data.settings.minimumCheckingBuffer));
  let remaining = paycheck;
  const fixedAmount = roundMoney(Math.min(fixedObligations, remaining));
  remaining = roundMoney(remaining - fixedAmount);
  const familyTransfer = roundMoney(Math.min(familyRequired, remaining));
  remaining = roundMoney(remaining - familyTransfer);
  const normalSpending = roundMoney(Math.min(spendingRequired, remaining));
  remaining = roundMoney(remaining - normalSpending);
  const emergencyContribution = Math.min(emergencyGap, Math.max(0, remaining - checkingBuffer));
  remaining = roundMoney(remaining - emergencyContribution);
  const debtAttack = Boolean(creditCard && creditCard.balance > 0);
  const debtPayment = debtAttack
    ? Math.min(
        creditCard?.balance ?? 0,
        Math.max(0, remaining - checkingBuffer),
      )
    : 0;
  remaining = roundMoney(remaining - debtPayment);
  const houseContribution = !debtAttack
    ? Math.min(houseGap, Math.max(0, remaining - checkingBuffer))
    : Math.min(
        houseGap,
        Math.max(0, Math.min(data.settings.houseContributionDuringDebt, remaining - checkingBuffer)),
      );
  remaining = roundMoney(remaining - houseContribution);
  const buffer = roundMoney(Math.max(0, remaining));

  const explanations: Record<AllocationCategory, string> = {
    billsReserve:
      "Reserves the same paycheck share of rent, car payment, car insurance, and required fixed obligations.",
    nepalTransfer:
      "Sets aside this paycheck's share of the monthly Nepal family commitment.",
    spending:
      "Covers this pay period's groceries and flexible spending allowance.",
    emergencySavings:
      emergencyGap > 0
        ? `Adds only what is needed to reach the configured ${roundMoney(emergencyGoal).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} emergency target.`
        : "The starter emergency fund is funded and stays maintained.",
    creditCardDebt:
      creditCard?.balance
        ? "Sends the maximum safe amount to high-interest credit-card debt after obligations and buffer."
        : "Credit-card debt is paid off; this priority now redirects to the house fund.",
    houseSavings:
      debtAttack
        ? "Locked during Debt Attack unless you configure a small contribution in Settings."
        : "Redirects the former debt payment toward the house fund and the December 1, 2027 target.",
    buffer: `Keeps at least ${checkingBuffer.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })} in checking for timing differences and surprises.`,
  };

  const desired: Record<AllocationCategory, number> = {
    billsReserve: fixedAmount,
    nepalTransfer: familyTransfer,
    spending: normalSpending,
    emergencySavings: emergencyContribution,
    creditCardDebt: debtPayment,
    houseSavings: houseContribution,
    buffer,
  };
  return ALLOCATION_CATEGORIES.map((category) => ({
    category,
    label: ALLOCATION_LABELS[category],
    amount: desired[category],
    recommendedAmount: desired[category],
    explanation: explanations[category],
  }));
}

function milestoneIsReached(
  milestone: RoadmapMilestone,
  emergencyBalance: number,
  emergencyTarget: number,
  creditCardBalance: number,
  houseBalance: number,
  houseTarget: number,
  planConfigured: boolean,
): { reached: boolean; currentValue: number } {
  const housePercent = houseTarget > 0 ? (houseBalance / houseTarget) * 100 : 0;
  switch (milestone.id) {
    case "plan-setup":
      return { reached: planConfigured, currentValue: planConfigured ? 1 : 0 };
    case "emergency-starter":
      return { reached: emergencyBalance >= emergencyTarget, currentValue: emergencyBalance };
    case "debt-below-10000":
    case "debt-below-7500":
    case "debt-below-5000":
    case "debt-below-2500":
      return {
        reached: creditCardBalance < milestone.targetValue,
        currentValue: creditCardBalance,
      };
    case "debt-paid-off":
      return { reached: creditCardBalance <= 0, currentValue: creditCardBalance };
    case "house-1000":
    case "house-5000":
    case "house-10000":
      return { reached: houseBalance >= milestone.targetValue, currentValue: houseBalance };
    case "house-25-percent":
    case "house-50-percent":
    case "house-75-percent":
    case "house-completed":
      return { reached: housePercent >= milestone.targetValue, currentValue: housePercent };
    case "ready-to-buy":
      return {
        reached: creditCardBalance <= 0 && houseTarget > 0 && houseBalance >= houseTarget,
        currentValue:
          creditCardBalance <= 0 && houseTarget > 0 && houseBalance >= houseTarget ? 1 : 0,
      };
    default:
      return { reached: false, currentValue: 0 };
  }
}

export function getRoadmapMilestones(data: FinanceData): RoadmapMilestone[] {
  const emergencyBalance = getAccount(data, "emergency")?.balance ?? 0;
  const emergencyTarget = data.settings.emergencyFundTarget || getGoal(data, "emergency")?.targetAmount || 1_000;
  const creditCardBalance = getDebt(data, "creditCard")?.balance ?? 0;
  const houseBalance = getAccount(data, "house")?.balance ?? 0;
  const houseTarget = getGoal(data, "house")?.targetAmount ?? 0;
  const planConfigured =
    data.settings.paycheckAmount > 0 && data.expenses.length > 0 && houseTarget > 0;
  let pathOpen = true;
  let currentAssigned = false;

  return data.roadmapMilestones.map((milestone) => {
    const result = milestoneIsReached(
      milestone,
      emergencyBalance,
      emergencyTarget,
      creditCardBalance,
      houseBalance,
      houseTarget,
      planConfigured,
    );
    const completed = pathOpen && result.reached;
    if (!completed) pathOpen = false;
    const state = completed ? "completed" : !currentAssigned ? "current" : "locked";
    if (state === "current") currentAssigned = true;
    return {
      ...milestone,
      currentValue: roundMoney(result.currentValue),
      state,
      completedAt: completed ? milestone.completedAt : undefined,
    };
  });
}

function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function daysBetween(earlier: Date, later: Date): number {
  return Math.round((later.getTime() - earlier.getTime()) / 86_400_000);
}

export function estimateCompletionDate(
  data: FinanceData,
  asOf: Date = new Date(),
): CompletionEstimate {
  const houseGoal = getGoal(data, "house");
  const houseBalance = getAccount(data, "house")?.balance ?? 0;
  const creditBalance = getDebt(data, "creditCard")?.balance ?? 0;
  const targetDate = houseGoal?.targetDate ?? "";
  const target = houseGoal?.targetAmount ?? 0;
  const targetDateValue = parseDateOnly(targetDate);
  const periods = getPaychecksPerYear(data.settings.payFrequency);
  const recommendation = recommendPaycheckAllocation(data);
  const housePerPaycheck =
    recommendation.find((item) => item.category === "houseSavings")?.amount ?? 0;
  const cardPerPaycheck =
    recommendation.find((item) => item.category === "creditCardDebt")?.amount ?? 0;
  const monthlyHouseContribution = roundMoney((housePerPaycheck * periods) / 12);

  if (target > 0 && houseBalance >= target && creditBalance <= 0) {
    return {
      estimatedDate: dateKey(asOf),
      targetDate,
      status: "complete",
      daysDifference: targetDateValue ? daysBetween(asOf, targetDateValue) : null,
      monthsRemaining: 0,
      monthlyHouseContribution,
    };
  }

  if (!houseGoal || target <= 0 || (housePerPaycheck <= 0 && cardPerPaycheck <= 0)) {
    return {
      estimatedDate: null,
      targetDate,
      status: "needs-plan",
      daysDifference: null,
      monthsRemaining: null,
      monthlyHouseContribution,
    };
  }

  const remainingGoal = Math.max(0, target - houseBalance);
  const debtPaychecks =
    creditBalance > 0 && cardPerPaycheck > 0
      ? Math.ceil(creditBalance / cardPerPaycheck)
      : 0;
  const savedWhilePayingDebt = housePerPaycheck * debtPaychecks;
  let paycheckCount: number;
  if (savedWhilePayingDebt >= remainingGoal && housePerPaycheck > 0) {
    paycheckCount = Math.ceil(remainingGoal / housePerPaycheck);
  } else {
    const acceleratedHouseAmount = housePerPaycheck + cardPerPaycheck;
    if (acceleratedHouseAmount <= 0) {
      return {
        estimatedDate: null,
        targetDate,
        status: "needs-plan",
        daysDifference: null,
        monthsRemaining: null,
        monthlyHouseContribution,
      };
    }
    paycheckCount =
      debtPaychecks +
      Math.ceil((remainingGoal - savedWhilePayingDebt) / acceleratedHouseAmount);
  }

  const estimated = addDays(
    asOf,
    paycheckCount * PERIOD_DAYS[data.settings.payFrequency],
  );
  const difference = targetDateValue ? daysBetween(estimated, targetDateValue) : null;
  const status =
    difference === null
      ? "needs-plan"
      : difference > 30
        ? "ahead"
        : difference >= -30
          ? "on-track"
          : "behind";

  return {
    estimatedDate: dateKey(estimated),
    targetDate,
    status,
    daysDifference: difference,
    monthsRemaining: Math.max(0, Math.ceil(daysBetween(asOf, estimated) / 30.4375)),
    monthlyHouseContribution,
  };
}

function cloneFinanceData(data: FinanceData): FinanceData {
  return JSON.parse(JSON.stringify(data)) as FinanceData;
}

/**
 * Projects the user's actual paycheck-by-paycheck journey. Each projected
 * paycheck is simulated with the same allocation and completion logic used by
 * the Payday page, so changing balances or expenses automatically changes the
 * path.
 */
export function getPaycheckRoadmapProjection(
  data: FinanceData,
  options: { maxPaychecks?: number; asOf?: Date } = {},
): PaycheckRoadmapProjection {
  // Keep the default projection responsive while still covering several years
  // of biweekly progress beyond the configured home target.
  const maxPaychecks = Math.max(1, options.maxPaychecks ?? 80);
  const completedCount = data.paychecks.length;
  const currentHouse = getAccount(data, "house")?.balance ?? 0;
  const currentEmergency = getAccount(data, "emergency")?.balance ?? 0;
  const currentDebt = getDebt(data, "creditCard")?.balance ?? 0;
  const houseTarget = getGoal(data, "house")?.targetAmount ?? 0;
  // Paycheck records are stored newest-first. Walk backward from the current
  // balances so each completed node gets the balance immediately after it.
  let historicalDebt = currentDebt;
  let historicalHouse = currentHouse;
  let historicalEmergency = currentEmergency;
  const actualNodes: PaycheckRoadmapNode[] = data.paychecks.map((record, reverseIndex) => {
    const node: PaycheckRoadmapNode = {
      id: record.id,
      number: data.paychecks.length - reverseIndex,
      date: record.date,
      amount: record.amount,
      status: "completed",
      allocations: record.allocations,
      phase: getFinancialPhase(data),
      fixedObligations: allocationAmount(record.allocations, "billsReserve"),
      debtPaid: allocationAmount(record.allocations, "creditCardDebt"),
      houseContribution: allocationAmount(record.allocations, "houseSavings"),
      emergencyContribution: allocationAmount(record.allocations, "emergencySavings"),
      buffer: allocationAmount(record.allocations, "buffer"),
      billsPaid: record.billsPaid,
      spendingRecorded: record.spendingRecorded,
      endingCheckingBalance: record.endingCheckingBalance,
      debtAfter: historicalDebt,
      houseAfter: historicalHouse,
      emergencyAfter: historicalEmergency,
      remainingPaychecksAfter: 0,
    };
    historicalDebt = roundMoney(historicalDebt + record.debtPayment);
    historicalHouse = roundMoney(Math.max(0, historicalHouse - record.houseTransfer));
    historicalEmergency = roundMoney(Math.max(0, historicalEmergency - allocationAmount(record.allocations, "emergencySavings")));
    return node;
  }).reverse();

  let simulated = cloneFinanceData(data);
  const futureNodes: PaycheckRoadmapNode[] = [];
  // Keep already-earned celebrations attached to the paycheck that unlocked
  // them. Without this, they disappeared once the temporary projection moved
  // past the completed paycheck.
  const houseGoalTarget = getGoal(data, "house")?.targetAmount ?? 0;
  const emergencyGoalTarget = data.settings.emergencyFundTarget || getGoal(data, "emergency")?.targetAmount || 1_000;
  const events: PaycheckRoadmapEvent[] = data.roadmapMilestones
    .filter((milestone) => milestone.state === "completed" && milestone.completedAt && milestone.id !== "plan-setup")
    .flatMap((milestone) => {
      // Match by the balance threshold reached, not by timestamp: a user may
      // review a July paycheck in August, so the save date is not the payday.
      const paycheck = actualNodes.find((node) => milestoneReachedAtNode(milestone, node, houseGoalTarget, emergencyGoalTarget));
      return paycheck
        ? [{
            id: `${milestone.id}-${paycheck.number}`,
            afterPaycheck: paycheck.number,
            title: milestone.title,
            description: milestone.description,
            kind: milestone.kind,
            milestoneId: milestone.id,
          }]
        : [];
    });
  let purchaseDate: string | null = null;

  for (let offset = 0; offset < maxPaychecks; offset += 1) {
    if (offset === 0 && getFinancialPhase(simulated) === "ready-to-buy") break;
    const number = completedCount + offset + 1;
    const phase = getFinancialPhase(simulated);
    const dateValue = parseDateOnly(simulated.settings.nextPaydayDate) ?? addDays(
      options.asOf ?? new Date(),
      (offset + 1) * PERIOD_DAYS[simulated.settings.payFrequency],
    );
    const date = dateKey(dateValue);
    const plan = getPaycheckReviewPlan(simulated, {
      date,
      checkingBalance: getAccount(simulated, "checking")?.balance ?? 0,
      spending: getReferencePaycheckSpending(simulated),
    });
    const result = completePaycheckReview(simulated, {
      date,
      completedAt: `${date}T12:00:00.000Z`,
      checkingBalance: plan.checkingBalance,
      billsPaid: plan.billsDue,
      spending: plan.spending,
      debtPayment: plan.recommendedDebtPayment,
      houseTransfer: plan.recommendedHouseTransfer,
    });
    simulated = result.data;
    const allocations = result.record.allocations;
    const node: PaycheckRoadmapNode = {
      id: `projected-paycheck-${number}`,
      number,
      date,
      amount: result.record.amount,
      status: offset === 0 ? "current" : "locked",
      allocations,
      phase,
      fixedObligations: result.record.billsPaid.reduce((sum, bill) => sum + bill.amount, 0),
      debtPaid: result.record.debtPayment,
      houseContribution: result.record.houseTransfer,
      emergencyContribution: 0,
      buffer: result.record.endingCheckingBalance,
      billsPaid: result.record.billsPaid,
      spendingRecorded: result.record.spendingRecorded,
      endingCheckingBalance: result.record.endingCheckingBalance,
      debtAfter: getDebt(simulated, "creditCard")?.balance ?? 0,
      houseAfter: getAccount(simulated, "house")?.balance ?? 0,
      emergencyAfter: getAccount(simulated, "emergency")?.balance ?? 0,
      remainingPaychecksAfter: 0,
    };
    futureNodes.push(node);
    for (const milestone of result.newlyCompletedMilestones) {
      events.push({
        id: `${milestone.id}-${number}`,
        afterPaycheck: number,
        title: milestone.title,
        description: milestone.description,
        kind: milestone.kind,
        milestoneId: milestone.id,
      });
    }

    if (
      houseTarget > 0 &&
      node.houseAfter >= houseTarget &&
      node.debtAfter <= 0
    ) {
      purchaseDate = date;
      break;
    }
  }

  const projectedFutureNodes = futureNodes.map((node, index) => ({
    ...node,
    remainingPaychecksAfter: futureNodes.length - index - 1,
  }));
  const allPaychecks = [...actualNodes, ...projectedFutureNodes];
  const remainingPaychecks = futureNodes.length;
  const projectedPurchaseDate = purchaseDate ?? estimateCompletionDate(data, options.asOf).estimatedDate;
  const targetDate = getGoal(data, "house")?.targetDate ?? "";
  const targetValue = parseDateOnly(targetDate);
  const purchaseValue = projectedPurchaseDate ? parseDateOnly(projectedPurchaseDate) : null;
  const periodDays = PERIOD_DAYS[data.settings.payFrequency];
  const paychecksAhead =
    targetValue && purchaseValue
      ? Math.round(daysBetween(purchaseValue, targetValue) / periodDays)
      : null;
  const scheduleMessage =
    paychecksAhead === null
      ? "Your paycheck plan is taking shape."
      : paychecksAhead > 0
        ? `You are ${paychecksAhead} paycheck${paychecksAhead === 1 ? "" : "s"} ahead.`
        : paychecksAhead < 0
          ? `Your house goal moved back by ${Math.abs(paychecksAhead)} paycheck${Math.abs(paychecksAhead) === 1 ? "" : "s"}.`
          : "You are right on track for your target date.";

  const targetPaychecksRemaining = targetValue
    ? allPaychecks.filter((paycheck) => paycheck.date <= targetDate).filter((paycheck) => paycheck.status !== "completed").length
    : 0;
  const debtFreeNode = allPaychecks.find((paycheck) => paycheck.debtAfter <= 0);
  const targetNode = targetValue
    ? allPaychecks.filter((paycheck) => paycheck.date <= targetDate).at(-1)
    : undefined;
  const shortfallByTarget = roundMoney(
    Math.max(0, houseTarget - (targetNode?.houseAfter ?? currentHouse)),
  );
  const housePaychecksRemaining = allPaychecks.filter(
    (paycheck) => paycheck.phase === "house-build" && paycheck.status !== "completed",
  ).length;
  const debtPaychecksRemaining = allPaychecks.filter(
    (paycheck) => paycheck.phase === "debt-attack" && paycheck.status !== "completed",
  ).length;
  const planning: PlanningSummary = {
    phase: getFinancialPhase(data),
    mission:
      getFinancialPhase(data) === "debt-attack"
        ? "Eliminate Credit-Card Debt"
        : getFinancialPhase(data) === "house-build"
          ? "Build House Fund by December 1, 2027"
          : "Ready for Next Step",
    debtPaychecksRemaining,
    debtFreeDate: debtFreeNode?.date ?? null,
    houseRequiredPerPaycheck: roundMoney(
      Math.max(0, houseTarget - currentHouse) /
        Math.max(1, targetPaychecksRemaining - debtPaychecksRemaining),
    ),
    housePaychecksRemaining,
    targetPaychecksRemaining,
    projectedPurchaseDate,
    targetDate,
    shortfallByTarget,
    additionalPerPaycheck: roundMoney(
      shortfallByTarget / Math.max(1, targetPaychecksRemaining),
    ),
    scheduleMessage,
    adjustableCategories:
      shortfallByTarget > 0
        ? [
            ...data.expenses
              .filter((expense) => expense.category === "food" || expense.category === "personal")
              .map((expense) => expense.name),
            "Minimum checking buffer",
          ]
        : [],
  };

  const entries: PaycheckRoadmapProjection["entries"] = [];
  for (const paycheck of allPaychecks) {
    entries.push({ kind: "paycheck", paycheck });
    for (const event of events.filter((item) => item.afterPaycheck === paycheck.number)) {
      entries.push({ kind: "event", event });
    }
  }

  return {
    entries,
    paychecks: allPaychecks,
    events,
    completedPaychecks: completedCount,
    remainingPaychecks,
    projectedPurchaseDate,
    paychecksAhead,
    scheduleMessage,
    planning,
  };
}

function milestoneReachedAtNode(
  milestone: FinanceData["roadmapMilestones"][number],
  node: PaycheckRoadmapNode,
  houseTarget: number,
  emergencyTarget: number,
) {
  switch (milestone.id) {
    case "emergency-starter":
      return node.emergencyAfter >= emergencyTarget;
    case "debt-below-10000":
    case "debt-below-7500":
    case "debt-below-5000":
    case "debt-below-2500":
      return node.debtAfter < milestone.targetValue;
    case "debt-paid-off":
      return node.debtAfter <= 0;
    case "house-1000":
    case "house-5000":
    case "house-10000":
      return node.houseAfter >= milestone.targetValue;
    case "house-25-percent":
    case "house-50-percent":
    case "house-75-percent":
    case "house-completed":
      return houseTarget > 0 && (node.houseAfter / houseTarget) * 100 >= milestone.targetValue;
    case "ready-to-buy":
      return houseTarget > 0 && node.debtAfter <= 0 && node.houseAfter >= houseTarget;
    default:
      return false;
  }
}

function allocationAmount(
  allocations: PaycheckAllocation[],
  category: AllocationCategory,
): number {
  return roundMoney(
    allocations
      .filter((allocation) => allocation.category === category)
      .reduce((total, allocation) => total + allocation.amount, 0),
  );
}

function updateSavingsBalance(
  savings: SavingsAccount[],
  type: SavingsAccountType,
  balance: number,
): SavingsAccount[] {
  const found = savings.some((account) => account.type === type);
  if (!found) {
    const names: Record<SavingsAccountType, string> = {
      checking: "Checking",
      emergency: "Emergency fund",
      house: "House fund",
      investment: "Investments",
      other: "Other savings",
    };
    return [
      ...savings,
      { id: `savings-${type}`, name: names[type], type, balance: roundMoney(balance) },
    ];
  }
  return savings.map((account) =>
    account.type === type ? { ...account, balance: roundMoney(balance) } : account,
  );
}

export function completePaycheck(
  data: FinanceData,
  allocations: PaycheckAllocation[],
  options: CompletePaycheckOptions = {},
): PaycheckCompletionResult {
  const paycheckAmount = roundMoney(options.paycheckAmount ?? data.settings.paycheckAmount);
  if (!Number.isFinite(paycheckAmount) || paycheckAmount < 0) {
    throw new RangeError("Paycheck amount must be a non-negative number.");
  }
  const seen = new Set<AllocationCategory>();
  for (const allocation of allocations) {
    if (seen.has(allocation.category)) {
      throw new Error(`Allocation category ${allocation.category} appears more than once.`);
    }
    seen.add(allocation.category);
    if (!Number.isFinite(allocation.amount) || allocation.amount < 0) {
      throw new RangeError("Allocation amounts must be non-negative numbers.");
    }
  }
  const totalAllocated = getAllocationTotal(allocations);
  if (!options.review && totalAllocated > paycheckAmount + 0.009) {
    throw new RangeError("Total allocation cannot exceed the paycheck amount.");
  }

  const completedAt = options.completedAt ?? new Date().toISOString();
  const payday = options.date ?? completedAt.slice(0, 10);
  const paydayValue = parseDateOnly(payday);
  const checkingBefore = roundMoney(
    options.checkingBalance ?? getAccount(data, "checking")?.balance ?? 0,
  );
  const emergencyAmount = allocationAmount(allocations, "emergencySavings");
  const houseAmount = allocationAmount(allocations, "houseSavings");
  const creditAmount = allocationAmount(allocations, "creditCardDebt");
  const bufferAmount = allocationAmount(allocations, "buffer");
  const reviewSpending = options.review?.spending ?? {
    groceries: 0,
    eatingOut: 0,
    miscellaneous: 0,
    nepalTransfer: 0,
    total: allocationAmount(allocations, "spending"),
  };
  const reviewBills = options.review?.billsPaid ?? [];
  const reviewBillsTotal = roundMoney(reviewBills.reduce((sum, bill) => sum + bill.amount, 0));
  const reviewTransfers = roundMoney(creditAmount + houseAmount);
  const reviewCashOut = roundMoney(reviewBillsTotal + reviewSpending.total + reviewTransfers);
  const reviewAvailable = roundMoney(checkingBefore + paycheckAmount - reviewBillsTotal - reviewSpending.total - (data.settings.minimumCheckingBuffer ?? 0));
  if (options.review && (!Number.isFinite(reviewAvailable) || reviewTransfers > Math.max(0, reviewAvailable) + 0.009)) {
    throw new RangeError("Transfers cannot exceed safe cash available after bills, spending, and buffer.");
  }
  const checkingAfter = roundMoney(
    options.review
      ? checkingBefore + paycheckAmount - reviewCashOut
      : checkingBefore + paycheckAmount - (totalAllocated - bufferAmount),
  );

  let savings = updateSavingsBalance(data.savings, "checking", checkingAfter);
  savings = updateSavingsBalance(
    savings,
    "emergency",
    (getAccount(data, "emergency")?.balance ?? 0) + emergencyAmount,
  );
  savings = updateSavingsBalance(
    savings,
    "house",
    (getAccount(data, "house")?.balance ?? 0) + houseAmount,
  );
  const debts = data.debts.map((debt) =>
    debt.type === "creditCard"
      ? { ...debt, balance: roundMoney(Math.max(0, debt.balance - creditAmount)) }
      : debt,
  );

  const beforeMilestones = getRoadmapMilestones(data);
  const beforeEstimate = estimateCompletionDate(data, paydayValue ?? new Date());
  const baseNextData: FinanceData = {
    ...data,
    updatedAt: completedAt,
    settings: {
      ...data.settings,
      nextPaydayDate: paydayValue
        ? dateKey(addDays(paydayValue, PERIOD_DAYS[data.settings.payFrequency]))
        : data.settings.nextPaydayDate,
    },
    savings,
    debts,
  };
  const afterEstimate = estimateCompletionDate(
    baseNextData,
    paydayValue ?? new Date(),
  );
  const beforeDate = beforeEstimate.estimatedDate
    ? parseDateOnly(beforeEstimate.estimatedDate)
    : null;
  const afterDate = afterEstimate.estimatedDate
    ? parseDateOnly(afterEstimate.estimatedDate)
    : null;
  const daysCloser =
    beforeDate && afterDate ? Math.max(0, daysBetween(afterDate, beforeDate)) : 0;
  const normalizedAllocations = allocations.map((allocation) => ({
    ...allocation,
    amount: roundMoney(allocation.amount),
    recommendedAmount: roundMoney(allocation.recommendedAmount),
  }));
  const record = {
    id: `paycheck-${Date.parse(completedAt) || Date.now()}-${data.paychecks.length + 1}`,
    date: payday,
    completedAt,
    amount: paycheckAmount,
    checkingBalanceBefore: checkingBefore,
    totalAllocated,
    remainingBuffer: options.review
      ? checkingAfter
      : roundMoney(bufferAmount + paycheckAmount - totalAllocated),
    daysCloser,
    allocations: normalizedAllocations,
    billsPaid: reviewBills,
    spendingRecorded: {
      groceries: roundMoney(reviewSpending.groceries),
      eatingOut: roundMoney(reviewSpending.eatingOut),
      miscellaneous: roundMoney(reviewSpending.miscellaneous),
      nepalTransfer: roundMoney(reviewSpending.nepalTransfer ?? 0),
      total: roundMoney(reviewSpending.total),
    },
    debtPayment: creditAmount,
    houseTransfer: houseAmount,
    endingCheckingBalance: checkingAfter,
  };

  const projectedMilestones = getRoadmapMilestones(baseNextData);
  const completionTime = completedAt;
  const roadmapMilestones = projectedMilestones.map((milestone) => {
    const previous = beforeMilestones.find((item) => item.id === milestone.id);
    if (milestone.state !== "completed") return milestone;
    return {
      ...milestone,
      completedAt: previous?.completedAt ?? completionTime,
    };
  });
  const nextData: FinanceData = {
    ...baseNextData,
    paychecks: [record, ...data.paychecks],
    roadmapMilestones,
  };
  const newlyCompletedMilestones = roadmapMilestones.filter(
    (milestone) =>
      milestone.state === "completed" &&
      beforeMilestones.find((item) => item.id === milestone.id)?.state !== "completed",
  );

  return { data: nextData, record, newlyCompletedMilestones };
}

export const applyPaycheck = completePaycheck;

/** Converts configured recurring spending into a realistic per-paycheck baseline. */
export function getReferencePaycheckSpending(data: FinanceData): PaycheckSpending {
  const reference = { groceries: 0, eatingOut: 0, miscellaneous: 0, nepalTransfer: 0, total: 0 };
  for (const expense of data.expenses) {
    const multiplier = expense.frequency === "weekly"
      ? 52 / 26
      : expense.frequency === "monthly"
        ? 12 / 26
        : expense.frequency === "biweekly"
          ? 1
          : 2 / 26;
    const amount = roundMoney(expense.amount * multiplier);
    if (expense.category === "family") reference.nepalTransfer = roundMoney(reference.nepalTransfer + amount);
    else if (expense.category === "food") reference.groceries = roundMoney(reference.groceries + amount);
    else if (expense.category === "personal") reference.miscellaneous = roundMoney(reference.miscellaneous + amount);
  }
  reference.total = roundMoney(reference.groceries + reference.eatingOut + reference.miscellaneous + reference.nepalTransfer);
  return reference;
}

function normalizeSpending(spending: PaycheckSpending): PaycheckSpending {
  const groceries = Math.max(0, roundMoney(Number(spending.groceries) || 0));
  const eatingOut = Math.max(0, roundMoney(Number(spending.eatingOut) || 0));
  const miscellaneous = Math.max(0, roundMoney(Number(spending.miscellaneous) || 0));
  const nepalTransfer = Math.max(0, roundMoney(Number(spending.nepalTransfer) || 0));
  return {
    groceries,
    eatingOut,
    miscellaneous,
    nepalTransfer,
    total: roundMoney(groceries + eatingOut + miscellaneous + nepalTransfer),
  };
}

export function getScheduledBillsDueBeforeNextPaycheck(
  data: FinanceData,
  paydayDate = data.settings.nextPaydayDate,
): ScheduledBill[] {
  const start = parseDateOnly(paydayDate);
  if (!start) return [];
  const end = addDays(start, PERIOD_DAYS[data.settings.payFrequency]);
  return data.expenses
    .flatMap((expense) => {
      if (!expense.dueDay || expense.amount <= 0 || expense.category === "family") return [];
      for (let cursor = addDays(start, 1); cursor <= end; cursor = addDays(cursor, 1)) {
        if (cursor.getUTCDate() === expense.dueDay) {
          return [{
            expenseId: expense.id,
            name: expense.name,
            amount: roundMoney(expense.amount),
            dueDate: dateKey(cursor),
          }];
        }
      }
      return [];
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Bills whose due date falls from the previous payday through this payday. */
export function getScheduledBillsInPayPeriod(
  data: FinanceData,
  paydayDate = data.settings.nextPaydayDate,
): ScheduledBill[] {
  const end = parseDateOnly(paydayDate);
  if (!end) return [];
  const start = addDays(end, -PERIOD_DAYS[data.settings.payFrequency]);
  return data.expenses
    .flatMap((expense) => {
      if (!expense.dueDay || expense.amount <= 0 || expense.category === "family") return [];
      for (let cursor = addDays(start, 1); cursor <= end; cursor = addDays(cursor, 1)) {
        if (cursor.getUTCDate() === expense.dueDay) {
          return [{ expenseId: expense.id, name: expense.name, amount: roundMoney(expense.amount), dueDate: dateKey(cursor) }];
        }
      }
      return [];
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function getPaycheckSequence(
  data: FinanceData,
  paydayDate = data.settings.nextPaydayDate,
): { numberInMonth: number; totalInMonth: number; label: "First paycheck" | "Second paycheck" | "Extra paycheck" } {
  const target = parseDateOnly(paydayDate);
  const anchor = parseDateOnly(data.settings.nextPaydayDate) ?? target;
  if (!target || !anchor) return { numberInMonth: 1, totalInMonth: 1, label: "First paycheck" };
  const periodDays = PERIOD_DAYS[data.settings.payFrequency];
  const monthStart = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), 1, 12));
  const monthEnd = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0, 12));
  const dates: Date[] = [];
  let cursor = new Date(anchor);
  while (cursor > monthStart) cursor = addDays(cursor, -periodDays);
  while (cursor < monthStart) cursor = addDays(cursor, periodDays);
  for (; cursor <= monthEnd; cursor = addDays(cursor, periodDays)) {
    if (cursor >= monthStart && cursor <= monthEnd) dates.push(new Date(cursor));
  }
  const targetIndex = dates.findIndex((date) => dateKey(date) === dateKey(target));
  const numberInMonth = targetIndex >= 0 ? targetIndex + 1 : dates.filter((date) => date <= target).length + 1;
  return {
    numberInMonth,
    totalInMonth: Math.max(1, dates.length),
    label: numberInMonth >= 3 ? "Extra paycheck" : numberInMonth === 2 ? "Second paycheck" : "First paycheck",
  };
}

export function getPaycheckReviewPlan(
  data: FinanceData,
  inputs: {
    date?: string;
    checkingBalance?: number;
    spending?: PaycheckSpending;
    paycheckAmount?: number;
  } = {},
): PaycheckReviewPlan {
  const date = inputs.date ?? data.settings.nextPaydayDate;
  const paycheckAmount = Math.max(0, roundMoney(inputs.paycheckAmount ?? data.settings.paycheckAmount));
  const checkingBalance = Math.max(0, roundMoney(inputs.checkingBalance ?? getAccount(data, "checking")?.balance ?? 0));
  const billsDue = getScheduledBillsDueBeforeNextPaycheck(data, date);
  const billsDueTotal = roundMoney(billsDue.reduce((sum, bill) => sum + bill.amount, 0));
  const spending = normalizeSpending(inputs.spending ?? { groceries: 0, eatingOut: 0, miscellaneous: 0, total: 0 });
  const minimumCheckingBuffer = Math.max(0, roundMoney(data.settings.minimumCheckingBuffer));
  const cashAfterCommitments = roundMoney(
    checkingBalance + paycheckAmount - billsDueTotal - spending.total,
  );
  const paycheckCashAfterCommitments = roundMoney(
    paycheckAmount - billsDueTotal - spending.total,
  );
  // Do not automatically sweep accumulated checking surplus. The paycheck
  // can fund a transfer, while checking remains working cash for future bills.
  // If checking is below its buffer, the recommendation is reduced further
  // to rebuild that cushion first.
  const safeAmountAvailable = roundMoney(
    Math.max(
      0,
      Math.min(
        paycheckCashAfterCommitments,
        cashAfterCommitments - minimumCheckingBuffer,
      ),
    ),
  );
  const creditCardBalance = getDebt(data, "creditCard")?.balance ?? 0;
  const houseBalance = getAccount(data, "house")?.balance ?? 0;
  const houseTarget = getGoal(data, "house")?.targetAmount ?? 0;
  const phase = getFinancialPhase(data);
  const recommendedDebtPayment = roundMoney(
    phase === "debt-attack" ? Math.min(creditCardBalance, safeAmountAvailable) : 0,
  );
  const recommendedHouseTransfer = roundMoney(
    phase === "house-build" ? Math.min(Math.max(0, houseTarget - houseBalance), safeAmountAvailable) : 0,
  );
  const transfer = recommendedDebtPayment + recommendedHouseTransfer;
  const sequence = getPaycheckSequence(data, date);
  return {
    date,
    paycheckNumberInMonth: sequence.numberInMonth,
    paychecksInMonth: sequence.totalInMonth,
    periodLabel: sequence.label,
    paycheckAmount,
    checkingBalance,
    billsDue,
    billsDueTotal,
    spending,
    spendingTotal: spending.total,
    minimumCheckingBuffer,
    safeAmountAvailable,
    recommendedDebtPayment,
    recommendedHouseTransfer,
    phase,
    endingCheckingBalance: roundMoney(
      checkingBalance + paycheckAmount - billsDueTotal - spending.total - transfer,
    ),
  };
}

export function completePaycheckReview(
  data: FinanceData,
  review: PaycheckReviewInputs,
): PaycheckCompletionResult {
  const spending = normalizeSpending(review.spending);
  const billsPaid: PaycheckBillPayment[] = review.billsPaid.map((bill) => ({
    ...bill,
    amount: Math.max(0, roundMoney(bill.amount)),
  }));
  const debtPayment = Math.max(0, roundMoney(review.debtPayment));
  const houseTransfer = Math.max(0, roundMoney(review.houseTransfer));
  const allocations: PaycheckAllocation[] = ALLOCATION_CATEGORIES.map((category) => {
    const amount = category === "creditCardDebt"
      ? debtPayment
      : category === "houseSavings"
        ? houseTransfer
        : 0;
    return {
      category,
      label: ALLOCATION_LABELS[category],
      amount,
      recommendedAmount: amount,
      explanation: "Recorded from the cash-flow paycheck review.",
    };
  });
  return completePaycheck(data, allocations, {
    date: review.date,
    completedAt: review.completedAt,
    paycheckAmount: review.paycheckAmount,
    checkingBalance: review.checkingBalance,
    review: { ...review, spending, billsPaid, debtPayment, houseTransfer },
  });
}

export function getBillsDueBeforeNextPaycheck(
  data: FinanceData,
  paydayDate = data.settings.nextPaydayDate,
): Expense[] {
  const ids = new Set(getScheduledBillsDueBeforeNextPaycheck(data, paydayDate).map((bill) => bill.expenseId));
  return data.expenses.filter((expense) => ids.has(expense.id));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function hasUniqueIds(items: { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

function validDate(value: unknown, allowEmpty = false): value is string {
  return isString(value) && ((allowEmpty && value === "") || parseDateOnly(value) !== null);
}

function isAllocation(value: unknown): value is PaycheckAllocation {
  if (!isRecord(value)) return false;
  return (
    ALLOCATION_CATEGORIES.includes(value.category as AllocationCategory) &&
    isString(value.label) &&
    isNonNegativeNumber(value.amount) &&
    isNonNegativeNumber(value.recommendedAmount) &&
    isString(value.explanation)
  );
}

export function isFinanceData(value: unknown): value is FinanceData {
  if (!isRecord(value) || value.schemaVersion !== FINANCE_DATA_VERSION) return false;
  const { settings } = value;
  if (!isRecord(settings)) return false;
  const frequencies: PayFrequency[] = ["weekly", "biweekly", "semimonthly", "monthly"];
  if (
    !isNonNegativeNumber(settings.paycheckAmount) ||
    !frequencies.includes(settings.payFrequency as PayFrequency) ||
    !validDate(settings.nextPaydayDate, true) ||
    !isNonNegativeNumber(settings.minimumCheckingBuffer) ||
    !isNonNegativeNumber(settings.houseContributionDuringDebt) ||
    !isNonNegativeNumber(settings.emergencyFundTarget) ||
    !isString(settings.currency) ||
    settings.currency.length !== 3 ||
    !isString(settings.locale) ||
    (settings.theme !== "light" && settings.theme !== "dark") ||
    !Array.isArray(settings.priorityOrder) ||
    settings.priorityOrder.length !== ALLOCATION_CATEGORIES.length ||
    !ALLOCATION_CATEGORIES.every((category) =>
      (settings.priorityOrder as unknown[]).includes(category),
    ) ||
    new Set(settings.priorityOrder).size !== ALLOCATION_CATEGORIES.length
  ) {
    return false;
  }
  if (value.assets !== undefined && (!Array.isArray(value.assets) || !value.assets.every((asset) => isRecord(asset) && isString(asset.id) && isString(asset.name) && ["vehicle", "property", "other"].includes(asset.type as string) && isNonNegativeNumber(asset.value)))) return false;
  if (
    !isString(value.updatedAt) ||
    Number.isNaN(Date.parse(value.updatedAt)) ||
    !Array.isArray(value.expenses) ||
    !Array.isArray(value.debts) ||
    !Array.isArray(value.savings) ||
    !Array.isArray(value.goals) ||
    !Array.isArray(value.paychecks) ||
    !Array.isArray(value.roadmapMilestones)
  ) {
    return false;
  }

  const expensesValid = value.expenses.every(
    (item) =>
      isRecord(item) &&
      isString(item.id) &&
      isString(item.name) &&
      isNonNegativeNumber(item.amount) &&
      frequencies.includes(item.frequency as PayFrequency) &&
      ["housing", "food", "transportation", "insurance", "family", "personal", "other"].includes(
        item.category as string,
      ) &&
      typeof item.isEssential === "boolean" &&
      (item.dueDay === undefined ||
        (Number.isInteger(item.dueDay) && Number(item.dueDay) >= 1 && Number(item.dueDay) <= 31)),
  );
  const debtsValid = value.debts.every(
    (item) =>
      isRecord(item) &&
      isString(item.id) &&
      isString(item.name) &&
      ["creditCard", "carLoan", "other"].includes(item.type as string) &&
      isNonNegativeNumber(item.balance) &&
      isNonNegativeNumber(item.interestRate) &&
      isNonNegativeNumber(item.minimumPayment) &&
      (item.originalBalance === undefined || isNonNegativeNumber(item.originalBalance)),
  );
  const savingsValid = value.savings.every(
    (item) =>
      isRecord(item) &&
      isString(item.id) &&
      isString(item.name) &&
      ["checking", "emergency", "house", "investment", "other"].includes(
        item.type as string,
      ) &&
      isNonNegativeNumber(item.balance) &&
      (item.targetAmount === undefined || isNonNegativeNumber(item.targetAmount)),
  );
  const goalsValid = value.goals.every(
    (item) =>
      isRecord(item) &&
      isString(item.id) &&
      isString(item.name) &&
      ["house", "emergency", "debtFree", "other"].includes(item.type as string) &&
      isNonNegativeNumber(item.targetAmount) &&
      validDate(item.targetDate, true) &&
      (item.linkedAccountId === undefined || isString(item.linkedAccountId)) &&
      (item.housePrice === undefined || isNonNegativeNumber(item.housePrice)),
  );
  const paychecksValid = value.paychecks.every((item) => {
    if (
      !isRecord(item) ||
      !isString(item.id) ||
      !validDate(item.date) ||
      !isString(item.completedAt) ||
      Number.isNaN(Date.parse(item.completedAt)) ||
      !isNonNegativeNumber(item.amount) ||
      !isNonNegativeNumber(item.checkingBalanceBefore) ||
      !isNonNegativeNumber(item.totalAllocated) ||
      !isNonNegativeNumber(item.remainingBuffer) ||
      !isNonNegativeNumber(item.daysCloser) ||
      !Array.isArray(item.allocations) ||
      !item.allocations.every(isAllocation) ||
      !Array.isArray(item.billsPaid) ||
      !item.billsPaid.every(
        (bill) =>
          isRecord(bill) &&
          isString(bill.expenseId) &&
          isString(bill.name) &&
          isNonNegativeNumber(bill.amount) &&
          validDate(bill.dueDate),
      ) ||
      !isRecord(item.spendingRecorded) ||
      !isNonNegativeNumber(item.spendingRecorded.groceries) ||
      !isNonNegativeNumber(item.spendingRecorded.eatingOut) ||
      !isNonNegativeNumber(item.spendingRecorded.miscellaneous) ||
      (item.spendingRecorded.nepalTransfer !== undefined && !isNonNegativeNumber(item.spendingRecorded.nepalTransfer)) ||
      !isNonNegativeNumber(item.spendingRecorded.total) ||
      !isNonNegativeNumber(item.debtPayment) ||
      !isNonNegativeNumber(item.houseTransfer) ||
      !isNonNegativeNumber(item.endingCheckingBalance)
    ) {
      return false;
    }
    const total = item.allocations.reduce(
      (sum, allocation) => sum + allocation.amount,
      0,
    );
    return total <= item.amount + item.checkingBalanceBefore + 0.01 && Math.abs(total - item.totalAllocated) <= 0.02;
  });
  const milestonesValid = value.roadmapMilestones.every(
    (item) =>
      isRecord(item) &&
      isString(item.id) &&
      isString(item.title) &&
      isString(item.description) &&
      ["setup", "emergency", "debt", "house", "ready"].includes(item.kind as string) &&
      isNonNegativeNumber(item.targetValue) &&
      isNonNegativeNumber(item.currentValue) &&
      ["completed", "current", "locked"].includes(item.state as string) &&
      (item.completedAt === undefined ||
        (isString(item.completedAt) && !Number.isNaN(Date.parse(item.completedAt)))),
  );

  return Boolean(
    expensesValid &&
      debtsValid &&
      savingsValid &&
      goalsValid &&
      paychecksValid &&
      milestonesValid &&
      hasUniqueIds(value.expenses as Expense[]) &&
      hasUniqueIds(value.debts as Debt[]) &&
      hasUniqueIds(value.savings as SavingsAccount[]) &&
      hasUniqueIds(value.goals as Goal[]) &&
      hasUniqueIds(value.paychecks as { id: string }[]) &&
      hasUniqueIds(value.roadmapMilestones as RoadmapMilestone[]),
  );
}

export function parseFinanceData(json: string): ImportResult {
  try {
    const parsed: unknown = JSON.parse(json);
    if (!isFinanceData(parsed)) {
      return {
        success: false,
        error: "This file is not valid Saru data or uses an unsupported version.",
      };
    }
    const data = JSON.parse(JSON.stringify(parsed)) as FinanceData;
    data.roadmapMilestones = getRoadmapMilestones(data);
    data.updatedAt = new Date().toISOString();
    return { success: true, data };
  } catch {
    return { success: false, error: "The selected file does not contain valid JSON." };
  }
}
