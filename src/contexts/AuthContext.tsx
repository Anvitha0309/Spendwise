import * as React from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import {
  createUserProfile,
  getUserProfile,
  updateUserProfile,
} from '@/services/financeService';
import type { UserProfile } from '@/types/finance';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  register: (params: {
    fullName: string;
    email: string;
    password: string;
    currency: string;
  }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined
);

export function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return error instanceof Error
        ? error.message
        : 'An unexpected authentication error occurred.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadOrCreateProfile = React.useCallback(async (firebaseUser: User) => {
    const existing = await getUserProfile(firebaseUser.uid);
    if (existing) {
      setProfile(existing);
      return;
    }

    const now = new Date().toISOString();
    const fallbackProfile: UserProfile = {
      uid: firebaseUser.uid,
      fullName: firebaseUser.displayName || 'SpendWise User',
      email: firebaseUser.email || '',
      currency: 'USD',
      monthlyIncome: 0,
      monthlyBudget: 0,
      savingsTarget: 0,
      financialGoalsSummary: '',
      customCategories: [],
      createdAt: now,
      updatedAt: now,
    };
    await createUserProfile(firebaseUser.uid, fallbackProfile);
    setProfile(fallbackProfile);
  }, []);

  React.useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadOrCreateProfile(firebaseUser);
        } catch (err) {
          console.error('Failed to load user profile:', err);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadOrCreateProfile]);

  const register: AuthContextValue['register'] = async ({
    fullName,
    email,
    password,
    currency,
  }) => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateFirebaseAuthProfile(cred.user, { displayName: fullName });

    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid: cred.user.uid,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      currency,
      monthlyIncome: 0,
      monthlyBudget: 0,
      savingsTarget: 0,
      financialGoalsSummary: '',
      customCategories: [],
      createdAt: now,
      updatedAt: now,
    };
    await createUserProfile(cred.user.uid, newProfile);
    setProfile(newProfile);
  };

  const login = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await sendPasswordResetEmail(auth, email);
  };

  const saveProfile = async (updates: Partial<UserProfile>) => {
    if (!user) throw new Error('You must be logged in.');
    await updateUserProfile(user.uid, updates);
    if (updates.fullName && auth?.currentUser) {
      await updateFirebaseAuthProfile(auth.currentUser, {
        displayName: updates.fullName,
      });
    }
    setProfile((prev) =>
      prev
        ? { ...prev, ...updates, updatedAt: new Date().toISOString() }
        : null
    );
  };

  const refreshProfile = async () => {
    if (!user) return;
    const latest = await getUserProfile(user.uid);
    if (latest) setProfile(latest);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isConfigured: isFirebaseConfigured,
        register,
        login,
        logout,
        resetPassword,
        saveProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
