import Link from "next/link";
import { ArrowRight, Map } from "lucide-react";

export function RoadmapLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl animate-pulse space-y-6" aria-busy="true">
      <span className="sr-only">Loading your financial roadmap</span>
      <div className="h-[360px] rounded-[28px] bg-[#EAE6DF] dark:bg-white/6" />
      <div className="rounded-[28px] border border-[#EAE6DF] bg-white p-6 dark:border-white/8 dark:bg-[#1B1A18]">
        <div className="h-5 w-36 rounded-full bg-[#EAE6DF] dark:bg-white/7" />
        <div className="mt-4 h-8 w-72 max-w-full rounded-xl bg-[#EAE6DF] dark:bg-white/7" />
        <div className="mt-10 space-y-6">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-start gap-4">
              <div className="h-11 w-11 shrink-0 rounded-full bg-[#EAE6DF] dark:bg-white/7" />
              <div className="h-28 flex-1 rounded-[20px] bg-[#F0EDE8] dark:bg-white/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RoadmapEmpty() {
  return (
    <section className="mx-auto flex min-h-[430px] max-w-2xl flex-col items-center justify-center rounded-[28px] border border-[#E7E2DA] bg-white px-6 py-12 text-center shadow-[0_14px_45px_rgba(55,47,39,0.05)] dark:border-white/8 dark:bg-[#1B1A18]">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8E3CC] text-[#C66718] dark:bg-[#51351F] dark:text-[#F0A660]">
        <Map aria-hidden="true" className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-[-0.025em] text-[#27231F] dark:text-[#F3EFEA]">
        Your path is ready to take shape
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#716B64] dark:text-[#AAA39B]">
        Add your savings goal and current balances to reveal your personalized
        paycheck-by-paycheck journey to the front door.
      </p>
      <Link
        href="/settings"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#E67E22] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(198,103,25,0.2)] transition hover:-translate-y-0.5 hover:bg-[#D56F18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E67E22]"
      >
        Complete your settings
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </section>
  );
}
