import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Download, Home, Loader2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../lib/api';
import { formatInr } from '../shared/hackathonLogic';
import type { RegistrationRecord } from '../shared/types';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SuccessPage() {
  const { regId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const { receiptTokens } = useAppContext();
  const token = searchParams.get('token') || receiptTokens[regId.toUpperCase()] || '';

  const [registration, setRegistration] = useState<RegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!regId || !token) {
        setError('Valid confirmation link token is required to view this registration receipt.');
        setLoading(false);
        return;
      }
      try {
        const rec = await api.getRegistration(regId, token);
        if (!active) return;
        setRegistration(rec);
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Could not load confirmation details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [regId, token]);

  const handleDownload = async (type: 'registration' | 'payment') => {
    if (!registration || !token) return;
    setDownloading(type);
    try {
      const blob = await api.downloadReceiptPdf(registration.registrationId, type, token);
      triggerDownload(blob, `${registration.registrationId}-${type}-receipt.pdf`);
    } catch (err) {
      setError((err as Error).message || 'Failed to generate PDF receipt.');
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[#05070D]">
        <Loader2 className="h-7 w-7 animate-spin text-[#60A5FA]" />
      </main>
    );
  }

  if (!registration || error) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[#05070D] px-5">
        <div className="glass-surface max-w-md w-full rounded-2xl p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="font-display text-2xl font-bold text-white">Confirmation Unavailable</h1>
          <p className="text-sm text-slate-400">{error || 'Registration not found.'}</p>
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white cta-glow">
            Return to Homepage
          </Link>
        </div>
      </main>
    );
  }

  const isPaid = registration.paymentStatus === 'SUCCESSFUL';

  return (
    <main className="min-h-[80vh] py-14 sm:py-20 bg-[#05070D]">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="glass-surface rounded-2xl p-8 sm:p-10 space-y-8"
        >
          <div className="text-center space-y-3">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 18 }}
              className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-400/30"
            >
              <CheckCircle2 className="h-9 w-9 text-emerald-400" />
            </motion.div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {isPaid ? 'Congratulations! Your Team Is Registered.' : 'Registration Record Found'}
            </h1>
            <p className="text-sm sm:text-base text-slate-400">
              {isPaid
                ? 'Your payment has been cryptographically verified on the server. Save your Registration ID and PDF receipts below.'
                : `Current payment status is ${registration.paymentStatus}.`}
            </p>
          </div>

          <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#070B16]/80 px-5 text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Unique Registration ID</dt>
              <dd className="font-mono font-semibold text-[#93C5FD]">{registration.registrationId}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Team Name</dt>
              <dd className="font-medium text-white">{registration.teamInfo.teamName}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Team Leader</dt>
              <dd className="text-white text-right">
                {registration.teamInfo.leaderName} · {registration.teamInfo.leaderEmail}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Participants</dt>
              <dd className="font-mono tabular-nums text-white">{registration.members.length}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Payment Status</dt>
              <dd className={isPaid ? 'font-semibold text-emerald-300' : 'font-semibold text-amber-300'}>
                {registration.paymentStatus}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Transaction ID</dt>
              <dd className="font-mono text-white">{registration.payment.paymentId || 'Pending'}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-400">Payment Amount</dt>
              <dd className="font-mono tabular-nums font-semibold text-white">
                {formatInr(registration.feeBreakdown.totalAmountInr)}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => handleDownload('registration')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white cta-glow disabled:opacity-60"
            >
              {downloading === 'registration' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>Download Registration Receipt (PDF)</span>
            </button>

            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => handleDownload('payment')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/10 disabled:opacity-60 transition-colors"
            >
              {downloading === 'payment' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>Download Payment Receipt (PDF)</span>
            </button>
          </div>

          <div className="pt-2 text-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
              <Home className="h-4 w-4" />
              <span>Return to Homepage</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
