import * as React from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFinance } from '@/contexts/FinanceContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '@/lib/constants';
import { formatCurrency, formatDate, getTodayISO } from '@/lib/utils';
import type {
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/types/finance';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';

const emptyForm: TransactionInput = {
  amount: 0,
  description: '',
  category: 'Food',
  type: 'expense',
  date: getTodayISO(),
  paymentMethod: 'Card',
};

export function TransactionsPage() {
  const { profile, saveProfile } = useAuth();
  const {
    transactions,
    loading,
    error,
    createTransaction,
    editTransaction,
    removeTransaction,
  } = useFinance();

  const currency = profile?.currency || 'USD';
  const customCategories = profile?.customCategories || [];

  const allExpenseCategories = React.useMemo(() => {
    const merged = [...EXPENSE_CATEGORIES, ...customCategories];
    return Array.from(new Set(merged));
  }, [customCategories]);

  const allFilterCategories = React.useMemo(() => {
    const fromTx = transactions.map((t) => t.category);
    return Array.from(
      new Set([...allExpenseCategories, ...INCOME_CATEGORIES, ...fromTx])
    );
  }, [allExpenseCategories, transactions]);

  // Filters
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'all' | TransactionType>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');

  // Modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [form, setForm] = React.useState<TransactionInput>(emptyForm);
  const [customCategoryInput, setCustomCategoryInput] = React.useState('');
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const filteredTransactions = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter)
        return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      if (q) {
        const hay =
          `${t.description} ${t.category} ${t.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, search, typeFilter, categoryFilter, startDate, endDate]);

  const summary = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filteredTransactions) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }
    return { income, expense, net: income - expense };
  }, [filteredTransactions]);

  const openAddModal = () => {
    setEditingTx(null);
    setForm({ ...emptyForm, date: getTodayISO() });
    setCustomCategoryInput('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setForm({
      amount: tx.amount,
      description: tx.description,
      category: tx.category,
      type: tx.type,
      date: tx.date,
      paymentMethod: tx.paymentMethod,
    });
    setCustomCategoryInput('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleTypeChange = (newType: TransactionType) => {
    const defaultCategory =
      newType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0];
    setForm((prev) => ({ ...prev, type: newType, category: defaultCategory }));
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.amount || Number(form.amount) <= 0) {
      setFormError('Amount must be greater than 0.');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Please enter a description.');
      return;
    }
    if (!form.date) {
      setFormError('Please select a date.');
      return;
    }

    const finalCategory =
      form.category === '__custom__'
        ? customCategoryInput.trim()
        : form.category;

    if (!finalCategory) {
      setFormError('Please enter a category name.');
      return;
    }

    setSubmitting(true);
    try {
      // Save new custom category to profile for convenience
      if (
        form.category === '__custom__' &&
        form.type === 'expense' &&
        !allExpenseCategories.some(
          (c) => c.toLowerCase() === finalCategory.toLowerCase()
        )
      ) {
        await saveProfile({
          customCategories: [...customCategories, finalCategory],
        });
      }

      const payload: TransactionInput = {
        ...form,
        amount: Number(form.amount),
        description: form.description.trim(),
        category: finalCategory,
      };

      if (editingTx) {
        await editTransaction(editingTx.id, payload);
      } else {
        await createTransaction(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save transaction.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tx: Transaction) => {
    const confirmed = window.confirm(
      `Delete "${tx.description}" (${formatCurrency(tx.amount, currency)})?`
    );
    if (!confirmed) return;
    await removeTransaction(tx.id);
  };

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setStartDate('');
    setEndDate('');
  };

  const modalCategories =
    form.type === 'income' ? [...INCOME_CATEGORIES] : allExpenseCategories;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record, search, and filter all your income and expenses.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Transaction
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Filtered Income
            </p>
            <p className="mt-1 text-xl font-bold text-emerald-700">
              {formatCurrency(summary.income, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">
              Filtered Expenses
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {formatCurrency(summary.expense, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Net Cash Flow</p>
            <p
              className={`mt-1 text-xl font-bold ${
                summary.net >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatCurrency(summary.net, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Filter className="h-4 w-4 text-slate-400" />
              Search & Filters
            </CardTitle>
            {(search ||
              typeFilter !== 'all' ||
              categoryFilter !== 'all' ||
              startDate ||
              endDate) && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Reset filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Search description, category, payment method..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | TransactionType)
              }
              aria-label="Filter by type"
            >
              <option value="all">All types</option>
              <option value="expense">Expenses only</option>
              <option value="income">Income only</option>
            </Select>

            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {allFilterCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <div className="flex gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                title="From date"
                aria-label="From date"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                title="To date"
                aria-label="To date"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction History Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Transaction History ({filteredTransactions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Loading transactions...
            </p>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No transactions found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {transactions.length === 0
                  ? 'Add your first income or expense transaction to start tracking.'
                  : 'Try adjusting your search or date filters.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Description</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Method</th>
                    <th className="py-3 pr-4 text-right">Amount</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap py-3.5 pr-4 text-slate-500">
                        {formatDate(tx.date)}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                              tx.type === 'income'
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowDownRight className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span>{tx.description}</span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={tx.type === 'income' ? 'emerald' : 'default'}
                        >
                          {tx.category}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 text-slate-500">
                        {tx.paymentMethod}
                      </td>
                      <td
                        className={`whitespace-nowrap py-3.5 pr-4 text-right font-semibold ${
                          tx.type === 'income'
                            ? 'text-emerald-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="whitespace-nowrap py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditModal(tx)}
                            aria-label="Edit transaction"
                          >
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(tx)}
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Add Transaction'}
        description="Enter the details of your income or expense."
      >
        <form onSubmit={handleSaveTransaction} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                form.type === 'expense'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                form.type === 'income'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-amount">Amount ({currency})</Label>
              <Input
                id="tx-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={form.amount || ''}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    amount: Number(e.target.value),
                  }))
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-date">Date</Label>
              <Input
                id="tx-date"
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-desc">Description</Label>
            <Input
              id="tx-desc"
              placeholder="e.g., Grocery shopping at Whole Foods"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-category">Category</Label>
              <Select
                id="tx-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {modalCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Custom category...</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-method">Payment method</Label>
              <Select
                id="tx-method"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    paymentMethod: e.target.value,
                  }))
                }
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {form.category === '__custom__' && (
            <div className="space-y-1.5">
              <Label htmlFor="tx-custom-cat">Custom category name</Label>
              <Input
                id="tx-custom-cat"
                placeholder="e.g., Gym Membership"
                value={customCategoryInput}
                onChange={(e) => setCustomCategoryInput(e.target.value)}
                required
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingTx
                ? 'Update Transaction'
                : 'Save Transaction'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
