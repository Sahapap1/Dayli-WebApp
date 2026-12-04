import { useCallback, useEffect, useState } from "react";
import {
  deleteTransaction,
  fetchTransactions,
  updateTransaction,
} from "../lib/transactions";
import type {
  TransactionRecord,
  UpdateTransactionInput,
} from "../types/transaction";

function sortTransactions(list: TransactionRecord[]): TransactionRecord[] {
  return [...list].sort((a, b) => {
    const dateDiff = b.transaction_date.localeCompare(a.transaction_date);
    if (dateDiff !== 0) return dateDiff;
    return b.created_at.localeCompare(a.created_at);
  });
}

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

  const update = useCallback(
    async (
      id: string,
      input: UpdateTransactionInput,
    ): Promise<TransactionRecord | null> => {
      setErrorMessage(null);
      try {
        const updated = await updateTransaction(id, input);
        setTransactions((prev) =>
          sortTransactions(
            prev.map((item) => (item.id === id ? updated : item)),
          ),
        );
        return updated;
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถแก้ไขรายการได้",
        );
        return null;
      }
    },
    [],
  );

  return {
    transactions,
    loading,
    errorMessage,
    reload,
    remove,
    update,
  };
}
