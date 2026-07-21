export interface MoneyFormatOptions {
  currency?: string;
  locale?: string;
  compact?: boolean;
  maximumFractionDigits?: number;
  signDisplay?: Intl.NumberFormatOptions["signDisplay"];
}

export function formatMoney(
  value: number,
  options: MoneyFormatOptions = {},
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(options.locale ?? "en-US", {
    style: "currency",
    currency: options.currency ?? "USD",
    notation: options.compact ? "compact" : "standard",
    maximumFractionDigits:
      options.maximumFractionDigits ?? (Number.isInteger(safeValue) ? 0 : 2),
    signDisplay: options.signDisplay,
  }).format(safeValue);
}

export const formatCurrency = formatMoney;

export function formatDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
  locale = "en-US",
): string {
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00.000Z`)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: options.timeZone ?? "UTC",
  }).format(date);
}

export function formatShortDate(value: string | Date, locale = "en-US"): string {
  return formatDate(value, { month: "short", day: "numeric" }, locale);
}

export function formatPercent(value: number, fractionDigits = 0): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safeValue);
}

export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(
    Number.isFinite(value) ? value : 0,
  );
}
