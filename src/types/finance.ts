export type TransactionType = 'income' | 'expense';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  currency: string;
  monthlyIncome: number;
  monthlyBudget: number;
  savingsTarget: number;
  financialGoalsSummary: string;
  customCategories: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  category: string;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
  createdAt: string;
}

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>;

export interface CategoryBudget {
  id: string;
  category: string;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  createdAt: string;
}

export type SavingsGoalInput = Omit<SavingsGoal, 'id' | 'createdAt'>;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type DateFilterPreset = 'this_month' | 'last_month' | 'last_3_months' | 'custom';
