import * as React from 'react';
import { Bot, Send, Sparkles, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency } from '@/lib/utils';
import type { ChatMessage } from '@/types/finance';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const SUGGESTED_PROMPTS = [
  'How much did I spend this month and what is my remaining budget?',
  'Which category am I spending the most on right now?',
  'Am I on track to reach my savings goals?',
  'Compare my spending this month vs. last month and suggest ways to save.',
];

export function AssistantPage() {
  const { user, profile } = useAuth();
  const { transactions, categoryBudgets, savingsGoals } = useFinance();

  const currency = profile?.currency || 'USD';

  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi${
        profile?.fullName ? ` ${profile.fullName.split(' ')[0]}` : ''
      }! I’m your SpendWise AI Assistant. I have secure access to your actual transactions, budgets, and savings goals in Firestore. Ask me anything about your finances!`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || !user || loading) return;

    setError(null);
    if (!textToSend) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const idToken = await user.getIdToken();
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: text,
          history: historyPayload.slice(0, -1),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error || `Request failed with status ${response.status}`
        );
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the AI assistant. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4 lg:h-[calc(100vh-5rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Finance Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Powered by Google Gemini using your real stored financial data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="emerald">
            {transactions.length} transactions synced
          </Badge>
          <Badge variant="blue">{categoryBudgets.length} category budgets</Badge>
          <Badge variant="default">{savingsGoals.length} savings goals</Badge>
          {profile?.monthlyBudget ? (
            <Badge variant="default">
              Budget: {formatCurrency(profile.monthlyBudget, currency)}
            </Badge>
          ) : null}
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Chat Container */}
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          {/* Messages Scroll Area */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    isUser ? 'flex-row-reverse' : ''
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isUser
                        ? 'bg-emerald-600 text-white'
                        : 'border border-blue-200 bg-blue-50 text-blue-600'
                    }`}
                  >
                    {isUser ? (
                      <UserIcon className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>

                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-[#F8FAFC] text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm text-slate-500">
                  Analyzing your financial data...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested Prompts */}
          {messages.length <= 2 && (
            <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-6">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                Try asking:
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:p-4"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your spending, budgets, or savings goals..."
              disabled={loading}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
