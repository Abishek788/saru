export const FINANCE_DATA_VERSION = 1 as const;

export type FinanceDataVersion = typeof FINANCE_DATA_VERSION;
export type PayFrequency = "weekly" | "biweekly" | "semimonthly" | "monthly";
export type ThemePreference = "light" | "dark";

export const ALLOCATION_CATEGORIES = [
  "billsReserve",
  "nepalTransfer",
  "spending",
  "emergencySavings",
  "creditCardDebt",
  "houseSavings",
  "buffer",
] as const;

export type AllocationCategory = (typeof ALLOCATION_CATEGORIES)[number];

export interface UserSettings {
  paycheckAmount: number;
  payFrequency: PayFrequency;
  nextPaydayDate: string;
  minimumCheckingBuffer: number;
  houseContributionDuringDebt: number;
  emergencyFundTarget: number;
  currency: string;
  locale: string;
  theme: ThemePreference;
  priorityOrder: AllocationCategory[];
}

export type ExpenseFrequency = PayFrequency;
export type ExpenseCategory =
  | "housing"
  | "food"
  | "transportation"
  | "insurance"
  | "family"
  | "personal"
  | "other";

export interface Expense {
  id: string;
  name: string;
  amount: number;
  frequency: ExpenseFrequency;
  category: ExpenseCategory;
  isEssential: boolean;
  dueDay?: number;
}

export type DebtType = "creditCard" | "carLoan" | "other";

export interface Debt {
  id: string;
  name: string;
  type: DebtType;
  balance: number;
  interestRate: number;
  minimumPayment: number;
  originalBalance?: number;
}

export type SavingsAccountType =
  | "checking"
  | "emergency"
  | "house"
  | "investment"
  | "other";

export interface SavingsAccount {
  id: string;
  name: string;
  type: SavingsAccountType;
  balance: number;
  targetAmount?: number;
}

export interface Asset {
  id: string;
  name: string;
  type: "vehicle" | "property" | "other";
  value: number;
}

export interface PortfolioAllocationTarget {
  id: string;
  label: string;
  description: string;
  targetPercent: number;
}

export type GoalType = "house" | "emergency" | "debtFree" | "other";

export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  targetAmount: number;
  targetDate: string;
  linkedAccountId?: string;
  housePrice?: number;
}

export interface PaycheckAllocation {
  category: AllocationCategory;
  label: string;
  amount: number;
  recommendedAmount: number;
  explanation: string;
}

export interface PaycheckSpending {
  groceries: number;
  eatingOut: number;
  miscellaneous: number;
  /** Optional for backwards-compatible saved data; entered per pay period. */
  nepalTransfer?: number;
  total: number;
}

export interface ScheduledBill {
  expenseId: string;
  name: string;
  amount: number;
  dueDate: string;
}

export interface PaycheckBillPayment {
  expenseId: string;
  name: string;
  amount: number;
  dueDate: string;
}

export interface PaycheckReviewInputs {
  date?: string;
  completedAt?: string;
  paycheckAmount?: number;
  checkingBalance: number;
  billsPaid: PaycheckBillPayment[];
  spending: PaycheckSpending;
  debtPayment: number;
  houseTransfer: number;
}

export interface PaycheckRecord {
  id: string;
  date: string;
  completedAt: string;
  amount: number;
  checkingBalanceBefore: number;
  totalAllocated: number;
  remainingBuffer: number;
  daysCloser: number;
  allocations: PaycheckAllocation[];
  billsPaid: PaycheckBillPayment[];
  spendingRecorded: PaycheckSpending;
  debtPayment: number;
  houseTransfer: number;
  endingCheckingBalance: number;
}

export type PaycheckRoadmapStatus = "completed" | "current" | "locked";

export interface PaycheckRoadmapNode {
  id: string;
  number: number;
  date: string;
  amount: number;
  status: PaycheckRoadmapStatus;
  allocations: PaycheckAllocation[];
  phase: FinancialPhase;
  fixedObligations: number;
  debtPaid: number;
  houseContribution: number;
  emergencyContribution: number;
  buffer: number;
  billsPaid: PaycheckBillPayment[];
  spendingRecorded: PaycheckSpending;
  endingCheckingBalance: number;
  debtAfter: number;
  houseAfter: number;
  emergencyAfter: number;
  remainingPaychecksAfter: number;
}

export interface PaycheckRoadmapEvent {
  id: string;
  afterPaycheck: number;
  title: string;
  description: string;
  kind: MilestoneKind;
  milestoneId: string;
}

export interface PaycheckRoadmapProjection {
  entries: Array<
    | { kind: "paycheck"; paycheck: PaycheckRoadmapNode }
    | { kind: "event"; event: PaycheckRoadmapEvent }
  >;
  paychecks: PaycheckRoadmapNode[];
  events: PaycheckRoadmapEvent[];
  completedPaychecks: number;
  remainingPaychecks: number;
  projectedPurchaseDate: string | null;
  paychecksAhead: number | null;
  scheduleMessage: string;
  planning: PlanningSummary;
}

export interface PaycheckReviewPlan {
  date: string;
  paycheckNumberInMonth: number;
  paychecksInMonth: number;
  periodLabel: "First paycheck" | "Second paycheck" | "Extra paycheck";
  paycheckAmount: number;
  checkingBalance: number;
  billsDue: ScheduledBill[];
  billsDueTotal: number;
  spending: PaycheckSpending;
  spendingTotal: number;
  minimumCheckingBuffer: number;
  safeAmountAvailable: number;
  recommendedDebtPayment: number;
  recommendedHouseTransfer: number;
  phase: FinancialPhase;
  endingCheckingBalance: number;
}

export type FinancialPhase = "debt-attack" | "house-build" | "ready-to-buy";

export interface PlanningSummary {
  phase: FinancialPhase;
  mission: string;
  debtPaychecksRemaining: number;
  debtFreeDate: string | null;
  houseRequiredPerPaycheck: number;
  housePaychecksRemaining: number;
  targetPaychecksRemaining: number;
  projectedPurchaseDate: string | null;
  targetDate: string;
  shortfallByTarget: number;
  additionalPerPaycheck: number;
  scheduleMessage: string;
  adjustableCategories: string[];
}

export type MilestoneState = "completed" | "current" | "locked";
export type MilestoneKind = "setup" | "emergency" | "debt" | "house" | "ready";

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  kind: MilestoneKind;
  targetValue: number;
  currentValue: number;
  state: MilestoneState;
  completedAt?: string;
}

export interface FinanceData {
  schemaVersion: FinanceDataVersion;
  updatedAt: string;
  settings: UserSettings;
  expenses: Expense[];
  debts: Debt[];
  savings: SavingsAccount[];
  assets?: Asset[];
  portfolioTargets?: PortfolioAllocationTarget[];
  goals: Goal[];
  paychecks: PaycheckRecord[];
  roadmapMilestones: RoadmapMilestone[];
}

export interface FinancialSummary {
  netWorth: number;
  cash: number;
  liquidCash: number;
  emergencyFund: number;
  houseFund: number;
  investments: number;
  totalSavings: number;
  totalDebt: number;
  carLoan: number;
  creditCardDebt: number;
}

export type CompletionStatus =
  | "ahead"
  | "on-track"
  | "behind"
  | "needs-plan"
  | "complete";

export interface CompletionEstimate {
  estimatedDate: string | null;
  targetDate: string;
  status: CompletionStatus;
  daysDifference: number | null;
  monthsRemaining: number | null;
  monthlyHouseContribution: number;
}

export interface CompletePaycheckOptions {
  date?: string;
  completedAt?: string;
  paycheckAmount?: number;
  checkingBalance?: number;
  review?: PaycheckReviewInputs;
}

export interface PaycheckCompletionResult {
  data: FinanceData;
  record: PaycheckRecord;
  newlyCompletedMilestones: RoadmapMilestone[];
}

export type ImportResult =
  | { success: true; data: FinanceData }
  | { success: false; error: string };
