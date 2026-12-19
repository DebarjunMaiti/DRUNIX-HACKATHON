import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s-]{10,15}$/;

export function isSafeHttpUrl(url?: string): boolean {
  if (!url || url.trim() === '') return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const teamInfoSchema = z.object({
  teamName: z.string().trim().min(2, 'Team name must be at least 2 characters').max(60, 'Team name is too long'),
  leaderName: z.string().trim().min(2, 'Leader full name is required').max(80),
  leaderEmail: z.string().trim().email('Enter a valid email address').max(120),
  leaderPhone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
  college: z.string().trim().min(3, 'College or university name is required').max(140),
  department: z.string().trim().min(2, 'Department is required').max(80),
  course: z.string().trim().min(2, 'Course or degree is required').max(80),
  yearOfStudy: z.string().trim().min(1, 'Select current year of study').max(40),
  city: z.string().trim().min(2, 'City is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
});

export const teamMemberSchema = z.object({
  fullName: z.string().trim().min(2, 'Member name is required').max(80),
  email: z.string().trim().email('Enter a valid email address').max(120),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number'),
  collegeId: z.string().trim().min(2, 'College ID or roll number is required').max(50),
  department: z.string().trim().min(2, 'Department is required').max(80),
  yearOfStudy: z.string().trim().min(1, 'Select year of study').max(40),
  isLeader: z.boolean().optional(),
});

export const additionalInfoSchema = z.object({
  preferredTheme: z.string().trim().min(2, 'Select a preferred hackathon theme').max(80),
  technicalSkills: z.string().trim().min(2, 'List at least one technical skill').max(300),
  programmingLanguages: z.string().trim().min(1, 'List at least one programming language').max(200),
  hasPreviousExperience: z.enum(['Yes', 'No']),
  githubUrl: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(''))
    .refine((val) => isSafeHttpUrl(val), 'GitHub URL must start with https:// or http://'),
  linkedinUrl: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(''))
    .refine((val) => isSafeHttpUrl(val), 'LinkedIn URL must start with https:// or http://'),
  projectIdea: z.string().trim().max(1200).optional().or(z.literal('')),
});

export const termsSchema = z.object({
  participantDeclaration: z.literal(true, { message: 'Accept the participant declaration' }),
  rulesAccepted: z.literal(true, { message: 'Accept the hackathon rules and regulations' }),
  privacyAccepted: z.literal(true, { message: 'Accept the privacy policy' }),
  termsAccepted: z.literal(true, { message: 'Accept the terms and conditions' }),
  accuracyConfirmed: z.literal(true, { message: 'Confirm that submitted details are accurate' }),
});

export const createRegistrationSchema = z.object({
  teamInfo: teamInfoSchema,
  members: z.array(teamMemberSchema).min(1, 'At least one team member is required').max(10),
  additionalInfo: additionalInfoSchema,
  terms: termsSchema,
});

export const eventConfigUpdateSchema = z.object({
  eventName: z.string().trim().min(3).max(80).optional(),
  tagline: z.string().trim().min(3).max(120).optional(),
  eventDateIso: z.string().trim().min(10).max(40).optional(),
  eventEndDateIso: z.string().trim().min(10).max(40).optional(),
  venue: z.string().trim().min(3).max(160).optional(),
  mode: z.string().trim().min(2).max(60).optional(),
  minTeamSize: z.number().int().min(1).max(6).optional(),
  maxTeamSize: z.number().int().min(1).max(10).optional(),
  registrationFeeInr: z.number().min(0).max(50000).optional(),
  feeMode: z.enum(['PER_TEAM', 'PER_MEMBER']).optional(),
  taxPercent: z.number().min(0).max(30).optional(),
  registrationOpen: z.boolean().optional(),
  supportEmail: z.string().trim().email().optional(),
  supportPhone: z.string().trim().min(8).max(20).optional(),
  prizePoolTotal: z.string().trim().min(2).max(40).optional(),
});

export const adminSetupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().email('Valid email is required').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(120),
  password: z.string().min(1, 'Password is required').max(128),
});

export const paymentStatusUpdateSchema = z.object({
  paymentStatus: z.enum(['PENDING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED']),
  adminNotes: z.string().trim().max(500).optional(),
});
