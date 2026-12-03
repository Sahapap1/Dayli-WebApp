import { useCallback, useEffect, useState } from "react";
import {
  deleteMonthlyBudgets,
  fetchMonthlyBudgets,
  getMonthRange,
  upsertDailyBudgets,
} from "../lib/budgets";
import { useAuth } from "./useAuth";

export function useDailyBudgets(
  year: number,
  monthIndex: number,
  category: string,
) {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const queryKey = `${userId}:${year}-${monthIndex}:${category}`;

  const [state, setState] = useState<{
    key: string;
    budgetByDate: Record<string, number>;
    errorMessage: string | null;
  }>({
    key: "",
    budgetByDate: {},
    errorMessage: null,
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    fetchMonthlyBudgets(year, monthIndex, category)
      .then((rows) => {
        if (!active) return;
        const map: Record<string, number> = {};
        for (const row of rows) {
          map[row.budget_date] = row.amount;
        }
        setState({
          key: queryKey,
          budgetByDate: map,
          errorMessage: null,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState({
          key: queryKey,
          budgetByDate: {},
          errorMessage:
            err instanceof Error ? err.message : "ไม่สามารถโหลดแผนงบประมาณได้",
        });
      });

    return () => {
      active = false;
    };
  }, [userId, year, monthIndex, category, queryKey]);

  const loading = Boolean(userId) && state.key !== queryKey;
  const budgetByDate = state.key === queryKey ? state.budgetByDate : {};
  const errorMessage = state.key === queryKey ? state.errorMessage : null;

  const reload = useCallback(async () => {
    if (!userId) return;
    try {
      const rows = await fetchMonthlyBudgets(year, monthIndex, category);
      const map: Record<string, number> = {};
      for (const row of rows) {
        map[row.budget_date] = row.amount;
      }
      setState({
        key: queryKey,
        budgetByDate: map,
        errorMessage: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        key: queryKey,
        errorMessage:
          err instanceof Error ? err.message : "ไม่สามารถโหลดแผนงบประมาณได้",
      }));
    }
  }, [userId, year, monthIndex, category, queryKey]);

  const applyToAllDays = useCallback(
    async (dailyAmount: number): Promise<boolean> => {
      if (!user) return false;
      const { daysInMonth } = getMonthRange(year, monthIndex);
      const monthStr = String(monthIndex + 1).padStart(2, "0");

      const entries: Array<{
        budget_date: string;
        category: string;
        amount: number;
      }> = [];
      const nextMap: Record<string, number> = {};

      for (let day = 1; day <= daysInMonth; day += 1) {
        const dateStr = `${year}-${monthStr}-${String(day).padStart(2, "0")}`;
        entries.push({
          budget_date: dateStr,
          category,
          amount: dailyAmount,
        });
        nextMap[dateStr] = dailyAmount;
      }

      setSaving(true);
      try {
        await upsertDailyBudgets(user.id, entries);
        setState({
          key: queryKey,
          budgetByDate: nextMap,
          errorMessage: null,
        });
        return true;
      } catch (err) {
        setState((prev) => ({
          ...prev,
          key: queryKey,
          errorMessage:
            err instanceof Error
              ? err.message
              : "ไม่สามารถบันทึกแผนงบประมาณได้",
        }));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, year, monthIndex, category, queryKey],
  );

  const updateDayBudget = useCallback(
    async (dateStr: string, amount: number): Promise<boolean> => {
      if (!user) return false;
      setSaving(true);

      try {
        await upsertDailyBudgets(user.id, [
          {
            budget_date: dateStr,
            category,
            amount,
          },
        ]);
        setState((prev) => ({
          key: queryKey,
          budgetByDate: {
            ...(prev.key === queryKey ? prev.budgetByDate : {}),
            [dateStr]: amount,
          },
          errorMessage: null,
        }));
        return true;
      } catch (err) {
        setState((prev) => ({
          ...prev,
          key: queryKey,
          errorMessage:
            err instanceof Error ? err.message : "ไม่สามารถอัปเดตงบรายวันได้",
        }));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [user, category, queryKey],
  );

  const clearMonthBudgets = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    try {
      await deleteMonthlyBudgets(year, monthIndex, category);
      setState({
        key: queryKey,
        budgetByDate: {},
        errorMessage: null,
      });
      return true;
    } catch (err) {
      setState((prev) => ({
        ...prev,
        key: queryKey,
        errorMessage:
          err instanceof Error ? err.message : "ไม่สามารถล้างแผนงบประมาณได้",
      }));
      return false;
    } finally {
      setSaving(false);
    }
  }, [year, monthIndex, category, queryKey]);

  return {
    budgetByDate,
    loading,
    saving,
    errorMessage,
    reload,
    applyToAllDays,
    updateDayBudget,
    clearMonthBudgets,
  };
}
