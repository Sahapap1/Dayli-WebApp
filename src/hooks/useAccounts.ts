import { useCallback, useEffect, useState } from "react";
import {
  createAccount,
  createAccountsBatch,
  deleteAccount,
  fetchAccounts,
  updateAccount,
} from "../lib/accounts";
import type {
  AccountRecord,
  CreateAccountInput,
  UpdateAccountInput,
} from "../types/account";

export function useAccounts() {
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchAccounts()
      .then((data) => {
        if (!active) return;
        setAccounts(data);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลบัญชีได้",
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
      const data = await fetchAccounts();
      setAccounts(data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลบัญชีได้",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const create = useCallback(
    async (input: CreateAccountInput): Promise<AccountRecord | null> => {
      setErrorMessage(null);
      try {
        const created = await createAccount(input);
        setAccounts((prev) => [...prev, created]);
        return created;
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถเพิ่มบัญชีได้",
        );
        return null;
      }
    },
    [],
  );

  const createMany = useCallback(
    async (inputs: CreateAccountInput[]): Promise<AccountRecord[] | null> => {
      setErrorMessage(null);
      try {
        const created = await createAccountsBatch(inputs);
        setAccounts((prev) => [...prev, ...created]);
        return created;
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถบันทึกบัญชีเริ่มต้นได้",
        );
        return null;
      }
    },
    [],
  );

  const update = useCallback(
    async (
      id: string,
      input: UpdateAccountInput,
    ): Promise<AccountRecord | null> => {
      setErrorMessage(null);
      try {
        const updated = await updateAccount(id, input);
        setAccounts((prev) =>
          prev.map((item) => (item.id === id ? updated : item)),
        );
        return updated;
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "ไม่สามารถแก้ไขบัญชีได้",
        );
        return null;
      }
    },
    [],
  );

  const remove = useCallback(async (id: string): Promise<boolean> => {
    setErrorMessage(null);
    try {
      await deleteAccount(id);
      setAccounts((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถลบบัญชีได้",
      );
      return false;
    }
  }, []);

  return {
    accounts,
    loading,
    errorMessage,
    reload,
    create,
    createMany,
    update,
    remove,
  };
}
