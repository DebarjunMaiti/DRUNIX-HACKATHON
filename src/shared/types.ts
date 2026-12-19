export type PaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

export interface EventConfig {
  eventName: string;
  tagline: string;
  eventDateIso: string;
  eventEndDateIso: string;
  venue: string;
  mode: string;
  minTeamSize: number;
  maxTeamSize: number;
  registrationFeeInr: number;
  feeMode: 'PER_TEAM' | 'PER_MEMBER';
  taxPercent: number;
  registrationOpen: boolean;
  supportEmail: string;
  supportPhone: string;
  prizePoolTotal: string;
  razorpayConfigured?: boolean;
  razorpayMode?: 'test' | 'live' | 'unconfigured';
  databaseMode?: 'mongodb' | 'memory';
  smtpConfigured?: boolean;
}

export interface TeamInfo {
  teamName: string;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
  college: string;
  department: string;
  course: string;
  yearOfStudy: string;
  city: string;
  state: string;
}

export interface TeamMember {
  fullName: string;
  email: string;
  phone: string;
  collegeId: string;
  department: string;
  yearOfStudy: string;
  isLeader?: boolean;
}

export interface AdditionalInfo {
  preferredTheme: string;
  technicalSkills: string;
  programmingLanguages: string;
  hasPreviousExperience: 'Yes' | 'No';
  githubUrl?: string;
  linkedinUrl?: string;
  projectIdea?: string;
}

export interface TermsAcceptance {
  participantDeclaration: boolean;
  rulesAccepted: boolean;
  privacyAccepted: boolean;
  termsAccepted: boolean;
  accuracyConfirmed: boolean;
}

export interface PaymentSummary {
  baseAmountInr: number;
  taxAmountInr: number;
  taxPercent: number;
  totalAmountInr: number;
  currency: 'INR';
  participantCount: number;
  feeMode: 'PER_TEAM' | 'PER_MEMBER';
  unitFeeInr: number;
}

export interface PaymentRecord {
  orderId?: string;
  paymentId?: string;
  signatureVerified: boolean;
  method?: string;
  status: PaymentStatus;
  amountInr: number;
  currency: 'INR';
  paidAt?: string;
  webhookVerified?: boolean;
  failureReason?: string;
}

export interface RegistrationRecord {
  registrationId: string;
  teamInfo: TeamInfo;
  members: TeamMember[];
  additionalInfo: AdditionalInfo;
  terms: TermsAcceptance;
  feeBreakdown: PaymentSummary;
  paymentStatus: PaymentStatus;
  payment: PaymentRecord;
  createdAt: string;
  updatedAt: string;
  emailSent?: boolean;
  adminNotes?: string;
  receiptToken?: string;
}

export interface AdminDashboardStats {
  totalRegistrations: number;
  paidRegistrations: number;
  pendingRegistrations: number;
  failedOrCancelled: number;
  refundedRegistrations: number;
  totalParticipants: number;
  totalRevenueInr: number;
}

export interface AdminUserPublic {
  email: string;
  name: string;
  role: 'SUPER_ADMIN' | 'ORGANIZER';
  createdAt: string;
}

export interface HackathonTheme {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  description: string;
  focusAreas: string[];
  imageUrl?: string;
  svgVariant?: 'web' | 'fintech' | 'health' | 'iot' | 'open';
  featured?: boolean;
}

export interface ScheduleItem {
  day: 'Day 1' | 'Day 2' | 'Day 3';
  dateLabel: string;
  time: string;
  title: string;
  description: string;
  location: string;
  phase: string;
}

export interface PrizeItem {
  rank: string;
  title: string;
  amount: string;
  description: string;
  perks: string[];
  highlight?: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
  category: string;
}
