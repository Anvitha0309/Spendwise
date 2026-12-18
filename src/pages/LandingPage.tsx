import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  PiggyBank,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function LandingPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const features = [
    {
      icon: BarChart3,
      title: 'Clear Spending Analytics',
      description:
        'Visualize monthly cash flow, category breakdowns, and income vs. expenses with interactive charts.',
    },
    {
      icon: PiggyBank,
      title: 'Smart Budgets & Goals',
      description:
        'Set monthly and category-level limits, get early overspending alerts, and track savings milestones.',
    },
    {
      icon: Bot,
      title: 'AI Finance Assistant',
      description:
        'Ask plain-English questions about your actual transactions, budgets, and savings goals anytime.',
    },
    {
      icon: ShieldCheck,
      title: 'Private Per-User Data',
      description:
        'Every account has isolated cloud storage protected by Firebase Authentication and strict security rules.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              SpendWise
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Personal AI Finance Assistant
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Take control of your money with clarity and AI insights.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              SpendWise helps you track daily income and expenses, stay within
              monthly budgets, reach savings targets, and ask an AI assistant
              grounded in your real financial data.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button size="lg">
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign in to Dashboard
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Multi-currency support
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Real-time Firestore sync
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Gemini-powered insights
              </span>
            </div>
          </div>

          {/* Clean Light Dashboard Preview Card */}
          <Card className="border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Monthly Overview
                  </p>
                  <p className="text-lg font-semibold text-slate-900">
                    Personal Budget Health
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  On Track
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Income</p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    $4,850
                  </p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Spent</p>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    $2,410
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-3">
                  <p className="text-xs text-emerald-700">Remaining</p>
                  <p className="mt-1 text-base font-bold text-emerald-700">
                    $1,090
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                  <Bot className="h-4 w-4" />
                  SpendWise AI Insight
                </div>
                <p className="mt-1.5 text-sm text-slate-700">
                  “You’ve used 68% of your monthly budget with 11 days left. Your
                  dining spend is 14% lower than last month—putting you on pace
                  to hit your Emergency Fund goal.”
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Everything you need to manage personal finances
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Built for clarity and everyday use—without clutter or spreadsheets.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="border-slate-200 bg-[#F8FAFC]">
                  <CardContent className="p-5">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {f.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
