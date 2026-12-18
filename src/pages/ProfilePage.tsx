import * as React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Plus, X, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { CURRENCIES } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';

export function ProfilePage() {
  const { profile, saveProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const isWelcome = searchParams.get('welcome') === '1';

  const [fullName, setFullName] = React.useState('');
  const [currency, setCurrency] = React.useState('USD');
  const [monthlyIncome, setMonthlyIncome] = React.useState('');
  const [monthlyBudget, setMonthlyBudget] = React.useState('');
  const [savingsTarget, setSavingsTarget] = React.useState('');
  const [financialGoalsSummary, setFinancialGoalsSummary] = React.useState('');
  const [customCategories, setCustomCategories] = React.useState<string[]>([]);
  const [newCategory, setNewCategory] = React.useState('');

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setCurrency(profile.currency || 'USD');
      setMonthlyIncome(
        profile.monthlyIncome ? String(profile.monthlyIncome) : ''
      );
      setMonthlyBudget(
        profile.monthlyBudget ? String(profile.monthlyBudget) : ''
      );
      setSavingsTarget(
        profile.savingsTarget ? String(profile.savingsTarget) : ''
      );
      setFinancialGoalsSummary(profile.financialGoalsSummary || '');
      setCustomCategories(profile.customCategories || []);
    }
  }, [profile]);

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (
      customCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())
    ) {
      setNewCategory('');
      return;
    }
    setCustomCategories((prev) => [...prev, trimmed]);
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    setCustomCategories((prev) => prev.filter((c) => c !== cat));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    const incomeNum = Number(monthlyIncome || 0);
    const budgetNum = Number(monthlyBudget || 0);
    const savingsNum = Number(savingsTarget || 0);

    if (incomeNum < 0 || budgetNum < 0 || savingsNum < 0) {
      setError('Financial amounts cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        fullName: fullName.trim(),
        currency,
        monthlyIncome: incomeNum,
        monthlyBudget: budgetNum,
        savingsTarget: savingsNum,
        financialGoalsSummary: financialGoalsSummary.trim(),
        customCategories,
      });
      setSuccess('Your profile and financial settings have been saved.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save profile settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Profile & Financial Setup
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure your monthly baseline, preferred currency, and personal
            finance goals.
          </p>
        </div>
        <Link to="/dashboard">
          <Button variant="outline">
            Go to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {isWelcome && (
        <Alert variant="success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Welcome to SpendWise!</p>
            <p className="mt-0.5 text-xs">
              Take a moment to enter your expected monthly income, budget, and
              savings target so your dashboard and AI assistant can personalize
              insights for you.
            </p>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal & Financial Details</CardTitle>
            <CardDescription>
              These values power your budget warnings, monthly projections, and
              AI recommendations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && <Alert variant="error">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="currency">Preferred currency</Label>
                  <Select
                    id="currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="monthlyIncome">Monthly income</Label>
                  <Input
                    id="monthlyIncome"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="5000"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="monthlyBudget">Monthly budget limit</Label>
                  <Input
                    id="monthlyBudget"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="3200"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="savingsTarget">Monthly savings target</Label>
                  <Input
                    id="savingsTarget"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="1000"
                    value={savingsTarget}
                    onChange={(e) => setSavingsTarget(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goalsSummary">Financial goals & notes</Label>
                <textarea
                  id="goalsSummary"
                  rows={3}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  placeholder="e.g., Build a 6-month emergency fund, pay off student loan, save for a home down payment..."
                  value={financialGoalsSummary}
                  onChange={(e) => setFinancialGoalsSummary(e.target.value)}
                />
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <Label>Custom expense categories</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Subscriptions, Pet Care"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCategory();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCategory}
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
                {customCategories.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {customCategories.map((cat) => (
                      <Badge
                        key={cat}
                        variant="blue"
                        className="gap-1.5 py-1 pr-1.5"
                      >
                        {cat}
                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(cat)}
                          className="rounded-full p-0.5 hover:bg-blue-100"
                          aria-label={`Remove ${cat}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving changes...' : 'Save profile settings'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Current Summary</CardTitle>
            <CardDescription>Quick snapshot of your baseline</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-slate-500">Account Email</span>
              <span className="font-medium text-slate-900">
                {profile?.email || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-slate-500">Expected Income</span>
              <span className="font-semibold text-emerald-700">
                {formatCurrency(Number(monthlyIncome || 0), currency)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-slate-500">Monthly Budget</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(Number(monthlyBudget || 0), currency)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Savings Target</span>
              <span className="font-semibold text-blue-700">
                {formatCurrency(Number(savingsTarget || 0), currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
