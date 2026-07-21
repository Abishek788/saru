import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";

import { FinanceProvider, FINANCE_STORAGE_KEY, useFinance } from "@/context/finance-context";

function Probe() {
  const { data, hydrated, updateSettings } = useFinance();
  return (
    <div>
      <output data-testid="hydrated">{String(hydrated)}</output>
      <output data-testid="paycheck">{data.settings.paycheckAmount}</output>
      <button type="button" onClick={() => updateSettings({ paycheckAmount: 3_000 })}>
        update
      </button>
    </div>
  );
}

describe("FinanceProvider LocalStorage persistence", () => {
  beforeEach(() => window.localStorage.clear());

  it("saves updates and restores them on the next mount", async () => {
    const first = render(<FinanceProvider><Probe /></FinanceProvider>);
    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("true"));
    await act(async () => screen.getByRole("button", { name: "update" }).click());
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem(FINANCE_STORAGE_KEY)!).settings.paycheckAmount).toBe(3_000));
    first.unmount();

    render(<FinanceProvider><Probe /></FinanceProvider>);
    await waitFor(() => expect(screen.getByTestId("paycheck")).toHaveTextContent("3000"));
  });
});
