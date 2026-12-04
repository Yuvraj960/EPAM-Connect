import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');
  const verifiedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    if (verifiedTokenRef.current === token) {
      return;
    }
    verifiedTokenRef.current = token;

    apiRequest<{ message: string }>(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((res) => {
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err instanceof ApiError ? err.message : 'Verification failed.');
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {status === 'loading' && (
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        )}
        {status === 'success' && <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />}
        {status === 'error' && <XCircle className="mx-auto h-12 w-12 text-red-500" />}

        <h1 className="mt-4 text-xl font-bold text-slate-900">
          {status === 'success' ? 'Email Verified' : status === 'error' ? 'Verification Failed' : 'Verifying'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>

        <Link
          to="/login"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Continue to Login
        </Link>
      </div>
    </div>
  );
}
