import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  addSavingsGoal,
  addTransaction,
  deleteCategoryBudget,
  deleteSavingsGoal,
  deleteTransaction,
  subscribeCategoryBudgets,
  subscribeSavingsGoals,
  subscribeTransactions,
  updateSavingsGoal,
  updateTransaction,
  upsertCategoryBudget,
} from '@/services/financeService';
import type {
  CategoryBudget,
  SavingsGoal,
  SavingsGoalInput,
  Transaction,
  TransactionInput,
} from '@/types/finance';

interface FinanceContextValue {
  transactions: Transaction[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  loading: boolean;
  error: string | null;
  createTransaction: (input: TransactionInput) => Promise<void>;
  editTransaction: (id: string, input: Partial<TransactionInput>) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
  saveCategoryBudget: (category: string, limit: number) => Promise<void>;
  removeCategoryBudget: (id: string) => Promise<void>;
  createSavingsGoal: (input: SavingsGoalInput) => Promise<void>;
  editSavingsGoal: (id: string, updates: Partial<SavingsGoalInput>) => Promise<void>;
  removeSavingsGoal: (id: string) => Promise<void>;
}

const FinanceContext = React.createContext<FinanceContextValue | undefined>(
  undefined
);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user, isConfigured } = useAuth();
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categoryBudgets, setCategoryBudgets] = React.useState<CategoryBudget[]>([]);
  const [savingsGoals, setSavingsGoals] = React.useState<SavingsGoal[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user || !isConfigured) {
      setTransactions([]);
      setCategoryBudgets([]);
      setSavingsGoals([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) {
        setLoading(false);
      }
    };

    const unsubTx = subscribeTransactions(
      user.uid,
      (items) => {
        setTransactions(items);
        markLoaded();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubBudgets = subscribeCategoryBudgets(
      user.uid,
      (items) => {
        setCategoryBudgets(items);
        markLoaded();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubGoals = subscribeSavingsGoals(
      user.uid,
      (items) => {
        setSavingsGoals(items);
        markLoaded();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      unsubTx();
      unsubBudgets();
      unsubGoals();
    };
  }, [user, isConfigured]);

  const createTransaction = async (input: TransactionInput) => {
    if (!user) throw new Error('Not authenticated');
    await addTransaction(user.uid, input);
  };

  const editTransaction = async (
    id: string,
    input: Partial<TransactionInput>
  ) => {
    if (!user) throw new Error('Not authenticated');
    await updateTransaction(user.uid, id, input);
  };

  const removeTransaction = async (id: string) => {
    if (!user) throw new Error('Not authenticated');
    await deleteTransaction(user.uid, id);
  };

  const saveCategoryBudget = async (category: string, limit: number) => {
    if (!user) throw new Error('Not authenticated');
    await upsertCategoryBudget(user.uid, category, limit);
  };

  const removeCategoryBudget = async (id: string) => {
    if (!user) throw new Error('Not authenticated');
    await deleteCategoryBudget(user.uid, id);
  };

  const createSavingsGoal = async (input: SavingsGoalInput) => {
    if (!user) throw new Error('Not authenticated');
    await addSavingsGoal(user.uid, input);
  };

  const editSavingsGoal = async (
    id: string,
    updates: Partial<SavingsGoalInput>
  ) => {
    if (!user) throw new Error('Not authenticated');
    await updateSavingsGoal(user.uid, id, updates);
  };

  const removeSavingsGoal = async (id: string) => {
    if (!user) throw new Error('Not authenticated');
    await deleteSavingsGoal(user.uid, id);
  };

  return (
    <FinanceContext.Provider
      value={{
        transactions,
        categoryBudgets,
        savingsGoals,
        loading,
        error,
        createTransaction,
        editTransaction,
        removeTransaction,
        saveCategoryBudget,
        removeCategoryBudget,
        createSavingsGoal,
        editSavingsGoal,
        removeSavingsGoal,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = React.useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used inside a FinanceProvider.');
  }
  return ctx;
}
