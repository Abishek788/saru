"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  CreditCard,
  Home,
  Minus,
  MoreHorizontal,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  WalletCards,
} from "lucide-react";

import { useFinance } from "@/context/finance-context";
import {
  completePaycheckReview,
  getReferencePaycheckSpending,
  getScheduledBillsInPayPeriod,
  getPaycheckReviewPlan,
} from "@/lib/finance";
import { formatCurrency, formatDate } from "@/lib/format";
import type {
  PaycheckReviewPlan,
  PaycheckSpending,
  ScheduledBill,
} from "@/types/finance";
import { CelebrationOverlay } from "@/components/ui/celebration-overlay";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { PaycheckHistory } from "./paycheck-history";

type CompletionResult = ReturnType<typeof completePaycheckReview>;
const emptySpending: PaycheckSpending = {
  groceries: 0,
  eatingOut: 0,
  miscellaneous: 0,
  nepalTransfer: 0,
  total: 0,
};

export function PaydayPage() {
  const { data, hydrated, updateData } = useFinance();
  const [celebration, setCelebration] = useState<CompletionResult | null>(null);

  if (!hydrated) return <PaydaySkeleton />;

  function handleComplete(result: CompletionResult) {
    updateData(() => result.data);
    setCelebration(result);
  }

  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        eyebrow="Paycheck review"
        title="Move one paycheck closer to your first home."
        description="Review what happened, protect your checking floor, then put the safe amount toward debt first and the house fund next."
      />

      <PaycheckReview key={data.paychecks.length} data={data} onComplete={handleComplete} />

      <PaycheckHistory records={[...data.paychecks].sort((a, b) => b.completedAt.localeCompare(a.completedAt))} />

      <CelebrationOverlay
        open={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        title={celebration?.record.houseTransfer ? "Your house fund moved forward." : "You are one paycheck closer to your first home."}
        description={celebration ? <PaycheckRecap result={celebration} /> : undefined}
        metric={celebration ? celebration.record.daysCloser > 0 ? `${celebration.record.daysCloser} days closer to your goal` : "December 1, 2027 projection unchanged" : undefined}
        actionLabel="Continue"
      />
    </div>
  );
}

function PaycheckRecap({ result }: { result: CompletionResult }) {
  const { record, newlyCompletedMilestones } = result;
  const projected = getReferencePaycheckSpending(result.data);
  const variance = record.spendingRecorded.total - projected.total;
  const actualRows = [
    ["Groceries", record.spendingRecorded.groceries],
    ["Eating out + miscellaneous", record.spendingRecorded.eatingOut + record.spendingRecorded.miscellaneous],
    ["Nepal transfer", record.spendingRecorded.nepalTransfer ?? 0],
  ] as const;
  return <div className="space-y-3 text-left">
    <p className="text-center font-medium text-foreground">Here’s what you actually did this paycheck:</p>
    <div className="rounded-xl bg-surface-muted px-3.5 py-3 text-xs leading-6">
      {actualRows.map(([label, amount]) => <p key={label}>{label} <span className="float-right font-semibold text-foreground">{formatCurrency(amount)}</span></p>)}
      <div className="mt-1 border-t border-border pt-1 font-semibold text-foreground">Actual spending <span className="float-right">{formatCurrency(record.spendingRecorded.total)}</span></div>
    </div>
    <p>{record.debtPayment > 0 ? <>You paid <strong>{formatCurrency(record.debtPayment)}</strong> toward your credit-card debt.</> : "No credit-card payment was made."} {record.houseTransfer > 0 ? <>You added <strong>{formatCurrency(record.houseTransfer)}</strong> to your house fund.</> : "House savings stayed locked while debt remains."}</p>
    {variance > 0.5 ? <p className="text-rose-300">You spent {formatCurrency(variance)} more than your reference, so this paycheck put less toward the December 1, 2027 plan.</p> : <p className="text-emerald-300">You stayed within your spending reference and are on track for December 1, 2027.</p>}
    <p>Checking now has <strong>{formatCurrency(record.endingCheckingBalance)}</strong>.{newlyCompletedMilestones.length ? ` ${newlyCompletedMilestones.length} house milestone unlocked.` : ""}</p>
  </div>;
}

function PaycheckReview({
  data,
  onComplete,
}: {
  data: Parameters<typeof getPaycheckReviewPlan>[0];
  onComplete: (result: CompletionResult) => void;
}) {
  const checking = data.savings.find((account) => account.type === "checking")?.balance ?? 0;
  const [paydayDate, setPaydayDate] = useState(data.settings.nextPaydayDate);
  const [checkingBalance, setCheckingBalance] = useState(checking);
  const [spending, setSpending] = useState<PaycheckSpending>(emptySpending);
  const [paidBills, setPaidBills] = useState<Record<string, number>>({});
  const [debtPayment, setDebtPayment] = useState(0);
  const [houseTransfer, setHouseTransfer] = useState(0);
  const [customTransfer, setCustomTransfer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const plan = useMemo<PaycheckReviewPlan>(() => getPaycheckReviewPlan(data, {
    date: paydayDate,
    checkingBalance,
    spending,
  }), [data, paydayDate, checkingBalance, spending]);
  const billsThisPeriod = useMemo(() => getScheduledBillsInPayPeriod(data, paydayDate), [data, paydayDate]);
  const referenceSpending = useMemo(() => getReferencePaycheckSpending(data), [data]);

  const effectiveDebtPayment = customTransfer ? debtPayment : plan.recommendedDebtPayment;
  const effectiveHouseTransfer = customTransfer ? houseTransfer : plan.recommendedHouseTransfer;
  const transferTotal = effectiveDebtPayment + effectiveHouseTransfer;
  const billsPaid = billsThisPeriod
    .map((bill) => ({ ...bill, amount: Math.max(0, Number(paidBills[bill.expenseId]) || 0) }))
    .filter((bill) => bill.amount > 0);
  const billsPaidTotal = billsPaid.reduce((sum, bill) => sum + bill.amount, 0);
  const allBillsPaid = billsThisPeriod.every((bill) => (paidBills[bill.expenseId] ?? 0) >= bill.amount);
  const valid = plan.paycheckAmount > 0 && paydayDate.length > 0 && allBillsPaid && transferTotal <= plan.safeAmountAvailable + 0.009;
  const unpaidBillReserve = plan.billsDueTotal;
  const projectedEndingChecking = checkingBalance + plan.paycheckAmount - billsPaidTotal - spending.total - transferTotal;

  function updateSpending(field: keyof Omit<PaycheckSpending, "total">, value: number) {
    const next = { ...spending, [field]: Math.max(0, Number.isFinite(value) ? value : 0) };
    next.total = next.groceries + next.eatingOut + next.miscellaneous + (next.nepalTransfer ?? 0);
    setSpending(next);
  }

  function updateTransfer(kind: "debt" | "house", value: number) {
    setCustomTransfer(true);
    const safe = Math.max(0, Math.min(plan.safeAmountAvailable, Number.isFinite(value) ? value : 0));
    if (kind === "debt") setDebtPayment(safe);
    else setHouseTransfer(safe);
  }

  function resetTransfer() {
    setCustomTransfer(false);
    setDebtPayment(plan.recommendedDebtPayment);
    setHouseTransfer(plan.recommendedHouseTransfer);
  }

  function handleComplete() {
    if (!valid || submitting) return;
    setSubmitting(true);
    const result = completePaycheckReview(data, {
      date: paydayDate,
      checkingBalance: Math.max(0, checkingBalance),
      billsPaid,
      spending,
      debtPayment: effectiveDebtPayment,
      houseTransfer: effectiveHouseTransfer,
    });
    window.setTimeout(() => {
      onComplete(result);
      setSubmitting(false);
    }, 360);
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
          <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="relative h-full overflow-hidden rounded-[22px] bg-stone-900 p-6 text-white shadow-[0_20px_58px_-30px_rgba(41,37,36,0.7)] sm:p-8 lg:col-span-2 dark:bg-stone-950">
            <div className="absolute -right-20 -top-24 size-72 rounded-full bg-amber-500/12 blur-3xl" />
            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-5"><div><div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-stone-300"><Sparkles className="size-3.5 text-amber-400" aria-hidden="true" />{plan.periodLabel} · {phaseLabel(plan)}</div><p className="mt-6 text-sm font-medium text-stone-400">Paycheck deposited</p><p className="mt-1 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">+{formatCurrency(plan.paycheckAmount)}</p></div><div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-right"><p className="text-xs text-stone-400">Safe amount available</p><p className="mt-1 text-lg font-semibold text-amber-400">{formatCurrency(plan.safeAmountAvailable)}</p></div></div>
              <div className="mt-8 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2"><DarkInput label="Payday date" icon={CalendarDays} type="date" value={paydayDate} onChange={(value) => setPaydayDate(value)} /><DarkInput label="Current checking balance" icon={WalletCards} type="number" value={checkingBalance} onChange={(value) => setCheckingBalance(Math.max(0, Number(value) || 0))} /></div>
            </div>
          </motion.section>

        <SectionCard className="h-full p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-white">{plan.periodLabel} · bills paid this pay period</p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">Record the fixed bills that actually left checking since your previous payday.</p>
            </div>
            <div className="flex items-center gap-2"><button type="button" onClick={() => setPaidBills(Object.fromEntries(billsThisPeriod.map((bill) => [bill.expenseId, bill.amount])))} className="hidden rounded-full bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-700 transition hover:bg-amber-100 sm:inline-flex dark:bg-amber-400/10 dark:text-amber-300">Mark all paid</button><div className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400"><ReceiptText className="size-4.5" /></div></div>
          </div>
          <div className="mt-5 space-y-2.5">
            {billsThisPeriod.length ? billsThisPeriod.map((bill) => (
              <BillRow key={bill.expenseId} bill={bill} paid={(paidBills[bill.expenseId] ?? 0) > 0} onToggle={() => setPaidBills((current) => ({ ...current, [bill.expenseId]: (current[bill.expenseId] ?? 0) > 0 ? 0 : bill.amount }))} />
            )) : <EmptyMessage icon={CheckCircle2} title="No bills due in this window" detail="Your checking balance remains available except for the buffer." />}
          </div>
          {billsThisPeriod.length ? <p className="mt-4 text-xs leading-5 text-stone-400">These are bills scheduled from the previous payday through today. Mark them paid when they actually left checking.</p> : null}
          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4 text-sm dark:border-white/[0.07]"><span className="text-stone-500 dark:text-stone-400">Bills paid this pay period</span><span className="font-semibold text-stone-950 dark:text-white">{formatCurrency(billsPaidTotal)}</span></div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-50/70 px-3.5 py-3 text-sm text-amber-900 dark:bg-amber-400/[0.08] dark:text-amber-200"><span>Next payday protection</span><span className="font-semibold">{formatCurrency(plan.billsDueTotal)}</span></div>
          <div className="my-6 border-t border-stone-100 dark:border-white/[0.07]" />
          <SectionHeading icon={CircleDollarSign} title="Spending recorded this pay period" detail="Record what has actually left checking. These are not automatic transfers." />
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <SpendingCard icon={ShoppingBasket} label="Groceries" reference={referenceSpending.groceries} value={spending.groceries} onChange={(value) => updateSpending("groceries", value)} />
            <SpendingCard icon={MoreHorizontal} label="Eating out + misc" reference={referenceSpending.miscellaneous} value={spending.miscellaneous} onChange={(value) => updateSpending("miscellaneous", value)} />
            <SpendingCard icon={Home} label="Nepal transfer" reference={referenceSpending.nepalTransfer ?? 0} value={spending.nepalTransfer ?? 0} onChange={(value) => updateSpending("nepalTransfer", value)} />
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-3 text-sm dark:bg-white/[0.035]"><span className="text-stone-500 dark:text-stone-400">Actual spending total</span><span className="font-semibold text-stone-950 dark:text-white">{formatCurrency(spending.total)}</span></div>
        </SectionCard>
        <TransferSection data={data} plan={plan} effectiveDebtPayment={effectiveDebtPayment} effectiveHouseTransfer={effectiveHouseTransfer} customTransfer={customTransfer} updateTransfer={updateTransfer} resetTransfer={resetTransfer} projectedEndingChecking={projectedEndingChecking} unpaidBillReserve={unpaidBillReserve} valid={valid} allBillsPaid={allBillsPaid} submitting={submitting} transferTotal={transferTotal} onComplete={() => setConfirming(true)} />
      </div>
      {confirming ? <ReviewConfirmation data={data} reference={referenceSpending} spending={spending} debtPayment={effectiveDebtPayment} houseTransfer={effectiveHouseTransfer} billsPaidTotal={billsPaidTotal} projectedEndingChecking={projectedEndingChecking} onCancel={() => setConfirming(false)} onConfirm={() => { setConfirming(false); handleComplete(); }} /> : null}
    </>
  );
}

function phaseLabel(plan: PaycheckReviewPlan) {
  if (plan.phase === "debt-attack") return "Debt Attack";
  if (plan.phase === "house-build") return "House Build";
  return "Ready for Next Step";
}

function TransferSection({
  data,
  plan,
  effectiveDebtPayment,
  effectiveHouseTransfer,
  customTransfer,
  updateTransfer,
  resetTransfer,
  projectedEndingChecking,
  unpaidBillReserve,
  valid,
  allBillsPaid,
  submitting,
  transferTotal,
  onComplete,
}: {
  data: Parameters<typeof getPaycheckReviewPlan>[0];
  plan: PaycheckReviewPlan;
  effectiveDebtPayment: number;
  effectiveHouseTransfer: number;
  customTransfer: boolean;
  updateTransfer: (kind: "debt" | "house", value: number) => void;
  resetTransfer: () => void;
  projectedEndingChecking: number;
  unpaidBillReserve: number;
  valid: boolean;
  allBillsPaid: boolean;
  submitting: boolean;
  transferTotal: number;
  onComplete: () => void;
}) {
  return (
    <SectionCard className="flex h-full flex-col p-5 sm:p-6">
      <SectionHeading icon={ShieldCheck} title="Transfers this paycheck" detail="Enter what you actually paid. The recommendation is shown above." />
      <div className="mt-5 rounded-2xl bg-stone-900 px-4 py-4 text-white dark:bg-stone-950"><p className="text-xs font-medium text-stone-400">Safe amount from this paycheck</p><p className="mt-1 text-3xl font-semibold tracking-tight text-amber-400">{formatCurrency(plan.safeAmountAvailable)}</p><p className="mt-1 text-xs text-stone-400">Bills due, actual spending, and your {formatCurrency(plan.minimumCheckingBuffer)} buffer are already protected. Existing checking surplus stays put.</p></div>
      <div className="mt-5 space-y-3">
        <TransferRow icon={CreditCard} label="Credit-card payment made" detail="Applied to your $11,000 credit-card debt" value={effectiveDebtPayment} recommended={plan.recommendedDebtPayment} locked={plan.phase !== "debt-attack"} onChange={(value) => updateTransfer("debt", value)} />
        <TransferRow icon={Home} label="House transfer made" detail="Unlocks after credit-card debt reaches $0" value={effectiveHouseTransfer} recommended={plan.recommendedHouseTransfer} locked={plan.phase === "debt-attack" && data.settings.houseContributionDuringDebt === 0} onChange={(value) => updateTransfer("house", value)} />
      </div>
      <div className="mt-4 rounded-xl bg-amber-50/70 px-3.5 py-3 text-sm text-amber-900 dark:bg-amber-400/[0.08] dark:text-amber-200"><div className="flex items-center justify-between gap-3"><span>Projected checking after review</span><span className="font-bold">{formatCurrency(projectedEndingChecking)}</span></div>{unpaidBillReserve > 0 ? <p className="mt-1 text-xs text-amber-800/75 dark:text-amber-200/75">Protects {formatCurrency(unpaidBillReserve)} for bills due before your next payday.</p> : null}</div>
      {customTransfer ? <button type="button" onClick={resetTransfer} className="mt-3 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400">Reset transfers to recommendation</button> : null}
      <div className="mt-auto pt-5"><CompletionBar valid={valid} allBillsPaid={allBillsPaid} submitting={submitting} transferTotal={transferTotal} safeAmount={plan.safeAmountAvailable} onComplete={onComplete} /></div>
    </SectionCard>
  );
}

function ReviewConfirmation({
  data,
  reference,
  spending,
  debtPayment,
  houseTransfer,
  billsPaidTotal,
  projectedEndingChecking,
  onCancel,
  onConfirm,
}: {
  data: Parameters<typeof getPaycheckReviewPlan>[0];
  reference: PaycheckSpending;
  spending: PaycheckSpending;
  debtPayment: number;
  houseTransfer: number;
  billsPaidTotal: number;
  projectedEndingChecking: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const debt = data.debts.find((item) => item.type === "creditCard")?.balance ?? 0;
  const house = data.savings.find((item) => item.type === "house")?.balance ?? 0;
  return <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="review-confirm-title">
    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-white/10 bg-stone-900 p-5 text-white shadow-2xl sm:p-7">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-400">Review before saving</p><h2 id="review-confirm-title" className="mt-2 text-2xl font-semibold tracking-tight">Confirm this paycheck for your home plan</h2><p className="mt-2 text-sm text-stone-400">Nothing is saved until you confirm below.</p></div><Home className="mt-1 size-6 text-emerald-300" /></div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10"><div className="grid grid-cols-[1.3fr_1fr_1fr] bg-white/[0.05] px-3 py-2 text-xs font-semibold text-stone-400"><span>Category</span><span>Projected</span><span>Actual</span></div><ReviewLine label="Groceries" projected={reference.groceries} actual={spending.groceries} /><ReviewLine label="Eating out + miscellaneous" projected={reference.miscellaneous} actual={spending.miscellaneous} /><ReviewLine label="Nepal transfer" projected={reference.nepalTransfer ?? 0} actual={spending.nepalTransfer ?? 0} /><div className="grid grid-cols-[1.3fr_1fr_1fr] border-t border-white/10 px-3 py-3 text-sm font-semibold"><span>Total spending</span><span>{formatCurrency(reference.total)}</span><span>{formatCurrency(spending.total)}</span></div></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><SummaryMetric label="Bills paid" value={formatCurrency(billsPaidTotal)} /><SummaryMetric label="Credit-card payment" value={formatCurrency(debtPayment)} /><SummaryMetric label="Debt after" value={formatCurrency(Math.max(0, debt - debtPayment))} /><SummaryMetric label="House after" value={formatCurrency(house + houseTransfer)} /></div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-400/10 px-4 py-3 text-sm text-amber-200"><span>Checking after review</span><strong>{formatCurrency(projectedEndingChecking)}</strong></div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={onCancel} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-stone-300 transition hover:bg-white/[0.06]">Go back and edit</button><button type="button" onClick={onConfirm} className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-amber-700">Confirm This Paycheck <ArrowRight className="ml-1 inline size-4" /></button></div>
    </div>
  </div>;
}

function ReviewLine({ label, projected, actual }: { label: string; projected: number; actual: number }) {
  return <div className="grid grid-cols-[1.3fr_1fr_1fr] border-t border-white/10 px-3 py-3 text-sm"><span className="text-stone-300">{label}</span><span className="text-stone-400">{formatCurrency(projected)}</span><span className={actual > projected + 0.5 ? "text-rose-300" : "text-emerald-300"}>{formatCurrency(actual)}</span></div>;
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-white/[0.05] px-3 py-3"><p className="text-xs text-stone-400">{label}</p><p className="mt-1 font-semibold">{value}</p></div>;
}

function CompletionBar({ valid, allBillsPaid, submitting, transferTotal, safeAmount, onComplete }: { valid: boolean; allBillsPaid: boolean; submitting: boolean; transferTotal: number; safeAmount: number; onComplete: () => void }) {
  return (
    <motion.div layout className={`rounded-[20px] border p-5 shadow-[0_16px_42px_-30px_rgba(41,37,36,0.4)] sm:p-6 ${valid ? "border-stone-200/80 bg-white dark:border-white/[0.08] dark:bg-white/[0.045]" : "border-rose-200 bg-rose-50/70 dark:border-rose-400/20 dark:bg-rose-400/[0.06]"}`}>
      <div className="flex flex-col gap-4"><div><p className={`text-sm font-semibold ${valid ? "text-stone-900 dark:text-white" : "text-rose-900 dark:text-rose-300"}`}>{valid ? "This review protects your next payday." : !allBillsPaid ? "Mark every bill paid before completing this review." : "Reduce the transfer before completing this review."}</p><p className="mt-1 text-xs leading-5 text-stone-500 dark:text-stone-400">{valid ? "Bills and actual spending are recorded against checking before the transfer is made." : !allBillsPaid ? "Use each bill's toggle above. Paid bills are recorded in this paycheck history." : `Transfers exceed safe cash by ${formatCurrency(Math.max(0, transferTotal - safeAmount))}.`}</p></div>
      <motion.button type="button" disabled={!valid || submitting} onClick={onComplete} whileHover={valid ? { y: -1 } : undefined} whileTap={valid ? { scale: 0.985 } : undefined} className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 text-sm font-semibold text-white shadow-[0_14px_28px_-14px_rgba(217,119,6,0.7)] transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none dark:disabled:bg-stone-700">{submitting ? "Saving review…" : "Complete Paycheck Review"}<ArrowRight className="size-4" /></motion.button></div>
    </motion.div>
  );
}

function SectionHeading({ icon: Icon, title, detail }: { icon: typeof CircleDollarSign; title: string; detail: string }) {
  return <div className="flex items-start gap-3"><div className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400"><Icon className="size-4.5" /></div><div><p className="text-sm font-semibold text-stone-900 dark:text-white">{title}</p><p className="mt-1 text-xs leading-5 text-stone-500 dark:text-stone-400">{detail}</p></div></div>;
}

function DarkInput({ label, icon: Icon, type, value, onChange }: { label: string; icon: typeof CalendarDays; type: string; value: string | number; onChange: (value: string) => void }) {
  const displayValue = type === "number" && value === 0 ? "" : value;
  return <label className="rounded-xl bg-white/[0.055] px-3.5 py-3"><span className="flex items-center gap-2 text-xs font-medium text-stone-400"><Icon className="size-3.5" />{label}</span><input type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "0.01" : undefined} value={displayValue} placeholder={type === "number" ? "0" : undefined} onChange={(event) => onChange(event.target.value)} className="mt-1.5 w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-stone-500 [color-scheme:dark]" /></label>;
}

function SpendingCard({ icon: Icon, label, reference, value, onChange }: { icon: typeof ShoppingBasket; label: string; reference: number; value: number; onChange: (value: number) => void }) {
  return <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.025]"><div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300"><span className="grid size-7 place-items-center rounded-lg bg-white text-amber-700 shadow-sm dark:bg-white/[0.06] dark:text-amber-400"><Icon className="size-3.5" /></span>{label}</div><div className="mt-3 flex items-center justify-between gap-2"><button type="button" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(0, value - 25))} className="grid size-8 place-items-center rounded-lg border border-stone-200 bg-white text-stone-500 transition hover:border-amber-300 hover:text-amber-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:text-amber-300"><Minus className="size-3.5" /></button><span className="text-lg font-semibold tabular-nums text-stone-950 dark:text-white">{formatCurrency(value)}</span><button type="button" aria-label={`Increase ${label}`} onClick={() => onChange(value + 25)} className="grid size-8 place-items-center rounded-lg border border-stone-200 bg-white text-stone-500 transition hover:border-amber-300 hover:text-amber-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:text-amber-300"><Plus className="size-3.5" /></button></div><div className="mt-2 flex items-center justify-center"><input aria-label={`${label} amount`} type="number" min="0" step="0.01" value={value === 0 ? "" : value} placeholder={reference > 0 ? reference.toFixed(2) : "0"} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} className="w-24 bg-transparent text-center text-[11px] text-stone-400 outline-none placeholder:text-stone-500 focus:text-stone-700 dark:focus:text-stone-200" /></div><p className="mt-1 text-center text-[10px] text-stone-400">Reference: {formatCurrency(reference)}</p></div>;
}

function BillRow({ bill, paid, onToggle }: { bill: ScheduledBill; paid: boolean; onToggle: () => void }) {
  return <div className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition ${paid ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-400/20 dark:bg-emerald-400/[0.07]" : "border-stone-200/80 bg-stone-50 dark:border-white/[0.08] dark:bg-white/[0.035]"}`}><div className="min-w-0"><p className="truncate text-sm font-medium text-stone-800 dark:text-stone-200">{bill.name}</p><p className="mt-0.5 text-xs text-stone-400">Due {formatDate(bill.dueDate, { month: "short", day: "numeric" })} · {formatCurrency(bill.amount)}</p></div><button type="button" onClick={onToggle} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${paid ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-white text-stone-600 shadow-sm hover:bg-amber-50 hover:text-amber-700 dark:bg-white/[0.08] dark:text-stone-300 dark:hover:text-amber-300"}`}>{paid ? <><CheckCircle2 className="size-3.5" />Paid</> : "Mark paid"}</button></div>;
}

function TransferRow({ icon: Icon, label, detail, value, recommended, locked, onChange }: { icon: typeof CreditCard; label: string; detail: string; value: number; recommended: number; locked: boolean; onChange: (value: number) => void }) {
  return <label className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.035]"><span className="flex min-w-0 items-start gap-2 text-sm font-medium text-stone-700 dark:text-stone-200"><Icon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" /><span><span className="block">{label}</span><span className="mt-0.5 block text-[11px] font-normal text-stone-400">{locked ? "Locked until debt is cleared" : `Recommended: ${formatCurrency(recommended)}`}</span><span className="mt-0.5 block text-[10px] font-normal text-stone-400">{detail}</span></span></span>{locked ? <span className="text-xs font-semibold text-stone-400">Locked</span> : <div className="flex h-10 w-32 items-center rounded-lg border border-stone-200 bg-white px-2 dark:border-white/10 dark:bg-white/[0.04]"><span className="mr-1 text-xs text-stone-400">$</span><input aria-label={label} type="number" min="0" step="0.01" value={value === 0 ? "" : value} placeholder="0" onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} className="min-w-0 flex-1 bg-transparent text-right text-sm font-semibold text-stone-950 outline-none placeholder:text-stone-400 dark:text-white" /></div>}</label>;
}

function EmptyMessage({ icon: Icon, title, detail }: { icon: typeof CheckCircle2; title: string; detail: string }) {
  return <div className="rounded-xl border border-dashed border-stone-200 px-4 py-6 text-center dark:border-white/10"><Icon className="mx-auto size-5 text-emerald-600" /><p className="mt-2 text-sm font-medium text-stone-700 dark:text-stone-200">{title}</p><p className="mt-1 text-xs text-stone-400">{detail}</p></div>;
}

function PaydaySkeleton() {
  return <div className="animate-pulse space-y-7" aria-label="Loading paycheck review"><div className="h-24 rounded-2xl bg-stone-200/70 dark:bg-white/[0.07]" /><div className="grid gap-5 xl:grid-cols-2"><div className="h-72 rounded-[22px] bg-stone-200/70 dark:bg-white/[0.07]" /><div className="h-72 rounded-[22px] bg-stone-200/70 dark:bg-white/[0.07]" /></div><div className="h-72 rounded-[20px] bg-stone-200/70 dark:bg-white/[0.07]" /></div>;
}
