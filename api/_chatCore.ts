export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequestEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  FIREBASE_API_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
}

export interface ChatHandlerResult {
  status: number;
  body: Record<string, unknown>;
}

// Decode Firestore REST Value into plain JS value
function decodeFirestoreValue(val: Record<string, unknown>): unknown {
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Record<string, unknown>[] })
      ?.values;
    return Array.isArray(arr) ? arr.map(decodeFirestoreValue) : [];
  }
  if ('mapValue' in val) {
    const fields = (
      val.mapValue as { fields?: Record<string, Record<string, unknown>> }
    )?.fields;
    return fields ? decodeFirestoreFields(fields) : {};
  }
  return null;
}

function decodeFirestoreFields(
  fields: Record<string, Record<string, unknown>>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function verifyFirebaseIdToken(
  idToken: string,
  firebaseApiKey: string
): Promise<{ uid: string; email?: string }> {
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      firebaseApiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!resp.ok) {
    throw new Error('Unauthorized: Invalid or expired Firebase session.');
  }

  const data = (await resp.json()) as {
    users?: Array<{ localId: string; email?: string }>;
  };

  const user = data.users?.[0];
  if (!user?.localId) {
    throw new Error('Unauthorized: User account not found.');
  }

  return { uid: user.localId, email: user.email };
}

async function fetchFirestoreDocument(
  projectId: string,
  path: string,
  idToken: string
): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${path}`;

  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (resp.status === 404) return null;
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Firestore read failed (${resp.status}): ${errText}`);
  }

  const doc = (await resp.json()) as {
    fields?: Record<string, Record<string, unknown>>;
  };
  return doc.fields ? decodeFirestoreFields(doc.fields) : {};
}

async function fetchFirestoreCollection(
  projectId: string,
  collectionPath: string,
  idToken: string
): Promise<Array<Record<string, unknown>>> {
  const items: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({ pageSize: '200' });
    if (pageToken) params.set('pageToken', pageToken);

    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/${collectionPath}?${params.toString()}`;

    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });

    if (resp.status === 404) break;
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Firestore collection read failed: ${errText}`);
    }

    const data = (await resp.json()) as {
      documents?: Array<{
        name: string;
        fields?: Record<string, Record<string, unknown>>;
      }>;
      nextPageToken?: string;
    };

    for (const d of data.documents || []) {
      const id = d.name.split('/').pop() || '';
      items.push({
        id,
        ...(d.fields ? decodeFirestoreFields(d.fields) : {}),
      });
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return items;
}

function buildFinancialContext(params: {
  profile: Record<string, unknown> | null;
  transactions: Array<Record<string, unknown>>;
  categoryBudgets: Array<Record<string, unknown>>;
  savingsGoals: Array<Record<string, unknown>>;
}) {
  const { profile, transactions, categoryBudgets, savingsGoals } = params;

  const now = new Date();
  const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevYM = `${prevDate.getFullYear()}-${String(
    prevDate.getMonth() + 1
  ).padStart(2, '0')}`;

  const sortedTx = [...transactions].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );

  let thisMonthIncome = 0;
  let thisMonthExpenses = 0;
  let lastMonthIncome = 0;
  let lastMonthExpenses = 0;
  const thisMonthByCategory: Record<string, number> = {};
  const lastMonthByCategory: Record<string, number> = {};
  const monthlyTotals: Record<string, { income: number; expense: number }> = {};

  for (const t of sortedTx) {
    const amount = Number(t.amount || 0);
    const type = String(t.type || 'expense');
    const date = String(t.date || '');
    const category = String(t.category || 'Other');
    const ym = date.slice(0, 7);

    if (ym) {
      if (!monthlyTotals[ym]) monthlyTotals[ym] = { income: 0, expense: 0 };
      if (type === 'income') monthlyTotals[ym].income += amount;
      else monthlyTotals[ym].expense += amount;
    }

    if (date.startsWith(curYM)) {
      if (type === 'income') thisMonthIncome += amount;
      else {
        thisMonthExpenses += amount;
        thisMonthByCategory[category] =
          (thisMonthByCategory[category] || 0) + amount;
      }
    } else if (date.startsWith(prevYM)) {
      if (type === 'income') lastMonthIncome += amount;
      else {
        lastMonthExpenses += amount;
        lastMonthByCategory[category] =
          (lastMonthByCategory[category] || 0) + amount;
      }
    }
  }

  const monthlyBudget = Number(profile?.monthlyBudget || 0);
  const remainingMonthlyBudget = monthlyBudget - thisMonthExpenses;

  const budgetComparison = categoryBudgets.map((b) => {
    const cat = String(b.category || '');
    const limit = Number(b.limit || 0);
    const spent = thisMonthByCategory[cat] || 0;
    return {
      category: cat,
      limit,
      spentThisMonth: Number(spent.toFixed(2)),
      remaining: Number((limit - spent).toFixed(2)),
      utilizationPercent: limit > 0 ? Number(((spent / limit) * 100).toFixed(1)) : 0,
    };
  });

  const goalsSummary = savingsGoals.map((g) => {
    const target = Number(g.targetAmount || 0);
    const current = Number(g.currentAmount || 0);
    return {
      title: String(g.title || ''),
      currentAmount: current,
      targetAmount: target,
      remaining: Math.max(0, Number((target - current).toFixed(2))),
      progressPercent:
        target > 0 ? Number(((current / target) * 100).toFixed(1)) : 0,
      targetDate: String(g.targetDate || ''),
    };
  });

  return {
    todayDate: now.toISOString().slice(0, 10),
    currentMonth: curYM,
    previousMonth: prevYM,
    profile: {
      fullName: profile?.fullName || 'User',
      currency: profile?.currency || 'USD',
      expectedMonthlyIncome: Number(profile?.monthlyIncome || 0),
      monthlyBudgetLimit: monthlyBudget,
      monthlySavingsTarget: Number(profile?.savingsTarget || 0),
      financialGoalsNotes: profile?.financialGoalsSummary || '',
    },
    currentMonthSummary: {
      recordedIncome: Number(thisMonthIncome.toFixed(2)),
      recordedExpenses: Number(thisMonthExpenses.toFixed(2)),
      netCashFlow: Number((thisMonthIncome - thisMonthExpenses).toFixed(2)),
      remainingMonthlyBudget: Number(remainingMonthlyBudget.toFixed(2)),
      budgetUtilizationPercent:
        monthlyBudget > 0
          ? Number(((thisMonthExpenses / monthlyBudget) * 100).toFixed(1))
          : null,
      spendingByCategory: thisMonthByCategory,
    },
    previousMonthSummary: {
      recordedIncome: Number(lastMonthIncome.toFixed(2)),
      recordedExpenses: Number(lastMonthExpenses.toFixed(2)),
      spendingByCategory: lastMonthByCategory,
    },
    monthlyTotalsHistory: monthlyTotals,
    categoryBudgets: budgetComparison,
    savingsGoals: goalsSummary,
    totalTransactionCount: sortedTx.length,
    recentTransactions: sortedTx.slice(0, 100).map((t) => ({
      date: t.date,
      type: t.type,
      category: t.category,
      description: t.description,
      amount: t.amount,
      paymentMethod: t.paymentMethod,
    })),
  };
}

export async function handleChatRequest(params: {
  authHeader?: string;
  body: { message?: string; history?: ChatHistoryItem[] };
  env: ChatRequestEnv;
}): Promise<ChatHandlerResult> {
  const { authHeader, body, env } = params;

  const geminiApiKey = env.GEMINI_API_KEY;
  const geminiModel = env.GEMINI_MODEL || 'gemini-2.5-flash';
  const firebaseApiKey = env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY;
  const firebaseProjectId =
    env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID;

  if (!geminiApiKey) {
    return {
      status: 500,
      body: {
        error:
          'GEMINI_API_KEY is not configured on the server. Add it to your environment variables.',
      },
    };
  }

  if (!firebaseApiKey || !firebaseProjectId) {
    return {
      status: 500,
      body: {
        error:
          'Firebase project configuration (API key / Project ID) is missing on the server.',
      },
    };
  }

  const tokenMatch = authHeader?.match(/^Bearer\s+(.+)$/i);
  const idToken = tokenMatch?.[1];
  if (!idToken) {
    return {
      status: 401,
      body: { error: 'Unauthorized: Missing Firebase authentication token.' },
    };
  }

  const userMessage = String(body?.message || '').trim();
  if (!userMessage) {
    return {
      status: 400,
      body: { error: 'Message cannot be empty.' },
    };
  }

  try {
    // 1. Verify Firebase ID token on the backend
    const { uid } = await verifyFirebaseIdToken(idToken, firebaseApiKey);

    // 2. Fetch the authenticated user's actual stored Firestore data
    const [profile, transactions, categoryBudgets, savingsGoals] =
      await Promise.all([
        fetchFirestoreDocument(firebaseProjectId, `users/${uid}`, idToken),
        fetchFirestoreCollection(
          firebaseProjectId,
          `users/${uid}/transactions`,
          idToken
        ),
        fetchFirestoreCollection(
          firebaseProjectId,
          `users/${uid}/categoryBudgets`,
          idToken
        ),
        fetchFirestoreCollection(
          firebaseProjectId,
          `users/${uid}/savingsGoals`,
          idToken
        ),
      ]);

    const financialContext = buildFinancialContext({
      profile,
      transactions,
      categoryBudgets,
      savingsGoals,
    });

    const systemInstruction = [
      'You are SpendWise AI, a helpful, concise, and accurate personal finance assistant.',
      'You MUST answer the user using ONLY their actual stored financial data provided below.',
      'Never invent transactions, balances, categories, or goals that are not present in the data.',
      'Always format monetary amounts using the user’s preferred currency.',
      'When giving advice, reference specific real categories, amounts, budget limits, or savings goals from their data.',
      'If the user has no transactions or budgets recorded yet for what they ask about, clearly say so and suggest what they can add in SpendWise.',
      'Do not provide regulated legal, tax, or investment advice; focus on budgeting, spending analysis, cash flow, and savings habits.',
      '',
      'ACTUAL USER FINANCIAL DATA (JSON from Cloud Firestore):',
      JSON.stringify(financialContext, null, 2),
    ].join('\n');

    const safeHistory = Array.isArray(body.history)
      ? body.history.slice(-8)
      : [];

    const contents = [
      ...safeHistory.map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(h.content || '') }],
      })),
      {
        role: 'user',
        parts: [{ text: userMessage }],
      },
    ];

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        geminiModel
      )}:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1024,
          },
        }),
      }
    );

    if (!geminiResp.ok) {
      const errText = await geminiResp.text();
      return {
        status: 502,
        body: {
          error: `Gemini API request failed (${geminiResp.status}): ${errText}`,
        },
      };
    }

    const geminiData = (await geminiResp.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const reply =
      geminiData.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() ||
      'I could not generate a response right now. Please try asking again.';

    return {
      status: 200,
      body: {
        reply,
        meta: {
          transactionsAnalyzed: financialContext.totalTransactionCount,
          currentMonth: financialContext.currentMonth,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected server error.';
    const status = message.startsWith('Unauthorized') ? 401 : 500;
    return { status, body: { error: message } };
  }
}
