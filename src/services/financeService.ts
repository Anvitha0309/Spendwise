import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type {
  CategoryBudget,
  SavingsGoal,
  SavingsGoalInput,
  Transaction,
  TransactionInput,
  UserProfile,
} from '@/types/finance';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return db;
}

// ---------- User Profile ----------

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function createUserProfile(
  uid: string,
  profile: UserProfile
): Promise<void> {
  const firestore = requireDb();
  await setDoc(doc(firestore, 'users', uid), profile);
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

// ---------- Transactions ----------

export function subscribeTransactions(
  uid: string,
  onData: (items: Transaction[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const ref = collection(firestore, 'users', uid, 'transactions');

  return onSnapshot(
    ref,
    (snapshot) => {
      const items: Transaction[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Transaction, 'id'>),
      }));
      // Sort client-side by date descending, then createdAt descending
      items.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
      onData(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function addTransaction(
  uid: string,
  input: TransactionInput
): Promise<string> {
  const firestore = requireDb();
  const ref = collection(firestore, 'users', uid, 'transactions');
  const created = await addDoc(ref, {
    ...input,
    amount: Number(input.amount),
    createdAt: new Date().toISOString(),
  });
  return created.id;
}

export async function updateTransaction(
  uid: string,
  id: string,
  input: Partial<TransactionInput>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid, 'transactions', id), {
    ...input,
    ...(input.amount !== undefined ? { amount: Number(input.amount) } : {}),
  });
}

export async function deleteTransaction(
  uid: string,
  id: string
): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'users', uid, 'transactions', id));
}

// ---------- Category Budgets ----------

function categoryToDocId(category: string): string {
  return category.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

export function subscribeCategoryBudgets(
  uid: string,
  onData: (items: CategoryBudget[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const ref = collection(firestore, 'users', uid, 'categoryBudgets');

  return onSnapshot(
    ref,
    (snapshot) => {
      const items: CategoryBudget[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CategoryBudget, 'id'>),
      }));
      items.sort((a, b) => a.category.localeCompare(b.category));
      onData(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function upsertCategoryBudget(
  uid: string,
  category: string,
  limit: number
): Promise<void> {
  const firestore = requireDb();
  const docId = categoryToDocId(category);
  await setDoc(doc(firestore, 'users', uid, 'categoryBudgets', docId), {
    category,
    limit: Number(limit),
  });
}

export async function deleteCategoryBudget(
  uid: string,
  id: string
): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'users', uid, 'categoryBudgets', id));
}

// ---------- Savings Goals ----------

export function subscribeSavingsGoals(
  uid: string,
  onData: (items: SavingsGoal[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const ref = collection(firestore, 'users', uid, 'savingsGoals');

  return onSnapshot(
    ref,
    (snapshot) => {
      const items: SavingsGoal[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavingsGoal, 'id'>),
      }));
      items.sort((a, b) => (a.targetDate || '').localeCompare(b.targetDate || ''));
      onData(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function addSavingsGoal(
  uid: string,
  input: SavingsGoalInput
): Promise<string> {
  const firestore = requireDb();
  const ref = collection(firestore, 'users', uid, 'savingsGoals');
  const created = await addDoc(ref, {
    ...input,
    targetAmount: Number(input.targetAmount),
    currentAmount: Number(input.currentAmount),
    createdAt: new Date().toISOString(),
  });
  return created.id;
}

export async function updateSavingsGoal(
  uid: string,
  id: string,
  updates: Partial<SavingsGoalInput>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid, 'savingsGoals', id), {
    ...updates,
    ...(updates.targetAmount !== undefined
      ? { targetAmount: Number(updates.targetAmount) }
      : {}),
    ...(updates.currentAmount !== undefined
      ? { currentAmount: Number(updates.currentAmount) }
      : {}),
  });
}

export async function deleteSavingsGoal(
  uid: string,
  id: string
): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'users', uid, 'savingsGoals', id));
}
