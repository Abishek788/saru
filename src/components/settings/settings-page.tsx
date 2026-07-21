"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { CalendarClock, CarFront, Check, CreditCard, Database, Landmark, ListOrdered, Pencil, ReceiptText, ShieldCheck, WalletCards, X } from "lucide-react";
import { useFinance } from "@/context/finance-context";
import type { Asset, Debt, Expense, Goal, PayFrequency, SavingsAccount } from "@/types/finance";
import { PageHeader } from "@/components/ui/page-header";
import { DataControls } from "./data-controls";
import { NumberField, SelectField, SettingsSection, TextField } from "./settings-fields";

const frequencyOptions = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every two weeks" },
  { value: "semimonthly", label: "Twice a month" },
  { value: "monthly", label: "Monthly" },
];

export function SettingsPage() {
  const { data, hydrated, updateData, updateSettings } = useFinance();
  const [editing, setEditing] = useState(false);
  const [snapshot, setSnapshot] = useState<typeof data | null>(null);

  if (!hydrated) return <SettingsSkeleton />;

  function updateExpense(id: string, patch: Partial<Expense>) {
    if (!editing) return;
    updateData((current) => ({
      ...current,
      expenses: current.expenses.map((expense) => (expense.id === id ? { ...expense, ...patch } : expense)),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateDebt(id: string, patch: Partial<Debt>) {
    if (!editing) return;
    updateData((current) => ({
      ...current,
      debts: current.debts.map((debt) => (debt.id === id ? { ...debt, ...patch } : debt)),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateSavings(id: string, patch: Partial<SavingsAccount>) {
    if (!editing) return;
    updateData((current) => ({
      ...current,
      savings: current.savings.map((account) => (account.id === id ? { ...account, ...patch } : account)),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateGoal(id: string, patch: Partial<Goal>) {
    if (!editing) return;
    updateData((current) => ({
      ...current,
      goals: current.goals.map((goal) => (goal.id === id ? { ...goal, ...patch } : goal)),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateAsset(id: string, patch: Partial<Asset>) {
    if (!editing) return;
    updateData((current) => ({
      ...current,
      assets: (current.assets ?? []).map((asset) => (asset.id === id ? { ...asset, ...patch } : asset)),
      updatedAt: new Date().toISOString(),
    }));
  }

  const houseGoal = data.goals.find((goal) => goal.type === "house");
  function beginEditing() {
    setSnapshot(data);
    setEditing(true);
  }
  function cancelEditing() {
    if (snapshot) updateData(snapshot);
    setSnapshot(null);
    setEditing(false);
  }
  function saveEditing() {
    setSnapshot(null);
    setEditing(false);
  }
  return (
    <div className="space-y-8 pb-8">
      <PageHeader
        eyebrow="Plan settings"
        title="Make the path yours."
        description={editing ? "You are editing the plan. Save when every number is correct, or cancel to restore the previous version." : "Review the numbers behind every recommendation. Press Edit settings before changing anything."}
        actions={<button type="button" onClick={beginEditing} disabled={editing} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-default disabled:opacity-50"><Pencil className="size-4" /> Edit settings</button>}
      />

      <fieldset disabled={!editing} className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(330px,0.8fr)] xl:items-start">
        <div className="space-y-6">
          <SettingsSection
            title="Income & schedule"
            description="The rhythm Saru uses to plan each check."
            icon={<CalendarClock className="size-5" />}
          >
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <NumberField label="Paycheck amount" prefix="$" value={data.settings.paycheckAmount} onChange={(paycheckAmount) => updateSettings({ paycheckAmount })} />
              <SelectField label="Pay frequency" value={data.settings.payFrequency} options={frequencyOptions} onChange={(payFrequency) => updateSettings({ payFrequency: payFrequency as PayFrequency })} />
              <TextField label="Next payday" type="date" value={data.settings.nextPaydayDate} onChange={(nextPaydayDate) => updateSettings({ nextPaydayDate })} />
              <NumberField label="Minimum checking buffer" prefix="$" value={data.settings.minimumCheckingBuffer} help="Held back before debt or house transfers." onChange={(minimumCheckingBuffer) => updateSettings({ minimumCheckingBuffer })} />
            </div>
          </SettingsSection>

          <SettingsSection
            title="Monthly expenses"
            description="Edit every recurring commitment and its typical due date."
            icon={<ReceiptText className="size-5" />}
          >
            <div className="space-y-3">
              {data.expenses.length ? data.expenses.map((expense) => (
                <motion.div layout key={expense.id} className="grid gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/60 p-4 sm:grid-cols-[minmax(150px,1.25fr)_minmax(120px,.7fr)_minmax(110px,.7fr)_90px] sm:items-end dark:border-white/[0.08] dark:bg-white/[0.025]">
                  <TextField label="Expense" value={expense.name} onChange={(name) => updateExpense(expense.id, { name })} />
                  <NumberField label="Amount" prefix="$" value={expense.amount} onChange={(amount) => updateExpense(expense.id, { amount })} />
                  <SelectField label="Frequency" value={expense.frequency} options={frequencyOptions} onChange={(frequency) => updateExpense(expense.id, { frequency: frequency as Expense["frequency"] })} />
                  <NumberField label="Due day" value={expense.dueDay ?? 1} min={1} max={31} step="1" onChange={(dueDay) => updateExpense(expense.id, { dueDay })} />
                </motion.div>
              )) : <EmptyRow message="No expenses yet. Import or reset demo data to restore the sample plan." />}
            </div>
          </SettingsSection>

          <SettingsSection
            title="Debt details"
            description="Balances, rates, and minimums shape your payoff pace."
            icon={<CreditCard className="size-5" />}
          >
            <div className="space-y-3">
              {data.debts.length ? data.debts.map((debt) => (
                <div key={debt.id} className="rounded-2xl border border-stone-200/80 bg-stone-50/60 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]">
                  <TextField label="Debt name" value={debt.name} onChange={(name) => updateDebt(debt.id, { name })} />
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <NumberField label="Balance" prefix="$" value={debt.balance} onChange={(balance) => updateDebt(debt.id, { balance })} />
                    <NumberField label="Interest rate" suffix="% APR" value={debt.interestRate} onChange={(interestRate) => updateDebt(debt.id, { interestRate })} />
                    <NumberField label="Minimum payment" prefix="$" value={debt.minimumPayment} onChange={(minimumPayment) => updateDebt(debt.id, { minimumPayment })} />
                  </div>
                </div>
              )) : <EmptyRow message="No debts are currently being tracked." />}
            </div>
          </SettingsSection>

          <SettingsSection
            title="Savings & balances"
            description="Your checking account is the starting point for every paycheck calculation."
            icon={<WalletCards className="size-5" />}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {data.savings.length ? data.savings.map((account) => (
                <div key={account.id} className="rounded-2xl border border-stone-200/80 bg-stone-50/60 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]">
                  <TextField label="Account name" value={account.name} onChange={(name) => updateSavings(account.id, { name })} />
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <NumberField label="Balance" prefix="$" value={account.balance} onChange={(balance) => updateSavings(account.id, { balance })} />
                    <NumberField label="Target" prefix="$" value={account.targetAmount ?? 0} onChange={(targetAmount) => updateSavings(account.id, { targetAmount })} />
                  </div>
                </div>
              )) : <EmptyRow message="No savings accounts are currently tracked." />}
            </div>
          </SettingsSection>

          <SettingsSection
            title="Assets"
            description="Manual resale values are included in your net worth. Update vehicles as their value changes."
            icon={<CarFront className="size-5" />}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {(data.assets ?? []).length ? (data.assets ?? []).map((asset) => (
                <div key={asset.id} className="rounded-2xl border border-stone-200/80 bg-stone-50/60 p-4 dark:border-white/[0.08] dark:bg-white/[0.025]">
                  <TextField label="Asset name" value={asset.name} onChange={(name) => updateAsset(asset.id, { name })} />
                  <div className="mt-3"><NumberField label="Current value" prefix="$" value={asset.value} onChange={(value) => updateAsset(asset.id, { value })} /></div>
                </div>
              )) : <EmptyRow message="No assets are currently tracked." />}
            </div>
          </SettingsSection>

          {houseGoal ? (
            <SettingsSection
              title="First-home goal"
              description="The destination this roadmap is designed around."
              icon={<Landmark className="size-5" />}
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <NumberField label="House price goal" prefix="$" value={houseGoal.housePrice ?? 0} onChange={(housePrice) => updateGoal(houseGoal.id, { housePrice })} />
                <NumberField label="House-fund target" prefix="$" value={houseGoal.targetAmount} onChange={(targetAmount) => updateGoal(houseGoal.id, { targetAmount })} />
                <TextField label="Target purchase date" type="date" value={houseGoal.targetDate} onChange={(targetDate) => updateGoal(houseGoal.id, { targetDate })} />
              </div>
            </SettingsSection>
          ) : null}

          <SettingsSection
            title="Planning rules"
            description="Protect the habit first, then direct every safe dollar to the active mission."
            icon={<ShieldCheck className="size-5" />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label="Emergency-fund target" prefix="$" value={data.settings.emergencyFundTarget} onChange={(emergencyFundTarget) => updateSettings({ emergencyFundTarget })} />
              <NumberField label="House contribution during Debt Attack" prefix="$" value={data.settings.houseContributionDuringDebt} help="Default is $0. Keep the house locked until card debt is gone." onChange={(houseContributionDuringDebt) => updateSettings({ houseContributionDuringDebt })} />
            </div>
            <p className="mt-4 rounded-xl bg-amber-50/70 px-3.5 py-3 text-xs leading-5 text-amber-900 dark:bg-amber-400/[0.08] dark:text-amber-200">
              Rent, groceries, car costs, insurance, Nepal transfer, normal spending, and required obligations stay stable until you edit them above. Only the debt, house, emergency, and buffer amounts flex with the plan.
            </p>
          </SettingsSection>
        </div>

        <div className="space-y-6 xl:sticky xl:top-8">
          <SettingsSection
            title="Paycheck priorities"
            description="Saru follows this safety order on every payday."
            icon={<ListOrdered className="size-5" />}
          >
            <ol className="space-y-2">
              {["Fixed obligations", "Normal spending buffer", "Emergency-fund target", "Credit-card debt attack", "House savings after debt-free", "Remaining checking buffer"].map((label, index) => (
                <li key={label} className="flex items-center gap-3 rounded-xl bg-stone-50 px-3.5 py-3 text-sm dark:bg-white/[0.035]">
                  <span className="grid size-6 place-items-center rounded-full bg-amber-100 text-xs font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">{index + 1}</span>
                  <span className="font-medium text-stone-700 dark:text-stone-200">{label}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-xl bg-amber-50/70 px-3.5 py-3 text-xs leading-5 text-amber-900 dark:bg-amber-400/[0.08] dark:text-amber-200">
              Fixed obligations stay stable. Only the active mission—Debt Attack or House Build—changes the flexible allocation.
            </p>
          </SettingsSection>

          <SettingsSection
            title="Data & privacy"
            description="Your information remains in this browser."
            icon={<Database className="size-5" />}
          >
            <DataControls />
            <div className="mt-5 flex items-start gap-3 border-t border-stone-100 pt-5 text-xs leading-5 text-stone-500 dark:border-white/[0.07] dark:text-stone-400">
              <Landmark className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
              Saru has no account, bank connection, analytics service, or remote database. Clearing your browser storage removes the saved profile from this device.
            </div>
          </SettingsSection>
        </div>
      </fieldset>
      {editing ? <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-amber-300/40 bg-stone-900/95 p-3 shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-4"><p className="text-sm text-stone-300">Changes are not final until you save them.</p><div className="flex gap-2"><button type="button" onClick={cancelEditing} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-stone-200 hover:bg-white/[0.06]"><X className="size-4" /> Cancel</button><button type="button" onClick={saveEditing} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"><Check className="size-4" /> Save settings</button></div></div> : null}
    </div>
  );
}

function EmptyRow({ message }: { message: string }) {
  return <div className="rounded-2xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500 dark:border-white/15 dark:text-stone-400">{message}</div>;
}

function SettingsSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-label="Loading settings">
      <div className="h-24 rounded-2xl bg-stone-200/70 dark:bg-white/[0.07]" />
      <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-6">
          {[140, 360, 280].map((height, index) => <div key={index} className="rounded-[20px] bg-stone-200/70 dark:bg-white/[0.07]" style={{ height }} />)}
        </div>
        <div className="h-[520px] rounded-[20px] bg-stone-200/70 dark:bg-white/[0.07]" />
      </div>
    </div>
  );
}
