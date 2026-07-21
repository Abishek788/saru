import { CalendarDays, CheckCircle2, Clock3, Landmark, ReceiptText } from "lucide-react";
import type { PaycheckRecord } from "@/types/finance";
import { formatCurrency, formatDate } from "@/lib/format";

export function PaycheckHistory({ records }: { records: PaycheckRecord[] }) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-stone-950 dark:text-white">Paycheck history</h2>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">A record of the choices moving your life forward.</p>
        </div>
        {records.length ? <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-500 dark:bg-white/[0.07] dark:text-stone-400">{records.length} completed</span> : null}
      </div>

      {records.length ? (
        <div className="overflow-hidden rounded-[20px] border border-stone-200/80 bg-white shadow-[0_14px_40px_-30px_rgba(41,37,36,0.38)] dark:border-white/[0.08] dark:bg-white/[0.045]">
          <div className="hidden grid-cols-[1.2fr_.8fr_.8fr_.8fr_80px] gap-4 border-b border-stone-100 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-stone-400 sm:grid dark:border-white/[0.07]">
            <span>Payday</span><span>Paycheck</span><span>Debt paid</span><span>Checking end</span><span>Progress</span>
          </div>
          <div className="divide-y divide-stone-100 dark:divide-white/[0.07]">
            {records.slice(0, 10).map((record) => {
              const debt = record.debtPayment;
              return (
                <div key={record.id} className="grid gap-3 px-5 py-4 transition hover:bg-stone-50/70 sm:grid-cols-[1.2fr_.8fr_.8fr_.8fr_80px] sm:items-center sm:gap-4 dark:hover:bg-white/[0.025]">
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400"><CheckCircle2 className="size-4.5" /></div>
                    <div><p className="text-sm font-semibold text-stone-900 dark:text-white">{formatDate(record.date)}</p><p className="text-xs text-stone-400">Completed</p></div>
                  </div>
                  <HistoryMetric icon={ReceiptText} label="Paycheck" value={formatCurrency(record.amount)} />
                  <HistoryMetric icon={CheckCircle2} label="Debt paid" value={formatCurrency(debt)} />
                  <HistoryMetric icon={Landmark} label="Checking end" value={formatCurrency(record.endingCheckingBalance)} />
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400"><Clock3 className="size-3.5" />+{record.daysCloser}d</div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-[20px] border border-dashed border-stone-300 bg-white/50 px-6 py-12 text-center dark:border-white/15 dark:bg-white/[0.02]">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400"><CalendarDays className="size-5" /></div>
          <h3 className="mt-4 font-semibold text-stone-900 dark:text-white">Your first win starts here</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-500 dark:text-stone-400">Complete this paycheck and Saru will begin building your progress history.</p>
        </div>
      )}
    </section>
  );
}

function HistoryMetric({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400 sm:hidden"><Icon className="size-3" />{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-stone-700 sm:mt-0 dark:text-stone-200">{value}</p>
    </div>
  );
}
