import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  EVENT_SCHEDULE,
  FAQ_ITEMS,
  HACKATHON_THEMES,
  PRIZE_TIERS,
  formatInr,
} from '../shared/hackathonLogic';
import { CountdownTimer } from '../components/CountdownTimer';
import { ThemeArtwork } from '../components/ThemeArtwork';

const DAYS: Array<'Day 1' | 'Day 2' | 'Day 3'> = ['Day 1', 'Day 2', 'Day 3'];

export function HomePage() {
  const { config } = useAppContext();
  const [activeDay, setActiveDay] = useState<'Day 1' | 'Day 2' | 'Day 3'>('Day 1');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredSchedule = EVENT_SCHEDULE.filter((item) => item.day === activeDay);

  const markImageFailed = (src: string) => {
    setFailedImages((prev) => ({ ...prev, [src]: true }));
  };

  return (
    <main className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative min-h-[82vh] flex items-center border-b border-white/10">
        <div className="absolute inset-0 bg-[#05070D]">
          {!failedImages['hero'] && (
            <img
              src="/src/assets/images/hero_drunix_arena_1797685282511.jpg"
              alt="DRUNIX Hackathon 2026 main auditorium stage"
              referrerPolicy="no-referrer"
              onError={() => markImageFailed('hero')}
              className="h-full w-full object-cover object-center opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#05070D] via-[#05070D]/86 to-[#05070D]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05070D] via-transparent to-[#05070D]/60" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-1/4 h-96 w-96 rounded-full bg-[#2563EB]/18 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#7C3AED]/16 blur-[120px]"
          />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8 py-20 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl space-y-6"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-[#93C5FD]">
              <span>February 20–21, 2027</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{config.mode}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Bengaluru, India</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold leading-[1.04] tracking-tight text-white">
              {config.eventName}
            </h1>

            <p className="font-display text-lg sm:text-2xl font-medium tracking-tight text-[#C4B5FD]">
              {config.tagline}
            </p>

            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-slate-300">
              Join students, engineers, and product builders for 36 focused hours of shipping real prototypes across eight high-impact engineering tracks, backed by industry mentors and a {config.prizePoolTotal} prize pool.
            </p>

            <div className="pt-2">
              <CountdownTimer targetIso={config.eventDateIso} />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white cta-glow whitespace-nowrap shrink-0"
              >
                <span>Register Now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#about"
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10 hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
              >
                Explore Event
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="relative py-20 lg:py-28 border-b border-white/10 bg-[#070B16]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-semibold text-[#60A5FA]">About the Hackathon</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Built for teams who prefer shipping over slide decks.
              </h2>
              <p className="text-base leading-relaxed text-slate-300">
                DRUNIX Hackathon 2026 brings together ambitious university students, open-source contributors, and early-career developers to turn bold technical hypotheses into working, demonstrable software and connected systems.
              </p>
              <p className="text-base leading-relaxed text-slate-400">
                Every team receives dedicated architecture mentorship, cloud credits from participating partners, structured checkpoints, and transparent evaluation by practicing engineers. Whether competing in person or via our virtual track, you retain full intellectual property for everything you create.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/10 bg-[#0C1326]">
                {!failedImages['about'] ? (
                  <img
                    src="/src/assets/images/about_builders_night_1797685285346.jpg"
                    alt="Developers collaborating on laptops inside a modern glass innovation hall"
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed('about')}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#0C1326] to-[#1E1B4B] p-8 text-center">
                    <p className="font-display text-xl text-slate-300">36 Hours of Collaborative Engineering</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/70 via-transparent to-transparent" />
              </div>
            </div>
          </div>

          {/* 4-Column Snapshot Row */}
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-white/10 pt-10 lg:grid-cols-4">
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">36 Hours</div>
              <div className="mt-1 text-sm text-slate-400">Continuous building sprint</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {config.minTeamSize}–{config.maxTeamSize}
              </div>
              <div className="mt-1 text-sm text-slate-400">Members per team</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {config.prizePoolTotal}
              </div>
              <div className="mt-1 text-sm text-slate-400">Total prize pool (tentative)</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {formatInr(config.registrationFeeInr)}
              </div>
              <div className="mt-1 text-sm text-slate-400">
                {config.feeMode === 'PER_MEMBER' ? 'Base fee per participant' : 'Base fee per team'} (+{config.taxPercent}% tax)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HACKATHON THEMES */}
      <section id="themes" className="relative py-20 lg:py-28 border-b border-white/10 bg-[#05070D] subtle-grid">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm font-semibold text-[#60A5FA]">Hackathon Themes</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Eight tracks spanning software, security, and systems.
            </h2>
            <p className="text-base text-slate-400">
              Select your preferred track during registration. Final problem statements and partner challenges are unveiled at opening inauguration.
            </p>
          </div>

          {/* Featured Row: 2 marquee tracks */}
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
            {HACKATHON_THEMES.slice(0, 2).map((theme) => (
              <article
                key={theme.id}
                className="glass-surface glass-surface-hover flex flex-col overflow-hidden rounded-2xl"
              >
                {theme.imageUrl && !failedImages[theme.id] && (
                  <div className="relative h-56 w-full overflow-hidden border-b border-white/10 bg-[#090F1E]">
                    <img
                      src={theme.imageUrl}
                      alt={theme.title}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(theme.id)}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1F] via-transparent to-transparent" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="font-mono text-xs font-medium text-[#93C5FD] tabular-nums">
                    {theme.index}. Track
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-white">
                    {theme.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-400">
                    {theme.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-400">
                    {theme.focusAreas.join(' · ')}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Remaining 6 tracks: balanced 3x2 grid with uniform header height */}
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {HACKATHON_THEMES.slice(2).map((theme) => (
              <article
                key={theme.id}
                className="glass-surface glass-surface-hover flex flex-col overflow-hidden rounded-2xl"
              >
                {theme.imageUrl && !failedImages[theme.id] ? (
                  <div className="relative h-36 w-full overflow-hidden border-b border-white/10 bg-[#090F1E]">
                    <img
                      src={theme.imageUrl}
                      alt={theme.title}
                      referrerPolicy="no-referrer"
                      onError={() => markImageFailed(theme.id)}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1F] via-transparent to-transparent" />
                  </div>
                ) : (
                  theme.svgVariant && (
                    <div className="flex h-36 items-center justify-center border-b border-white/10 bg-[#090F1E]/80 px-4">
                      <ThemeArtwork variant={theme.svgVariant} />
                    </div>
                  )
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="font-mono text-xs font-medium text-[#93C5FD] tabular-nums">
                    {theme.index}. Track
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {theme.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-400">
                    {theme.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-400">
                    {theme.focusAreas.join(' · ')}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* EVENT SCHEDULE */}
      <section id="schedule" className="py-20 lg:py-28 border-b border-white/10 bg-[#070B16]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl space-y-3">
              <p className="text-sm font-semibold text-[#60A5FA]">Event Schedule</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Timeline from check-in to awards.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Event schedule days"
              className="inline-flex rounded-lg border border-white/10 bg-[#0B1224] p-1 self-start sm:self-auto"
            >
              {DAYS.map((day) => {
                const active = activeDay === day;
                return (
                  <button
                    key={day}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveDay(day)}
                    className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-12 divide-y divide-white/10 border-t border-b border-white/10">
            {filteredSchedule.map((item) => (
              <div
                key={`${item.day}-${item.time}-${item.title}`}
                className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12 md:items-start hover:bg-white/[0.02] transition-colors px-2 sm:px-4"
              >
                <div className="md:col-span-3 space-y-1">
                  <div className="font-mono text-base font-semibold text-white tabular-nums">
                    {item.time}
                  </div>
                  <div className="text-xs text-slate-400">
                    {item.dateLabel} · {item.phase}
                  </div>
                </div>
                <div className="md:col-span-6 space-y-1.5">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </div>
                <div className="md:col-span-3 md:text-right text-sm text-slate-300">
                  {item.location}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Schedule timestamps reflect tentative Indian Standard Time (IST) allocations and may be adjusted prior to kickoff.
          </p>
        </div>
      </section>

      {/* PRIZES AND REWARDS */}
      <section id="prizes" className="relative py-20 lg:py-28 border-b border-white/10 bg-[#05070D]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-[600px] rounded-full bg-[#7C3AED]/10 blur-[140px]"
        />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-semibold text-[#60A5FA]">Prizes &amp; Rewards</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Recognizing technical depth and real execution.
            </h2>
            <p className="text-base text-slate-400">
              All participating teams completing final submission receive verified certificates. Final prize allocations are confirmed ahead of inauguration.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PRIZE_TIERS.map((prize) => (
              <div
                key={prize.rank}
                className={`rounded-2xl p-6 flex flex-col ${
                  prize.highlight
                    ? 'border border-[#3B82F6]/50 bg-gradient-to-b from-[#132248]/90 to-[#0C1226]/95'
                    : 'glass-surface'
                }`}
              >
                <div className="text-xs font-semibold text-[#93C5FD]">
                  {prize.rank}
                </div>
                <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
                  {prize.amount}
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                  {prize.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-400 flex-1">
                  {prize.description}
                </p>
                <ul className="mt-6 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
                  {prize.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-[#60A5FA] mt-0.5">—</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-20 lg:py-28 border-b border-white/10 bg-[#070B16]">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="text-center space-y-3">
            <p className="text-sm font-semibold text-[#60A5FA]">FAQ</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Answers before you assemble your team.
            </h2>
          </div>

          <div className="mt-12 divide-y divide-white/10 border-t border-b border-white/10">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left hover:text-white transition-colors"
                  >
                    <span className="font-display text-base sm:text-lg font-medium text-white">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#60A5FA]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-sm leading-relaxed text-slate-400">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT & FINAL CTA */}
      <section className="py-20 lg:py-24 bg-[#05070D]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="glass-surface rounded-2xl p-8 sm:p-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Ready to compete at {config.eventName}?
              </h2>
              <p className="text-base text-slate-300 max-w-xl">
                {config.registrationOpen
                  ? 'Complete your team profile in four concise steps and secure your registration via our verified online payment portal.'
                  : 'Registrations are currently paused by the organizing committee. Reach out to our team below for assistance.'}
              </p>
              <div className="pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white cta-glow whitespace-nowrap"
                >
                  <span>Start Team Registration</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-white/10 pt-6 lg:pt-0 lg:pl-10 text-sm text-slate-300">
              <h3 className="font-display text-base font-semibold text-white">Organizer Desk</h3>
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-[#60A5FA] mt-0.5 shrink-0" />
                <a href={`mailto:${config.supportEmail}`} className="hover:text-white transition-colors">
                  {config.supportEmail}
                </a>
              </div>
              <div className="flex items-start gap-3 tabular-nums">
                <Phone className="h-4 w-4 text-[#60A5FA] mt-0.5 shrink-0" />
                <span>{config.supportPhone}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#60A5FA] mt-0.5 shrink-0" />
                <span className="text-slate-400">{config.venue}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
