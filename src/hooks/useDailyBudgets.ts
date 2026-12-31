import { useCallback, useEffect, useState } from "react";
import {
  deleteMonthlyBudgets,
  fetchMonthlyBudgets,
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

  const applyToDates = useCallback(
    async (dates: string[], dailyAmount: number): Promise<boolean> => {
      if (!user) return false;
      const applied = Object.fromEntries(
        dates.map((dateStr) => [dateStr, dailyAmount]),
      );

      setSaving(true);
      try {
        await upsertDailyBudgets(
          user.id,
          dates.map((dateStr) => ({
            budget_date: dateStr,
            category,
            amount: dailyAmount,
          })),
        );
        setState((prev) => ({
          key: queryKey,
          budgetByDate: {
            ...(prev.key === queryKey ? prev.budgetByDate : {}),
            ...applied,
          },
          errorMessage: null,
        }));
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
    [user, category, queryKey],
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
    applyToDates,
    updateDayBudget,
    clearMonthBudgets,
  };
}
