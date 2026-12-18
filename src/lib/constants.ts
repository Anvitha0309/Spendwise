export const EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills and Utilities',
  'Rent',
  'Travel',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Gift',
  'Refund',
  'Other',
] as const;

export const PAYMENT_METHODS = [
  'Card',
  'Bank Transfer',
  'Cash',
  'Digital Wallet / UPI',
  'Check',
  'Other',
] as const;

export const CURRENCIES = [
  { code: 'USD', label: 'USD ($) - US Dollar' },
  { code: 'EUR', label: 'EUR (€) - Euro' },
  { code: 'GBP', label: 'GBP (£) - British Pound' },
  { code: 'INR', label: 'INR (₹) - Indian Rupee' },
  { code: 'CAD', label: 'CAD ($) - Canadian Dollar' },
  { code: 'AUD', label: 'AUD ($) - Australian Dollar' },
  { code: 'JPY', label: 'JPY (¥) - Japanese Yen' },
] as const;

export const CHART_COLORS = [
  '#10B981', // Emerald
  '#3B82F6', // Muted Blue
  '#6366F1', // Indigo
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#8B5CF6', // Violet
  '#64748B', // Slate
  '#0EA5E9', // Sky
  '#84CC16', // Lime
];
