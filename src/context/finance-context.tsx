"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createDemoData, createEmptyData } from "@/lib/demo-data";
import { isFinanceData, parseFinanceData } from "@/lib/finance";
import type { FinanceData, ImportResult, UserSettings } from "@/types/finance";

export const FINANCE_STORAGE_KEY = "paypath:finance-data:v1";

type FinanceDataUpdater = FinanceData | ((current: FinanceData) => FinanceData);
type SettingsUpdate =
  | Partial<UserSettings>
  | ((current: UserSettings) => Partial<UserSettings> | UserSettings);

export interface FinanceContextValue {
  data: FinanceData;
  hydrated: boolean;
  updateData: (updater: FinanceDataUpdater) => void;
  updateSettings: (update: SettingsUpdate) => void;
  resetDemo: () => void;
  clearAll: () => void;
  importData: (json: string) => ImportResult;
  exportData: () => string;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function readStoredData(): FinanceData | null {
  try {
    const stored = window.localStorage.getItem(FINANCE_STORAGE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!isFinanceData(parsed)) return null;
    // Move the original untouched demo snapshot to the July 24 test payday.
    // User-edited profiles and completed histories are left untouched.
    if (
      parsed.paychecks.length === 0 &&
      parsed.settings.nextPaydayDate === "2026-07-17" &&
      parsed.settings.paycheckAmount === 2_600 &&
      parsed.debts.some((debt) => debt.type === "creditCard" && debt.balance === 11_000)
    ) {
      return {
        ...parsed,
        settings: { ...parsed.settings, nextPaydayDate: "2026-07-24", minimumCheckingBuffer: 1_000 },
        assets: parsed.assets ?? [{ id: "asset-vehicle", name: "Tesla Model 3", type: "vehicle", value: 31_000 }],
        expenses: parsed.expenses.map((expense) =>
          expense.category === "family" && expense.name === "Nepal family transfer"
            ? { ...expense, dueDay: 28 }
            : expense,
        ),
      };
    }
    // Raise the untouched demo profile's checking floor to the safer $1,000 default.
    if (
      parsed.settings.minimumCheckingBuffer === 300 &&
      parsed.settings.paycheckAmount === 2_600 &&
      parsed.debts.some((debt) => debt.type === "creditCard" && debt.balance === 11_000)
    ) {
      return {
        ...parsed,
        settings: { ...parsed.settings, minimumCheckingBuffer: 1_000 },
        assets: parsed.assets ?? [{ id: "asset-vehicle", name: "Tesla Model 3", type: "vehicle", value: 31_000 }],
      };
    }
    if (!parsed.assets && parsed.debts.some((debt) => debt.type === "carLoan")) {
      return {
        ...parsed,
        assets: [{ id: "asset-vehicle", name: "Tesla Model 3", type: "vehicle", value: 31_000 }],
      };
    }
    if (!parsed.portfolioTargets) {
      return {
        ...parsed,
        portfolioTargets: [
          { id: "core", label: "Core Investments", description: "S&P 500 and diversified index funds", targetPercent: 75 },
          { id: "stability", label: "Cash / Emergency Stability", description: "Checking and emergency reserves", targetPercent: 15 },
          { id: "growth", label: "Growth / Speculative", description: "Individual stocks and higher-risk ideas", targetPercent: 10 },
        ],
        savings: parsed.savings.map((account) => account.type === "investment" && account.balance === 4_800 ? { ...account, balance: 0 } : account),
      };
    }
    return parsed;
  } catch {
    return null;
  }
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  // A stable demo snapshot is rendered on the server and on the first client pass.
  const [data, setData] = useState<FinanceData>(createDemoData);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const stored = readStoredData();
      if (stored) setData(stored);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // The app remains fully usable when storage is unavailable or full.
    }
  }, [data, hydrated]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== FINANCE_STORAGE_KEY || !event.newValue) return;
      try {
        const next: unknown = JSON.parse(event.newValue);
        if (isFinanceData(next)) setData(next);
      } catch {
        // Ignore malformed writes from another tab.
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const updateData = useCallback((updater: FinanceDataUpdater) => {
    setData((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      return {
        ...next,
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateSettings = useCallback((update: SettingsUpdate) => {
    setData((current) => {
      const patch =
        typeof update === "function" ? update(current.settings) : update;
      return {
        ...current,
        updatedAt: new Date().toISOString(),
        settings: { ...current.settings, ...patch },
      };
    });
  }, []);

  const resetDemo = useCallback(() => setData(createDemoData()), []);
  const clearAll = useCallback(() => setData(createEmptyData()), []);

  const importData = useCallback((json: string): ImportResult => {
    const result = parseFinanceData(json);
    if (result.success) setData(result.data);
    return result;
  }, []);

  const exportData = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const value = useMemo<FinanceContextValue>(
    () => ({
      data,
      hydrated,
      updateData,
      updateSettings,
      resetDemo,
      clearAll,
      importData,
      exportData,
    }),
    [
      data,
      hydrated,
      updateData,
      updateSettings,
      resetDemo,
      clearAll,
      importData,
      exportData,
    ],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance must be used within FinanceProvider.");
  return context;
}
