"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CarFront,
  ChartNoAxesCombined,
  Check,
  CreditCard,
  Landmark,
  Pencil,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  WalletCards,
  X,
} from "lucide-react";
import { useFinance } from "@/context/finance-context";
import { formatCurrency } from "@/lib/format";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionCard } from "@/components/ui/section-card";

const cardMotion = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export function WealthPage() {
  const { data, hydrated, updateData } = useFinance();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const values = useMemo(() => {
    const account = (type: "checking" | "emergency" | "house" | "investment") =>
      data.savings
        .filter((item) => item.type === type)
        .reduce((sum, item) => sum + item.balance, 0);
    const creditCard = data.debts.find((item) => item.type === "creditCard")?.balance ?? 0;
    const carLoan = data.debts.find((item) => item.type === "carLoan")?.balance ?? 0;
    const otherDebt = data.debts
      .filter((item) => item.type !== "creditCard" && item.type !== "carLoan")
      .reduce((sum, item) => sum + item.balance, 0);
    const checking = account("checking");
    const emergency = account("emergency");
    const house = account("house");
    const investments = account("investment");
    const vehicles = (data.assets ?? []).filter((asset) => asset.type === "vehicle").reduce((sum, asset) => sum + asset.value, 0);
    const otherAssets = (data.assets ?? []).filter((asset) => asset.type !== "vehicle").reduce((sum, asset) => sum + asset.value, 0);
    const otherSavings = data.savings
      .filter((item) => item.type === "other")
      .reduce((sum, item) => sum + item.balance, 0);
    const cash = checking + emergency + house + otherSavings;
    const totalDebt = creditCard + carLoan + otherDebt;
    const totalAssets = cash + investments + vehicles + otherAssets;

    return {
      checking,
      emergency,
      house,
      investments,
      vehicles,
      otherAssets,
      cash,
      creditCard,
      carLoan,
      totalDebt,
      totalAssets,
      netWorth: totalAssets - totalDebt,
    };
  }, [data]);

  const houseGoal = data.goals.find((goal) => goal.type === "house");
  const emergencyGoal = data.goals.find((goal) => goal.type === "emergency");
  const safeAssets = Math.max(values.totalAssets, 1);
  const assetShare = Math.max(
    0,
    Math.min(100, (values.totalAssets / Math.max(values.totalAssets + values.totalDebt, 1)) * 100),
  );

  function openEditor() {
    setDraft(Object.fromEntries([
      ...data.savings.map((account) => [account.id, String(account.balance)]),
      ...(data.assets ?? []).map((asset) => [asset.id, String(asset.value)]),
    ]));
    setSaved(false);
    setEditing(true);
  }

  function saveBalances() {
    updateData((current) => ({
      ...current,
      savings: current.savings.map((account) =>
        Object.hasOwn(draft, account.id)
          ? { ...account, balance: Math.max(0, Number(draft[account.id]) || 0) }
          : account,
      ),
      assets: (current.assets ?? []).map((asset) =>
        Object.hasOwn(draft, asset.id)
          ? { ...asset, value: Math.max(0, Number(draft[asset.id]) || 0) }
          : asset,
      ),
      updatedAt: new Date().toISOString(),
    }));
    setSaved(true);
    window.setTimeout(() => setEditing(false), 450);
  }

  if (!hydrated) {
    return <WealthSkeleton />;
  }

  const overviewCards = [
    {
      label: "Cash",
      value: values.cash,
      detail: "Across checking and savings",
      icon: Banknote,
      tone: "amber",
    },
    {
      label: "Emergency fund",
      value: values.emergency,
      detail: emergencyGoal
        ? `${Math.min(100, Math.round((values.emergency / Math.max(emergencyGoal.targetAmount, 1)) * 100))}% of starter target`
        : "Safety reserve",
      icon: ShieldCheck,
      tone: "green",
    },
    {
      label: "House fund",
      value: values.house,
      detail: houseGoal
        ? `${Math.min(100, Math.round((values.house / Math.max(houseGoal.targetAmount, 1)) * 100))}% of goal`
        : "Future home",
      icon: Landmark,
      tone: "gold",
    },
    {
      label: "Investments",
      value: values.investments,
      detail: "Manually tracked",
      icon: ChartNoAxesCombined,
      tone: "charcoal",
    },
    {
      label: "Vehicles",
      value: values.vehicles,
      detail: "Estimated resale value",
      icon: CarFront,
      tone: "gold",
    },
    {
      label: "Car loan",
      value: values.carLoan,
      detail: "Remaining balance",
      icon: CarFront,
      tone: "red",
      debt: true,
    },
    {
      label: "Credit-card debt",
      value: values.creditCard,
      detail: "Your current payoff focus",
      icon: CreditCard,
      tone: "red",
      debt: true,
    },
  ] as const;

  const buckets = [
    {
      label: "Spending",
      amount: values.checking,
      icon: WalletCards,
      color: "#78716c",
      description: "Available in checking",
      progress: 100,
    },
    {
      label: "Emergency",
      amount: values.emergency,
      icon: ShieldCheck,
      color: "#5f8f72",
      description: "Your financial breathing room",
      progress: emergencyGoal ? (values.emergency / Math.max(emergencyGoal.targetAmount, 1)) * 100 : 0,
    },
    {
      label: "House",
      amount: values.house,
      icon: Landmark,
      color: "#e67e22",
      description: "Building the key to your future",
      progress: houseGoal ? (values.house / Math.max(houseGoal.targetAmount, 1)) * 100 : 0,
    },
    {
      label: "Investments",
      amount: values.investments,
      icon: ChartNoAxesCombined,
      color: "#c49a43",
      description: "Long-term growth",
      progress: (values.investments / safeAssets) * 100,
    },
    {
      label: "Debt",
      amount: values.totalDebt,
      icon: CreditCard,
      color: "#a85d57",
      description: "Balance you are steadily releasing",
      progress: 100 - Math.min(100, (values.totalDebt / 29400) * 100),
      debt: true,
    },
  ];

  return (
    <div className="space-y-8 pb-6">
      <PageHeader
        eyebrow="Wealth overview"
        title="See the future taking shape."
        description="A clear view of what you own, what you owe, and the reserves carrying you forward."
        actions={
          <motion.button
            type="button"
            onClick={openEditor}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-amber-300 hover:text-stone-950 dark:border-white/10 dark:bg-white/[0.06] dark:text-stone-200"
          >
            <Pencil className="size-4" aria-hidden="true" />
            Update balances
          </motion.button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <motion.section
          {...cardMotion}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-[22px] bg-stone-900 p-6 text-white shadow-[0_20px_55px_-30px_rgba(41,37,36,0.65)] sm:p-8 dark:bg-stone-950"
        >
          <div className="absolute -right-16 -top-20 size-64 rounded-full bg-amber-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-stone-300">
                <Sparkles className="size-3.5 text-amber-400" aria-hidden="true" />
                Your financial position
              </div>
              <p className="text-sm font-medium text-stone-400">Net worth</p>
              <AnimatedNumber
                value={values.netWorth}
                format={formatCurrency}
                className="mt-1 block text-4xl font-semibold tracking-[-0.04em] sm:text-5xl"
              />
              <div className="mt-5 flex items-center gap-2 text-sm text-stone-300">
                {values.netWorth >= 0 ? (
                  <ArrowUpRight className="size-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="size-4 text-amber-400" aria-hidden="true" />
                )}
                <span>
                  {values.netWorth >= 0
                    ? "Your assets are leading the way."
                    : "Every debt payment improves this number."}
                </span>
              </div>
            </div>

            <div className="relative grid size-36 shrink-0 place-items-center rounded-full sm:size-40">
              <motion.div
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(#e67e22 0 ${assetShare}%, rgba(255,255,255,.12) ${assetShare}% 100%)`,
                }}
              />
              <div className="absolute inset-3 rounded-full bg-stone-900 dark:bg-stone-950" />
              <div className="relative text-center">
                <p className="text-2xl font-semibold">{Math.round(assetShare)}%</p>
                <p className="mt-0.5 text-xs text-stone-400">asset share</p>
              </div>
            </div>
          </div>
        </motion.section>

        <SectionCard className="p-6 sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">Balance picture</p>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Assets compared with obligations</p>
            </div>
            <Landmark className="size-5 text-amber-600" aria-hidden="true" />
          </div>
          <div className="space-y-5">
            <BalanceBar
              label="Total assets"
              value={values.totalAssets}
              width={(values.totalAssets / Math.max(values.totalAssets, values.totalDebt, 1)) * 100}
              color="bg-amber-600"
            />
            <BalanceBar
              label="Total debt"
              value={values.totalDebt}
              width={(values.totalDebt / Math.max(values.totalAssets, values.totalDebt, 1)) * 100}
              color="bg-stone-400 dark:bg-stone-500"
            />
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-stone-100 pt-5 dark:border-white/[0.07]">
            <div>
              <p className="text-xs text-stone-500">Cash</p>
              <p className="mt-1 text-base font-semibold text-stone-900 dark:text-white">{formatCurrency(values.cash)}</p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Invested</p>
              <p className="mt-1 text-base font-semibold text-stone-900 dark:text-white">{formatCurrency(values.investments)}</p>
            </div>
          </div>
        </SectionCard>
      </div>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">Financial overview</h2>
            <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">The numbers that shape your path.</p>
          </div>
          <p className="hidden text-xs font-medium text-stone-400 sm:block">Updated manually</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {overviewCards.map((card, index) => (
            <OverviewCard key={card.label} {...card} index={index} />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">Your Money Buckets</h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Every dollar has a role in the life you are building.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {buckets.map((bucket, index) => {
            const Icon = bucket.icon;
            return (
              <motion.div
                key={bucket.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * index, duration: 0.35 }}
                whileHover={{ y: -3 }}
                className="rounded-[18px] border border-stone-200/80 bg-white p-5 shadow-[0_12px_32px_-24px_rgba(41,37,36,0.38)] dark:border-white/[0.08] dark:bg-white/[0.045]"
              >
                <div className="mb-5 grid size-10 place-items-center rounded-xl" style={{ backgroundColor: `${bucket.color}16`, color: bucket.color }}>
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400">{bucket.label}</p>
                <p className="mt-1 text-xl font-semibold tracking-tight text-stone-950 dark:text-white">
                  {bucket.debt ? "−" : ""}{formatCurrency(bucket.amount)}
                </p>
                <ProgressBar value={Math.max(2, Math.min(100, bucket.progress))} className="mt-4" />
                <p className="mt-3 text-xs leading-5 text-stone-500 dark:text-stone-400">{bucket.description}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {editing ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-stone-950/35 p-0 backdrop-blur-sm sm:place-items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="balance-editor-title">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16 }}
            className="w-full max-w-lg rounded-t-[24px] bg-white p-6 shadow-2xl sm:rounded-[24px] dark:bg-stone-900"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-400">Manual balances</p>
                <h2 id="balance-editor-title" className="mt-2 text-2xl font-semibold tracking-tight text-stone-950 dark:text-white">Keep your picture current</h2>
                <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">Saru never connects to your bank. You stay in control of every number.</p>
              </div>
              <button type="button" onClick={() => setEditing(false)} className="grid size-9 shrink-0 place-items-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-white/10 dark:hover:text-white" aria-label="Close balance editor">
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[...data.savings.map((account) => ({ id: account.id, name: account.name, value: account.balance })), ...(data.assets ?? []).map((asset) => ({ id: asset.id, name: asset.name, value: asset.value }))].map((account) => (
                <label key={account.id} className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  {account.name}
                  <div className="mt-2 flex h-12 items-center rounded-xl border border-stone-200 bg-stone-50 px-3 transition focus-within:border-amber-500 focus-within:ring-4 focus-within:ring-amber-500/10 dark:border-white/10 dark:bg-white/[0.04]">
                    <span className="mr-2 text-stone-400">$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={draft[account.id] ?? "0"}
                      onChange={(event) => setDraft((current) => ({ ...current, [account.id]: event.target.value }))}
                      className="min-w-0 flex-1 bg-transparent text-base font-medium text-stone-950 outline-none dark:text-white"
                    />
                  </div>
                </label>
              ))}
            </div>
            <motion.button
              type="button"
              onClick={saveBalances}
              whileTap={{ scale: 0.985 }}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(217,119,6,0.7)] transition hover:bg-amber-700 focus:outline-none focus:ring-4 focus:ring-amber-500/20"
            >
              {saved ? <Check className="size-4" aria-hidden="true" /> : <PiggyBank className="size-4" aria-hidden="true" />}
              {saved ? "Balances updated" : "Save balances"}
            </motion.button>
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}

function BalanceBar({ label, value, width, color }: { label: string; value: number; width: number; color: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4 text-sm">
        <span className="font-medium text-stone-600 dark:text-stone-300">{label}</span>
        <span className="font-semibold text-stone-950 dark:text-white">{formatCurrency(value)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.08]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(3, width)}%` }}
          transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
}

function OverviewCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  debt = false,
  index,
}: {
  label: string;
  value: number;
  detail: string;
  icon: React.ElementType;
  tone: string;
  debt?: boolean;
  index: number;
}) {
  const toneClasses: Record<string, string> = {
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400",
    gold: "bg-yellow-50 text-yellow-700 dark:bg-yellow-400/10 dark:text-yellow-400",
    green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400",
    charcoal: "bg-stone-100 text-stone-700 dark:bg-white/[0.08] dark:text-stone-300",
    red: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-400",
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35 }}
      whileHover={{ y: -2 }}
      className="rounded-[18px] border border-stone-200/80 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(41,37,36,0.38)] dark:border-white/[0.08] dark:bg-white/[0.045]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-stone-500 dark:text-stone-400">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-stone-950 dark:text-white">
            {debt ? "−" : ""}<AnimatedNumber value={value} format={formatCurrency} />
          </p>
        </div>
        <div className={`grid size-10 place-items-center rounded-xl ${toneClasses[tone]}`}>
          <Icon className="size-5" aria-hidden="true" />
        </div>
      </div>
      <p className="mt-4 text-xs leading-5 text-stone-500 dark:text-stone-400">{detail}</p>
    </motion.article>
  );
}

function WealthSkeleton() {
  return (
    <div className="animate-pulse space-y-8" aria-label="Loading wealth overview">
      <div className="h-24 rounded-2xl bg-stone-200/70 dark:bg-white/[0.07]" />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-72 rounded-[22px] bg-stone-200/70 dark:bg-white/[0.07]" />
        <div className="h-72 rounded-[22px] bg-stone-200/70 dark:bg-white/[0.07]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => <div key={item} className="h-36 rounded-[18px] bg-stone-200/70 dark:bg-white/[0.07]" />)}
      </div>
    </div>
  );
}
