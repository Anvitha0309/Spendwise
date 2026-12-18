import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFinance } from '@/contexts/FinanceContext';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import {
  formatCurrency,
  formatDate,
  getCurrentMonthPrefix,
  getTodayISO,
} from '@/lib/utils';
import type { SavingsGoal, SavingsGoalInput } from '@/types/finance';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';

const emptyGoal: SavingsGoalInput = {
  title: '',
  targetAmount: 0,
  currentAmount: 0,
  targetDate: getTodayISO(),
};

export function BudgetsPage() {
  const { profile, saveProfile } = useAuth();
  const {
    transactions,
    categoryBudgets,
    savingsGoals,
    saveCategoryBudget,
    removeCategoryBudget,
    createSavingsGoal,
    editSavingsGoal,
    removeSavingsGoal,
  } = useFinance();

  const currency = profile?.currency || 'USD';
  const monthlyBudget = profile?.monthlyBudget || 0;
  const currentMonth = getCurrentMonthPrefix();

  const allCategories = React.useMemo(() => {
    return Array.from(
      new Set([...EXPENSE_CATEGORIES, ...(profile?.customCategories || [])])
    );
  }, [profile?.customCategories]);

  // Current month spending calculations
  const { totalSpentThisMonth, spendingByCategory } = React.useMemo(() => {
    let total = 0;
    const byCat: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(currentMonth)) {
        total += tx.amount;
        byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
      }
    }
    return { totalSpentThisMonth: total, spendingByCategory: byCat };
  }, [transactions, currentMonth]);

  const remainingBudget = monthlyBudget - totalSpentThisMonth;
  const utilization =
    monthlyBudget > 0 ? (totalSpentThisMonth / monthlyBudget) * 100 : 0;

  // Monthly budget edit
  const [editingMonthly, setEditingMonthly] = React.useState(false);
  const [monthlyInput, setMonthlyInput] = React.useState(
    String(monthlyBudget || '')
  );
  const [savingMonthly, setSavingMonthly] = React.useState(false);

  React.useEffect(() => {
    setMonthlyInput(monthlyBudget ? String(monthlyBudget) : '');
  }, [monthlyBudget]);

  const handleSaveMonthlyBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(monthlyInput || 0);
    if (val < 0) return;
    setSavingMonthly(true);
    try {
      await saveProfile({ monthlyBudget: val });
      setEditingMonthly(false);
    } finally {
      setSavingMonthly(false);
    }
  };

  // Category budget form
  const [catModalOpen, setCatModalOpen] = React.useState(false);
  const [catName, setCatName] = React.useState<string>(EXPENSE_CATEGORIES[0]);
  const [catLimit, setCatLimit] = React.useState('');
  const [savingCat, setSavingCat] = React.useState(false);

  const openCategoryBudgetModal = (category?: string, limit?: number) => {
    setCatName(category || allCategories[0] || 'Food');
    setCatLimit(limit ? String(limit) : '');
    setCatModalOpen(true);
  };

  const handleSaveCategoryBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitNum = Number(catLimit);
    if (!catName || !Number.isFinite(limitNum) || limitNum <= 0) return;
    setSavingCat(true);
    try {
      await saveCategoryBudget(catName, limitNum);
      setCatModalOpen(false);
    } finally {
      setSavingCat(false);
    }
  };

  // Savings goal modal
  const [goalModalOpen, setGoalModalOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<SavingsGoal | null>(null);
  const [goalForm, setGoalForm] = React.useState<SavingsGoalInput>(emptyGoal);
  const [savingGoal, setSavingGoal] = React.useState(false);
  const [goalError, setGoalError] = React.useState<string | null>(null);

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalForm({ ...emptyGoal, targetDate: getTodayISO() });
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalForm({
      title: g.title,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      targetDate: g.targetDate,
    });
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);

    if (!goalForm.title.trim()) {
      setGoalError('Please enter a goal title.');
      return;
    }
    if (goalForm.targetAmount <= 0) {
      setGoalError('Target amount must be greater than 0.');
      return;
    }
    if (goalForm.currentAmount < 0) {
      setGoalError('Current savings cannot be negative.');
      return;
    }

    setSavingGoal(true);
    try {
      if (editingGoal) {
        await editSavingsGoal(editingGoal.id, {
          ...goalForm,
          title: goalForm.title.trim(),
        });
      } else {
        await createSavingsGoal({
          ...goalForm,
          title: goalForm.title.trim(),
        });
      }
      setGoalModalOpen(false);
    } catch (err) {
      setGoalError(
        err instanceof Error ? err.message : 'Failed to save savings goal.'
      );
    } finally {
      setSavingGoal(false);
    }
  };

  const handleQuickContribute = async (goal: SavingsGoal, delta: number) => {
    const next = Math.max(0, goal.currentAmount + delta);
    await editSavingsGoal(goal.id, { currentAmount: next });
  };

  // Category warnings
  const categoryAlerts = React.useMemo(() => {
    return categoryBudgets.filter((b) => {
      const spent = spendingByCategory[b.category] || 0;
      return b.limit > 0 && spent / b.limit >= 0.8;
    });
  }, [categoryBudgets, spendingByCategory]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Budgets & Savings Goals
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor monthly limits, category spending, and long-term savings
          targets.
        </p>
      </div>

      {/* Budget Warnings */}
      {monthlyBudget > 0 && utilization >= 100 && (
        <Alert variant="error">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Monthly budget exceeded</p>
            <p className="text-xs">
              You have spent {formatCurrency(totalSpentThisMonth, currency)}{' '}
              this month, exceeding your{' '}
              {formatCurrency(monthlyBudget, currency)} limit by{' '}
              {formatCurrency(Math.abs(remainingBudget), currency)}.
            </p>
          </div>
        </Alert>
      )}

      {monthlyBudget > 0 && utilization >= 80 && utilization < 100 && (
        <Alert variant="warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Approaching monthly budget limit</p>
            <p className="text-xs">
              You have used {utilization.toFixed(0)}% of your monthly budget.{' '}
              {formatCurrency(remainingBudget, currency)} remains for this
              month.
            </p>
          </div>
        </Alert>
      )}

      {categoryAlerts.length > 0 && (
        <Alert variant="warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-xs">
            <span className="font-semibold">Category alerts: </span>
            {categoryAlerts
              .map((b) => {
                const spent = spendingByCategory[b.category] || 0;
                const pct = Math.round((spent / b.limit) * 100);
                return `${b.category} (${pct}%)`;
              })
              .join(', ')}
          </div>
        </Alert>
      )}

      {/* Monthly Budget Card */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Monthly Budget Overview ({currentMonth})</CardTitle>
            <CardDescription>
              Calculated from your recorded expenses this month
            </CardDescription>
          </div>
          {!editingMonthly && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditingMonthly(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
              {monthlyBudget > 0 ? 'Edit Monthly Limit' : 'Set Monthly Limit'}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          {editingMonthly && (
            <form
              onSubmit={handleSaveMonthlyBudget}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div className="min-w-[200px] flex-1 space-y-1.5">
                <Label htmlFor="monthly-limit">
                  Monthly Budget Limit ({currency})
                </Label>
                <Input
                  id="monthly-limit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={monthlyInput}
                  onChange={(e) => setMonthlyInput(e.target.value)}
                  placeholder="3000"
                  required
                />
              </div>
              <Button type="submit" disabled={savingMonthly}>
                {savingMonthly ? 'Saving...' : 'Save Limit'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingMonthly(false)}
              >
                Cancel
              </Button>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Total Monthly Budget</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {formatCurrency(monthlyBudget, currency)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Total Spent</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {formatCurrency(totalSpentThisMonth, currency)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Remaining Budget</p>
              <p
                className={`mt-1 text-xl font-bold ${
                  remainingBudget >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatCurrency(remainingBudget, currency)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Utilization</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {monthlyBudget > 0 ? `${utilization.toFixed(1)}%` : '—'}
              </p>
            </div>
          </div>

          {monthlyBudget > 0 && (
            <div className="space-y-1.5">
              <Progress
                value={utilization}
                indicatorClassName={
                  utilization >= 100
                    ? 'bg-rose-500'
                    : utilization >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }
              />
              <p className="text-xs text-slate-500">
                {utilization >= 100
                  ? 'Over budget this month'
                  : `${(100 - utilization).toFixed(1)}% of monthly budget left`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category-wise Budgets */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Category Budgets</CardTitle>
            <CardDescription>
              Set spending limits per expense category for this month
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => openCategoryBudgetModal()}>
            <Plus className="h-4 w-4" />
            Set Category Budget
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {categoryBudgets.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No category budgets set yet. Click “Set Category Budget” to track
              limits for Food, Rent, Shopping, and more.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {categoryBudgets.map((b) => {
                const spent = spendingByCategory[b.category] || 0;
                const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
                const isOver = pct >= 100;
                const isWarn = pct >= 80 && pct < 100;

                return (
                  <div
                    key={b.id}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {b.category}
                        </span>
                        {isOver && <Badge variant="rose">Over limit</Badge>}
                        {isWarn && <Badge variant="amber">Near limit</Badge>}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            openCategoryBudgetModal(b.category, b.limit)
                          }
                          aria-label={`Edit ${b.category} budget`}
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeCategoryBudget(b.id)}
                          aria-label={`Delete ${b.category} budget`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>

                    <div className="mb-2 flex items-baseline justify-between text-xs text-slate-600">
                      <span>
                        Spent:{' '}
                        <strong className="text-slate-900">
                          {formatCurrency(spent, currency)}
                        </strong>
                      </span>
                      <span>Limit: {formatCurrency(b.limit, currency)}</span>
                    </div>

                    <Progress
                      value={pct}
                      indicatorClassName={
                        isOver
                          ? 'bg-rose-500'
                          : isWarn
                          ? 'bg-amber-500'
                          : 'bg-blue-500'
                      }
                    />

                    <p className="mt-2 text-xs text-slate-500">
                      {b.limit - spent >= 0
                        ? `${formatCurrency(b.limit - spent, currency)} left (${pct.toFixed(0)}% used)`
                        : `Exceeded by ${formatCurrency(spent - b.limit, currency)}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Unbudgeted spending summary */}
          {Object.keys(spendingByCategory).some(
            (cat) => !categoryBudgets.some((b) => b.category === cat)
          ) && (
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Spending without a category limit this month
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(spendingByCategory)
                  .filter(
                    ([cat]) => !categoryBudgets.some((b) => b.category === cat)
                  )
                  .map(([cat, amt]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => openCategoryBudgetModal(cat)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40"
                    >
                      {cat}: <strong>{formatCurrency(amt, currency)}</strong> ·
                      Set limit
                    </button>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Savings Goals */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Savings Goals</CardTitle>
            <CardDescription>
              Track progress toward emergency funds, travel, or major purchases
            </CardDescription>
          </div>
          <Button size="sm" variant="secondary" onClick={openAddGoal}>
            <Plus className="h-4 w-4" />
            New Savings Goal
          </Button>
        </CardHeader>
        <CardContent>
          {savingsGoals.length === 0 ? (
            <div className="py-8 text-center">
              <Target className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No savings goals yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Create a goal with a target amount and target date to start
                tracking.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savingsGoals.map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(
                        100,
                        (goal.currentAmount / goal.targetAmount) * 100
                      )
                    : 0;
                const completed = goal.currentAmount >= goal.targetAmount;

                return (
                  <div
                    key={goal.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-900">
                              {goal.title}
                            </h3>
                            {completed && (
                              <Badge variant="emerald" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Reached
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Target date:{' '}
                            {goal.targetDate
                              ? formatDate(goal.targetDate)
                              : 'Not set'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditGoal(goal)}
                            aria-label="Edit goal"
                          >
                            <Pencil className="h-3.5 w-3.5 text-slate-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeSavingsGoal(goal.id)}
                            aria-label="Delete goal"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                          </Button>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="font-semibold text-emerald-700">
                            {formatCurrency(goal.currentAmount, currency)}
                          </span>
                          <span className="text-xs text-slate-500">
                            of {formatCurrency(goal.targetAmount, currency)} (
                            {pct.toFixed(0)}%)
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="text-xs text-slate-500">
                        {completed
                          ? 'Goal achieved!'
                          : `${formatCurrency(
                              goal.targetAmount - goal.currentAmount,
                              currency
                            )} remaining`}
                      </span>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleQuickContribute(goal, 50)}
                        >
                          +50
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleQuickContribute(goal, 100)}
                        >
                          +100
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category Budget Modal */}
      <Dialog
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Set Category Budget"
        description="Define a monthly spending limit for a specific expense category."
      >
        <form onSubmit={handleSaveCategoryBudget} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-select">Expense category</Label>
            <Select
              id="cat-select"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            >
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cat-limit">Monthly limit ({currency})</Label>
            <Input
              id="cat-limit"
              type="number"
              min="1"
              step="0.01"
              placeholder="500"
              value={catLimit}
              onChange={(e) => setCatLimit(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCatModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingCat}>
              {savingCat ? 'Saving...' : 'Save Budget'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Savings Goal Modal */}
      <Dialog
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
        description="Set a target amount and target date to track your progress."
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          {goalError && <Alert variant="error">{goalError}</Alert>}
          <div className="space-y-1.5">
            <Label htmlFor="goal-title">Goal name</Label>
            <Input
              id="goal-title"
              placeholder="e.g., Emergency Fund"
              value={goalForm.title}
              onChange={(e) =>
                setGoalForm((prev) => ({ ...prev, title: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target">Target amount ({currency})</Label>
              <Input
                id="goal-target"
                type="number"
                min="1"
                step="0.01"
                value={goalForm.targetAmount || ''}
                onChange={(e) =>
                  setGoalForm((prev) => ({
                    ...prev,
                    targetAmount: Number(e.target.value),
                  }))
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-current">Current saved ({currency})</Label>
              <Input
                id="goal-current"
                type="number"
                min="0"
                step="0.01"
                value={goalForm.currentAmount}
                onChange={(e) =>
                  setGoalForm((prev) => ({
                    ...prev,
                    currentAmount: Number(e.target.value),
                  }))
                }
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-date">Target date</Label>
            <Input
              id="goal-date"
              type="date"
              value={goalForm.targetDate}
              onChange={(e) =>
                setGoalForm((prev) => ({ ...prev, targetDate: e.target.value }))
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setGoalModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingGoal}>
              {savingGoal
                ? 'Saving...'
                : editingGoal
                ? 'Update Goal'
                : 'Create Goal'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
