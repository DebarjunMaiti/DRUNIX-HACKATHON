import type {
  EventConfig,
  FaqItem,
  HackathonTheme,
  PaymentSummary,
  PrizeItem,
  ScheduleItem,
  TeamMember,
} from './types.ts';

export const DEFAULT_EVENT_CONFIG: EventConfig = {
  eventName: 'DRUNIX HACKATHON 2026',
  tagline: 'Innovate. Build. Collaborate. Transform.',
  eventDateIso: '2027-02-20T09:00:00+05:30',
  eventEndDateIso: '2027-02-21T21:00:00+05:30',
  venue: 'DRUNIX Innovation Campus, Bengaluru & Online Track',
  mode: 'Hybrid (In-Person & Virtual)',
  minTeamSize: 1,
  maxTeamSize: 4,
  registrationFeeInr: 3000,
  feeMode: 'PER_TEAM',
  taxPercent: 28,
  registrationOpen: true,
  supportEmail: 'hello@drunix2026.org',
  supportPhone: '+91 98000 20260',
  prizePoolTotal: '₹5,00,000',
};

export const HACKATHON_THEMES: HackathonTheme[] = [
  {
    id: 'ai-ml',
    index: '01',
    title: 'Artificial Intelligence & Machine Learning',
    shortTitle: 'AI & ML',
    description:
      'Build applied intelligence systems, multi-modal agents, edge inference pipelines, and domain-specific models that solve measurable real-world problems.',
    focusAreas: ['Applied LLMs', 'Computer Vision', 'Edge Inference'],
    imageUrl: '/src/assets/images/theme_ai_neural_1797685281798.jpg',
    featured: true,
  },
  {
    id: 'cybersecurity',
    index: '02',
    title: 'Cybersecurity',
    shortTitle: 'Cybersecurity',
    description:
      'Design zero-trust architectures, automated threat detection engines, privacy-preserving authentication flows, and resilient infrastructure defense tools.',
    focusAreas: ['Zero Trust', 'Threat Detection', 'AppSec'],
    imageUrl: '/src/assets/images/theme_cyber_shield_1797685285642.jpg',
    featured: true,
  },
  {
    id: 'blockchain',
    index: '03',
    title: 'Blockchain',
    shortTitle: 'Blockchain',
    description:
      'Engineer verifiable digital identity, transparent supply-chain registries, programmable settlement rails, and decentralized governance tooling.',
    focusAreas: ['Digital Identity', 'Smart Contracts', 'Verification'],
    imageUrl: '/src/assets/images/theme_blockchain_nodes_1797685285113.jpg',
    featured: false,
  },
  {
    id: 'web-dev',
    index: '04',
    title: 'Web Development',
    shortTitle: 'Web Dev',
    description:
      'Craft high-performance collaborative web platforms, local-first productivity tools, developer utilities, and accessible progressive web apps.',
    focusAreas: ['Local-First Apps', 'DevTools', 'Accessibility'],
    svgVariant: 'web',
  },
  {
    id: 'fintech',
    index: '05',
    title: 'FinTech',
    shortTitle: 'FinTech',
    description:
      'Reinvent inclusive banking, automated compliance, fraud analytics, micro-lending risk scoring, and real-time merchant treasury workflows.',
    focusAreas: ['Fraud Analytics', 'Payments', 'Inclusion'],
    svgVariant: 'fintech',
  },
  {
    id: 'healthtech',
    index: '06',
    title: 'Healthcare Technology',
    shortTitle: 'HealthTech',
    description:
      'Create diagnostic decision aids, remote patient monitoring dashboards, clinical triage systems, and interoperable medical record platforms.',
    focusAreas: ['Diagnostics', 'Triage', 'Remote Care'],
    svgVariant: 'health',
  },
  {
    id: 'iot',
    index: '07',
    title: 'IoT & Smart Systems',
    shortTitle: 'IoT & Smart',
    description:
      'Connect embedded sensors, predictive maintenance telemetry, smart energy grids, and urban mobility automation with cloud orchestration.',
    focusAreas: ['Sensor Telemetry', 'Smart Energy', 'Robotics'],
    svgVariant: 'iot',
  },
  {
    id: 'open-innovation',
    index: '08',
    title: 'Open Innovation',
    shortTitle: 'Open Track',
    description:
      'Have an unconventional thesis that spans climate tech, education, civic infrastructure, or developer ergonomics? Bring your sharpest prototype here.',
    focusAreas: ['Climate Tech', 'EdTech', 'Civic Impact'],
    svgVariant: 'open',
  },
];

export const EVENT_SCHEDULE: ScheduleItem[] = [
  {
    day: 'Day 1',
    dateLabel: 'Feb 20, 2027',
    time: '08:00 AM',
    title: 'Participant Check-In & Registration Desk',
    description: 'ID verification, team kit distribution, network onboarding, and workspace assignment.',
    location: 'Main Atrium',
    phase: 'Registration',
  },
  {
    day: 'Day 1',
    dateLabel: 'Feb 20, 2027',
    time: '09:30 AM',
    title: 'Opening Inauguration & Keynote',
    description: 'Welcome address, track problem statement reveal, judging rubric walkthrough, and partner briefing.',
    location: 'Main Auditorium',
    phase: 'Inauguration',
  },
  {
    day: 'Day 1',
    dateLabel: 'Feb 20, 2027',
    time: '11:00 AM',
    title: 'Hacking Session I Begins',
    description: 'The 36-hour engineering sprint officially opens. Architecture planning, repo setup, and initial prototyping.',
    location: 'Hacking Floor A & B',
    phase: 'Coding',
  },
  {
    day: 'Day 1',
    dateLabel: 'Feb 20, 2027',
    time: '04:30 PM',
    title: 'Mentor Office Hours – Round 1',
    description: 'One-on-one architecture critiques with engineers and founders covering feasibility and scope.',
    location: 'Mentor Bays 1–8',
    phase: 'Mentoring',
  },
  {
    day: 'Day 2',
    dateLabel: 'Feb 21, 2027',
    time: '12:00 AM',
    title: 'Midnight Checkpoint & Lightning Demos',
    description: 'Optional progress checkpoint with energy refreshments and debugging clinics for stubborn bottlenecks.',
    location: 'Hacking Floor A',
    phase: 'Coding',
  },
  {
    day: 'Day 2',
    dateLabel: 'Feb 21, 2027',
    time: '09:00 AM',
    title: 'Mentor Office Hours – Round 2',
    description: 'UX polish, deployment readiness, and demo storytelling feedback before final code freeze.',
    location: 'Mentor Bays 1–8',
    phase: 'Mentoring',
  },
  {
    day: 'Day 2',
    dateLabel: 'Feb 21, 2027',
    time: '03:00 PM',
    title: 'Final Project Submission Deadline',
    description: 'Git repository freeze, working deployment link, architecture notes, and 2-minute video walkthrough upload.',
    location: 'Submission Portal',
    phase: 'Submission',
  },
  {
    day: 'Day 3',
    dateLabel: 'Feb 21, 2027',
    time: '04:30 PM',
    title: 'Technical Judging & Live Demos',
    description: 'Top shortlisted teams present live working builds before the engineering and industry judging panel.',
    location: 'Main Auditorium',
    phase: 'Judging',
  },
  {
    day: 'Day 3',
    dateLabel: 'Feb 21, 2027',
    time: '07:30 PM',
    title: 'Closing Ceremony & Prize Distribution',
    description: 'Track winners, special recognition awards, grant announcements, and official closing remarks.',
    location: 'Main Auditorium',
    phase: 'Awards',
  },
];

export const PRIZE_TIERS: PrizeItem[] = [
  {
    rank: 'First Prize',
    title: 'Grand Champion',
    amount: '₹2,00,000',
    description: 'Awarded to the highest-scoring overall build demonstrating deep engineering rigor, originality, and working execution.',
    perks: ['Cash Prize & Trophy', 'Cloud & API Credits', 'Fast-Track Incubator Review'],
    highlight: true,
  },
  {
    rank: 'Second Prize',
    title: 'First Runner-Up',
    amount: '₹1,25,000',
    description: 'Recognizing a standout solution with exceptional technical architecture, product clarity, and live demo performance.',
    perks: ['Cash Prize & Plaque', 'Developer Hardware Kit', '1:1 Industry Mentorship'],
  },
  {
    rank: 'Third Prize',
    title: 'Second Runner-Up',
    amount: '₹75,000',
    description: 'Celebrating a high-impact prototype that pairs clean software craftsmanship with compelling problem validation.',
    perks: ['Cash Prize & Plaque', 'Annual Dev Tool Licenses', 'Featured Community Spotlight'],
  },
  {
    rank: 'Special Recognition',
    title: 'Track & Jury Awards',
    amount: '₹1,00,000',
    description: 'Distributed across four focused recognitions for outstanding domain craft and emerging builder teams.',
    perks: ['Best AI & ML Build', 'Best Cybersecurity Solution', 'Best UI & Accessibility', 'Rising Freshman Team'],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Eligibility',
    question: 'Who is eligible to participate in DRUNIX Hackathon 2026?',
    answer:
      'Undergraduate, postgraduate, and PhD students from any recognized college or university, as well as independent early-career developers, may register. Cross-college teams are welcome.',
  },
  {
    category: 'Teams',
    question: 'What are the team size limits?',
    answer:
      'Teams can have between 1 and 4 participants by default (exact limits are configurable by the organizing committee in the event settings). The team leader is counted as the first team member.',
  },
  {
    category: 'Registration',
    question: 'How does the registration fee and payment verification work?',
    answer:
      'After completing the 4-step registration form, your team receives a unique Registration ID in Pending status. You are redirected to our secure Razorpay checkout supporting UPI, Debit Card, Credit Card, Net Banking, and Wallets. Registrations are marked Paid strictly after cryptographic server-side signature verification.',
  },
  {
    category: 'Receipts',
    question: 'Will we receive an official confirmation email and receipt?',
    answer:
      'Yes. Once payment is verified on the server, you can immediately download both your Registration Receipt and Payment Receipt as PDF documents from the confirmation page, and a copy is emailed via our mail server when SMTP is configured.',
  },
  {
    category: 'Rules',
    question: 'Do we retain intellectual property for our project?',
    answer:
      'Yes. Teams retain 100% ownership of the code, models, and designs created during DRUNIX Hackathon 2026. All submitted repositories must be newly authored during the official coding window.',
  },
  {
    category: 'Format',
    question: 'Is the event conducted in-person or online?',
    answer:
      'DRUNIX Hackathon 2026 runs in a hybrid format with an in-person campus arena in Bengaluru and a dedicated virtual participation track with full mentor support and live judging.',
  },
];

export function calculateRegistrationFee(
  unitFeeInr: number,
  taxPercent: number,
  participantCount: number,
  feeMode: 'PER_TEAM' | 'PER_MEMBER' = 'PER_TEAM'
): PaymentSummary {
  const safeCount = Math.max(1, Math.floor(participantCount));
  const safeUnitFee = Math.max(0, Number(unitFeeInr) || 0);
  const safeTaxPercent = Math.max(0, Number(taxPercent) || 0);

  const baseAmountInr =
    feeMode === 'PER_MEMBER' ? roundCurrency(safeUnitFee * safeCount) : roundCurrency(safeUnitFee);
  const taxAmountInr = roundCurrency((baseAmountInr * safeTaxPercent) / 100);
  const totalAmountInr = roundCurrency(baseAmountInr + taxAmountInr);

  return {
    baseAmountInr,
    taxAmountInr,
    taxPercent: safeTaxPercent,
    totalAmountInr,
    currency: 'INR',
    participantCount: safeCount,
    feeMode,
    unitFeeInr: safeUnitFee,
  };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function generateRegistrationId(existingIds?: Set<string>): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      const idx = Math.floor(Math.random() * alphabet.length);
      suffix += alphabet[idx];
    }
    const candidate = `DRX-2026-${suffix}`;
    if (!existingIds || !existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `DRX-2026-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export function findDuplicateMemberEmails(members: Pick<TeamMember, 'email'>[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const member of members) {
    const normalized = member.email.trim().toLowerCase();
    if (!normalized) continue;
    if (seen.has(normalized)) {
      duplicates.add(normalized);
    } else {
      seen.add(normalized);
    }
  }
  return Array.from(duplicates);
}

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection characters
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function getCountdownParts(targetIso: string, nowMs: number = Date.now()) {
  const targetMs = new Date(targetIso).getTime();
  const diff = Math.max(0, Number.isFinite(targetMs) ? targetMs - nowMs : 0);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days,
    hours,
    minutes,
    seconds,
    isExpired: diff === 0,
  };
}
