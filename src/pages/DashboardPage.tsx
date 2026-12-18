import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  Calendar,
  PiggyBank,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useFinance } from '@/contexts/FinanceContext';
import { CHART_COLORS } from '@/lib/constants';
import {
  formatCurrency,
  formatDate,
  getCurrentMonthPrefix,
  getDateRangeForPreset,
  getTodayISO,
} from '@/lib/utils';
import type { DateFilterPreset } from '@/types/finance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';

export function DashboardPage() {
  const { profile } = useAuth();
  const { transactions, savingsGoals, categoryBudgets, loading } =
    useFinance();

  const currency = profile?.currency || 'USD';
  const monthlyBudget = profile?.monthlyBudget || 0;
  const currentMonthPrefix = getCurrentMonthPrefix();

  const [preset, setPreset] = React.useState<DateFilterPreset>('this_month');
  const [customStart, setCustomStart] = React.useState(
    `${currentMonthPrefix}-01`
  );
  const [customEnd, setCustomEnd] = React.useState(getTodayISO());

  const dateRange = React.useMemo(
    () => getDateRangeForPreset(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  // Filtered transactions for selected range
  const rangedTransactions = React.useMemo(() => {
    return transactions.filter(
      (t) => t.date >= dateRange.start && t.date <= dateRange.end
    );
  }, [transactions, dateRange]);

  // Period KPI totals
  const kpis = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of rangedTransactions) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }

    // Current month expenses for remaining budget accuracy
    let currentMonthExpense = 0;
    for (const t of transactions) {
      if (t.type === 'expense' && t.date.startsWith(currentMonthPrefix)) {
        currentMonthExpense += t.amount;
      }
    }

    const remainingBudget = monthlyBudget - currentMonthExpense;

    const totalGoalSaved = savingsGoals.reduce(
      (acc, g) => acc + g.currentAmount,
      0
    );
    const totalGoalTarget = savingsGoals.reduce(
      (acc, g) => acc + g.targetAmount,
      0
    );
    const savingsProgressPct =
      totalGoalTarget > 0 ? (totalGoalSaved / totalGoalTarget) * 100 : 0;

    return {
      income,
      expense,
      currentMonthExpense,
      remainingBudget,
      totalGoalSaved,
      totalGoalTarget,
      savingsProgressPct,
    };
  }, [
    rangedTransactions,
    transactions,
    currentMonthPrefix,
    monthlyBudget,
    savingsGoals,
  ]);

  // Category-wise spending (for PieChart)
  const categoryBreakdown = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of rangedTransactions) {
      if (t.type === 'expense') {
        map[t.category] = (map[t.category] || 0) + t.amount;
      }
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [rangedTransactions]);

  // Monthly trends (last 6 months across all transactions)
  const monthlyTrends = React.useMemo(() => {
    const now = new Date();
    const months: Array<{
      key: string;
      label: string;
      income: number;
      expenses: number;
    }> = [];

    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const key = `${y}-${m}`;
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
      });
      months.push({ key, label, income: 0, expenses: 0 });
    }

    const indexMap = new Map(months.map((m, idx) => [m.key, idx]));
    for (const t of transactions) {
      const ym = t.date.slice(0, 7);
      const idx = indexMap.get(ym);
      if (idx !== undefined) {
        if (t.type === 'income') months[idx].income += t.amount;
        else months[idx].expenses += t.amount;
      }
    }

    return months.map((m) => ({
      ...m,
      income: Number(m.income.toFixed(2)),
      expenses: Number(m.expenses.toFixed(2)),
    }));
  }, [transactions]);

  // Personalized financial insight banner (calculated directly from real data)
  const quickInsight = React.useMemo(() => {
    if (transactions.length === 0) {
      return 'Add your first income and expense transactions to unlock personalized spending insights and charts.';
    }
    const topCategory = categoryBreakdown[0];
    if (monthlyBudget > 0 && kpis.remainingBudget < 0) {
      return `You are over your monthly budget by ${formatCurrency(
        Math.abs(kpis.remainingBudget),
        currency
      )}. ${
        topCategory
          ? `Your top spending category in ${dateRange.label.toLowerCase()} is ${topCategory.name} (${formatCurrency(
              topCategory.value,
              currency
            )}).`
          : ''
      }`;
    }
    if (topCategory && kpis.expense > 0) {
      const share = ((topCategory.value / kpis.expense) * 100).toFixed(0);
      return `${topCategory.name} accounts for ${share}% (${formatCurrency(
        topCategory.value,
        currency
      )}) of your expenses in ${dateRange.label.toLowerCase()}.`;
    }
    return `Your recorded income in ${dateRange.label.toLowerCase()} is ${formatCurrency(
      kpis.income,
      currency
    )}.`;
  }, [
    transactions.length,
    categoryBreakdown,
    monthlyBudget,
    kpis,
    currency,
    dateRange.label,
  ]);

  const overBudgetCategories = React.useMemo(() => {
    const spentMap: Record<string, number> = {};
    for (const t of transactions) {
      if (t.type === 'expense' && t.date.startsWith(currentMonthPrefix)) {
        spentMap[t.category] = (spentMap[t.category] || 0) + t.amount;
      }
    }
    return categoryBudgets.filter((b) => (spentMap[b.category] || 0) > b.limit);
  }, [transactions, categoryBudgets, currentMonthPrefix]);

  const recentTransactions = rangedTransactions.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back{profile?.fullName ? `, ${profile.fullName.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is your financial overview for {dateRange.label.toLowerCase()}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            <Select
              value={preset}
              onChange={(e) => setPreset(e.target.value as DateFilterPreset)}
              className="h-7 border-0 bg-transparent p-0 pr-6 text-sm focus:ring-0"
              aria-label="Dashboard date range"
            >
              <option value="this_month">This month</option>
              <option value="last_month">Last month</option>
              <option value="last_3_months">Last 3 months</option>
              <option value="custom">Custom range</option>
            </Select>
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-10 w-36"
              />
              <span className="text-xs text-slate-400">to</span>
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-10 w-36"
              />
            </div>
          )}

          <Link to="/transactions">
            <Button>
              <Plus className="h-4 w-4" />
              Add Transaction
            </Button>
          </Link>
        </div>
      </div>

      {/* Insight Banner */}
      <Card className="border-blue-200/80 bg-blue-50/50">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Personalized Insight
              </p>
              <p className="mt-0.5 text-sm text-slate-700">{quickInsight}</p>
            </div>
          </div>
          <Link to="/assistant">
            <Button variant="outline" size="sm" className="bg-white">
              Ask AI Assistant
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Income ({dateRange.label})
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(kpis.income, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Target baseline:{' '}
              {formatCurrency(profile?.monthlyIncome || 0, currency)}/mo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Expenses ({dateRange.label})
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <ArrowDownRight className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(kpis.expense, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {rangedTransactions.filter((t) => t.type === 'expense').length}{' '}
              expense transactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Remaining Budget (This Month)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <p
              className={`mt-2 text-2xl font-bold ${
                monthlyBudget === 0
                  ? 'text-slate-900'
                  : kpis.remainingBudget >= 0
                  ? 'text-emerald-700'
                  : 'text-rose-600'
              }`}
            >
              {monthlyBudget > 0
                ? formatCurrency(kpis.remainingBudget, currency)
                : 'Not set'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {monthlyBudget > 0
                ? `${formatCurrency(
                    kpis.currentMonthExpense,
                    currency
                  )} of ${formatCurrency(monthlyBudget, currency)} used`
                : 'Set your monthly limit in Budgets'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Savings Goals Progress
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <PiggyBank className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {savingsGoals.length > 0
                ? `${kpis.savingsProgressPct.toFixed(0)}%`
                : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {savingsGoals.length > 0
                ? `${formatCurrency(
                    kpis.totalGoalSaved,
                    currency
                  )} of ${formatCurrency(kpis.totalGoalTarget, currency)}`
                : 'No savings goals added yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Monthly Spending Trend
            </CardTitle>
            <CardDescription>
              6-month expense trajectory based on your recorded history
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyTrends}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) =>
                    formatCurrency(value, currency)
                  }
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#E2E8F0',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#3B82F6"
                  strokeWidth={2.2}
                  fill="url(#expenseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Income vs. Expenses</CardTitle>
            <CardDescription>
              Monthly comparison over the past 6 months
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrends}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) =>
                    formatCurrency(value, currency)
                  }
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#E2E8F0',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#3B82F6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 + Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Category Spending</CardTitle>
            <CardDescription>
              Expense breakdown for {dateRange.label.toLowerCase()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                No expenses recorded in this period.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={2}
                      >
                        {categoryBreakdown.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) =>
                          formatCurrency(value, currency)
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2">
                  {categoryBreakdown.slice(0, 5).map((item, idx) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                        <span className="font-medium text-slate-700">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.value, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>
                Latest activity in {dateRange.label.toLowerCase()}
              </CardDescription>
            </div>
            <Link to="/transactions">
              <Button variant="outline" size="sm">
                View all
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Loading recent activity...
              </p>
            ) : recentTransactions.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-600">
                  No transactions in this date range
                </p>
                <Link to="/transactions">
                  <Button variant="outline" size="sm" className="mt-3">
                    Add your first transaction
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {tx.description}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span>{formatDate(tx.date)}</span>
                        <span>·</span>
                        <Badge variant="default">{tx.category}</Badge>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-semibold ${
                        tx.type === 'income'
                          ? 'text-emerald-600'
                          : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Savings Goals Mini Progress */}
            {savingsGoals.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Top Savings Goals
                  </p>
                  {overBudgetCategories.length > 0 && (
                    <Badge variant="rose">
                      {overBudgetCategories.length} budget exceeded
                    </Badge>
                  )}
                </div>
                <div className="space-y-2.5">
                  {savingsGoals.slice(0, 2).map((goal) => {
                    const pct =
                      goal.targetAmount > 0
                        ? Math.min(
                            100,
                            (goal.currentAmount / goal.targetAmount) * 100
                          )
                        : 0;
                    return (
                      <div key={goal.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {goal.title}
                          </span>
                          <span className="text-slate-500">
                            {formatCurrency(goal.currentAmount, currency)} /{' '}
                            {formatCurrency(goal.targetAmount, currency)}
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
