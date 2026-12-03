import { useCallback, useEffect, useState } from "react";
import { deleteTransaction, fetchTransactions } from "../lib/transactions";
import type { TransactionRecord } from "../types/transaction";

export function useTransactions() {
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchTransactions()
      .then((data) => {
        if (!active) return;
        setTransactions(data);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลได้",
        );
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchTransactions();
      setTransactions(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลได้",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    setErrorMessage(null);
    try {
      await deleteTransaction(id);
      setTransactions((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถลบรายการได้",
      );
    }
  }, []);

  return {
    transactions,
    loading,
    errorMessage,
    reload,
    remove,
  };
}
