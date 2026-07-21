import type { ReactNode } from "react";

export function SettingsSection({
  title,
  description,
  icon,
  children,
  action,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-stone-200/80 bg-white shadow-[0_14px_40px_-30px_rgba(41,37,36,0.42)] dark:border-white/[0.08] dark:bg-white/[0.045]">
      <div className="flex flex-col gap-4 border-b border-stone-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-white/[0.07]">
        <div className="flex items-start gap-3.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400">
            {icon}
          </div>
          <div>
            <h2 className="font-semibold text-stone-950 dark:text-white">{title}</h2>
            <p className="mt-1 text-sm leading-5 text-stone-500 dark:text-stone-400">{description}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  min = 0,
  max,
  step = "0.01",
  help,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: string;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
      <div className="mt-2 flex h-11 items-center rounded-xl border border-stone-200 bg-stone-50 px-3 transition focus-within:border-amber-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10 dark:border-white/10 dark:bg-white/[0.035] dark:focus-within:bg-white/[0.06]">
        {prefix ? <span className="mr-2 text-sm text-stone-400">{prefix}</span> : null}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (!Number.isFinite(next)) return;
            onChange(Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min, next)));
          }}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-stone-950 outline-none dark:text-white"
        />
        {suffix ? <span className="ml-2 text-xs font-medium text-stone-400">{suffix}</span> : null}
      </div>
      {help ? <span className="mt-1.5 block text-xs leading-5 text-stone-400">{help}</span> : null}
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "date";
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-950 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10 dark:border-white/10 dark:bg-white/[0.035] dark:text-white dark:focus:bg-white/[0.06]"
      />
    </label>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-950 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-4 focus:ring-amber-500/10 dark:border-white/10 dark:bg-stone-900 dark:text-white dark:[color-scheme:dark] dark:focus:bg-stone-900"
      >
        {options.map((option) => (
          <option className="bg-stone-900 text-white" key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
