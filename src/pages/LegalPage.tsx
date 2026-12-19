import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const { config } = useAppContext();
  const isPrivacy = type === 'privacy';

  return (
    <main className="min-h-[75vh] py-14 sm:py-20 bg-[#05070D]">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-8">
        <div className="space-y-3">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h1>
          <p className="text-sm text-slate-400">
            Last updated: December 2026 · {config.eventName}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-slate-300">
          {isPrivacy ? (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">1. Information We Collect</h2>
                <p>
                  When you register a team for {config.eventName}, we collect team identifiers, team leader and member names, institutional email addresses, mobile numbers, college IDs, academic details, preferred tracks, optional GitHub/LinkedIn URLs, and payment transaction references.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">2. How We Use Your Data</h2>
                <p>
                  Registration data is used solely to verify participant eligibility, assign hackathon tracks and mentorship, issue official PDF receipts, reconcile payments, and communicate event logistics. We never sell participant data to third parties.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">3. Payment Data Security</h2>
                <p>
                  All payment instruments (UPI, cards, net banking, wallets) are handled directly by Razorpay. DRUNIX servers never store card numbers, CVVs, or UPI PINs and only record order IDs, payment IDs, amounts, and cryptographic verification flags.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">4. Contact for Data Requests</h2>
                <p>
                  To request corrections or removal of your registration record, email our organizing committee at{' '}
                  <a href={`mailto:${config.supportEmail}`} className="text-[#60A5FA] underline underline-offset-2">
                    {config.supportEmail}
                  </a>.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">1. Eligibility &amp; Team Composition</h2>
                <p>
                  Participants must meet the published team-size limits ({config.minTeamSize}–{config.maxTeamSize} members) and supply verifiable college or developer credentials during registration and check-in.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">2. Original Work &amp; Intellectual Property</h2>
                <p>
                  All submitted code, models, and designs must be authored during the official hackathon coding window. Open-source libraries and public APIs are permitted with proper attribution. Teams retain full intellectual property ownership of their submissions.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">3. Registration Fees &amp; Verification</h2>
                <p>
                  Submitting the registration form saves your team in Pending Payment status. A seat is confirmed only after payment signature verification succeeds on the backend server. Refunds, where applicable due to duplicate charges or event cancellation, are processed back to the original payment method.
                </p>
              </section>
              <section className="space-y-2">
                <h2 className="font-display text-lg font-semibold text-white">4. Code of Conduct</h2>
                <p>
                  Harassment, plagiarism, falsified credentials, or attempts to compromise event infrastructure will result in immediate disqualification without refund.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
