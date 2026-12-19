import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ApiError, api } from '../lib/api';
import { formatInr } from '../shared/hackathonLogic';
import type { RegistrationRecord } from '../shared/types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function PaymentPage() {
  const { regId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { config, receiptTokens, rememberReceiptToken } = useAppContext();

  const token = searchParams.get('token') || receiptTokens[regId.toUpperCase()] || '';
  const [registration, setRegistration] = useState<RegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gatewayNotice, setGatewayNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!regId || !token) {
        setError('Missing registration access link. Please register your team first or open the link from your confirmation.');
        setLoading(false);
        return;
      }
      try {
        const record = await api.getRegistration(regId, token);
        if (!active) return;
        rememberReceiptToken(record.registrationId, token);
        if (record.paymentStatus === 'SUCCESSFUL') {
          navigate(`/success/${encodeURIComponent(record.registrationId)}?token=${encodeURIComponent(token)}`, {
            replace: true,
          });
          return;
        }
        setRegistration(record);
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Could not load registration record.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [regId, token, navigate, rememberReceiptToken]);

  const handlePayNow = async () => {
    if (!registration || !token) return;
    setError(null);
    setGatewayNotice(null);
    setProcessing(true);

    try {
      const order = await api.createPaymentOrder(registration.registrationId, token);
      const sdkLoaded = await loadRazorpayCheckoutScript();
      if (!sdkLoaded || !window.Razorpay) {
        setError('Unable to load the Razorpay checkout interface. Please check your internet connection.');
        setProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: config.eventName,
        description: `Team Registration – ${registration.registrationId}`,
        order_id: order.orderId,
        prefill: {
          name: registration.teamInfo.leaderName,
          email: registration.teamInfo.leaderEmail,
          contact: registration.teamInfo.leaderPhone,
        },
        notes: {
          registrationId: registration.registrationId,
          teamName: registration.teamInfo.teamName,
        },
        theme: { color: '#2563EB' },
        handler: async (response: Record<string, unknown>) => {
          try {
            const verification = await api.verifyPayment({
              registrationId: registration.registrationId,
              receiptToken: token,
              razorpay_order_id: String(response.razorpay_order_id || ''),
              razorpay_payment_id: String(response.razorpay_payment_id || ''),
              razorpay_signature: String(response.razorpay_signature || ''),
            });
            if (verification.verified) {
              navigate(
                `/success/${encodeURIComponent(registration.registrationId)}?token=${encodeURIComponent(token)}`
              );
            }
          } catch (verifyErr) {
            setError((verifyErr as Error).message || 'Server signature verification failed.');
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              const updated = await api.markPaymentAttempt({
                registrationId: registration.registrationId,
                receiptToken: token,
                status: 'CANCELLED',
                reason: 'Checkout closed before completing payment.',
              });
              if (updated) setRegistration(updated);
            } catch {
              // ignore transient cancel log error
            }
            setProcessing(false);
          },
        },
      });

      rzp.on('payment.failed', async (resp: Record<string, unknown>) => {
        const errObj = (resp.error ?? {}) as { description?: string };
        try {
          const updated = await api.markPaymentAttempt({
            registrationId: registration.registrationId,
            receiptToken: token,
            status: 'FAILED',
            reason: errObj.description || 'Payment authorization failed.',
          });
          if (updated) setRegistration(updated);
        } catch {
          // ignore
        }
        setError(errObj.description || 'Payment failed. You may retry checkout securely.');
        setProcessing(false);
      });

      rzp.open();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GATEWAY_NOT_CONFIGURED') {
        setGatewayNotice(err.message);
      } else {
        setError((err as Error).message || 'Could not initiate Razorpay checkout.');
      }
      setProcessing(false);
    }
  };

  const handleDownloadPendingSlip = async () => {
    if (!registration || !token) return;
    try {
      const blob = await api.downloadReceiptPdf(registration.registrationId, 'registration', token);
      triggerBlobDownload(blob, `${registration.registrationId}-registration-receipt.pdf`);
    } catch (err) {
      setError((err as Error).message || 'Unable to download PDF slip.');
    }
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[#05070D]">
        <Loader2 className="h-7 w-7 animate-spin text-[#60A5FA]" />
      </main>
    );
  }

  if (!registration) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[#05070D] px-5">
        <div className="glass-surface max-w-lg w-full rounded-2xl p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="font-display text-2xl font-bold text-white">Registration Not Accessible</h1>
          <p className="text-sm text-slate-400">{error || 'Registration record was not found.'}</p>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/register" className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white cta-glow">
              Start Registration
            </Link>
            <Link to="/" className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5">
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[80vh] py-12 sm:py-16 bg-[#05070D]">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#60A5FA]">Step 2 of 2 · Secure Payment</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Complete Team Registration
          </h1>
          <p className="text-sm text-slate-400">
            Your team record has been saved as <span className="text-amber-300 font-medium">{registration.paymentStatus}</span> under Registration ID{' '}
            <span className="font-mono text-white font-semibold">{registration.registrationId}</span>.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {gatewayNotice && (
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-100 space-y-1">
            <p className="font-semibold text-amber-200">Payment Gateway Setup Required</p>
            <p className="text-amber-100/90">{gatewayNotice}</p>
            <p className="text-xs text-amber-200/80 pt-1">
              No payment has been charged and no fake success state is used. Once server keys are configured, return here to complete verified checkout.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <section className="md:col-span-7 glass-surface rounded-2xl p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Team &amp; Payment Breakdown</h2>
            <dl className="divide-y divide-white/10 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Registration ID</dt>
                <dd className="font-mono font-semibold text-white">{registration.registrationId}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Team Name</dt>
                <dd className="font-medium text-white">{registration.teamInfo.teamName}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Team Leader</dt>
                <dd className="text-white">{registration.teamInfo.leaderName}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Participants</dt>
                <dd className="font-mono tabular-nums text-white">{registration.members.length}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Payment Status</dt>
                <dd className="font-medium text-amber-300">{registration.paymentStatus}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Registration Fee</dt>
                <dd className="font-mono tabular-nums text-white">{formatInr(registration.feeBreakdown.baseAmountInr)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-400">Applicable Taxes ({registration.feeBreakdown.taxPercent}%)</dt>
                <dd className="font-mono tabular-nums text-white">{formatInr(registration.feeBreakdown.taxAmountInr)}</dd>
              </div>
              <div className="flex justify-between pt-3.5 text-base font-bold">
                <dt className="text-white">Total Amount Payable</dt>
                <dd className="font-mono tabular-nums text-[#93C5FD]">
                  {formatInr(registration.feeBreakdown.totalAmountInr)}
                </dd>
              </div>
            </dl>
          </section>

          <aside className="md:col-span-5 glass-surface rounded-2xl p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-5 w-5 text-[#60A5FA]" />
                <span>Razorpay Secure Checkout</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Payments are verified strictly on the server using HMAC-SHA256 signatures and webhook reconciliation. Secret keys are never exposed in the browser.
              </p>

              <div className="space-y-2 pt-1 text-xs text-slate-300">
                <div className="flex items-center gap-2.5"><Smartphone className="h-4 w-4 text-[#93C5FD]" /><span>UPI (GPay, PhonePe, Paytm, BHIM)</span></div>
                <div className="flex items-center gap-2.5"><CreditCard className="h-4 w-4 text-[#93C5FD]" /><span>Debit &amp; Credit Cards</span></div>
                <div className="flex items-center gap-2.5"><Landmark className="h-4 w-4 text-[#93C5FD]" /><span>Net Banking</span></div>
                <div className="flex items-center gap-2.5"><Wallet className="h-4 w-4 text-[#93C5FD]" /><span>Supported Wallets</span></div>
              </div>

              {config.razorpayConfigured ? (
                <div className="flex items-center gap-2 text-xs text-emerald-300 pt-1">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Gateway ready ({config.razorpayMode} mode)</span>
                </div>
              ) : (
                <div className="text-xs text-amber-300 pt-1">
                  Gateway keys pending server configuration
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handlePayNow}
                disabled={processing}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white cta-glow disabled:opacity-60"
              >
                {processing && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Pay {formatInr(registration.feeBreakdown.totalAmountInr)} via Razorpay</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPendingSlip}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Download Registration Slip (PDF)</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
