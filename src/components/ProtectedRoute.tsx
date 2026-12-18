import { Navigate, Outlet } from 'react-router-dom';
import { AlertCircle, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ProtectedRoute() {
  const { user, loading, isConfigured } = useAuth();

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <Card className="max-w-lg">
          <CardHeader>
            <div className="mb-2 flex items-center gap-2 text-amber-600">
              <AlertCircle className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-wide">
                Firebase Setup Required
              </span>
            </div>
            <CardTitle>Connect Firebase to run SpendWise</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>
              Add your Firebase Web App credentials in a{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                .env
              </code>{' '}
              file (see{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                .env.example
              </code>
              ) to enable authentication and Cloud Firestore.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-500">
              <li>VITE_FIREBASE_API_KEY</li>
              <li>VITE_FIREBASE_AUTH_DOMAIN</li>
              <li>VITE_FIREBASE_PROJECT_ID</li>
              <li>VITE_FIREBASE_STORAGE_BUCKET</li>
              <li>VITE_FIREBASE_MESSAGING_SENDER_ID</li>
              <li>VITE_FIREBASE_APP_ID</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F8FAFC]">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Wallet className="h-6 w-6 animate-pulse" />
        </div>
        <p className="text-sm font-medium text-slate-500">
          Loading your financial workspace...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
