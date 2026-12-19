import mongoose from 'mongoose';
import {
  DEFAULT_EVENT_CONFIG,
  calculateRegistrationFee,
} from '../src/shared/hackathonLogic.ts';
import type {
  AdminDashboardStats,
  AdminUserPublic,
  EventConfig,
  PaymentStatus,
  RegistrationRecord,
} from '../src/shared/types.ts';
import {
  AdminUserModel,
  EventConfigModel,
  PaymentModel,
  RegistrationModel,
  TeamMemberModel,
  TeamModel,
} from './models.ts';

export interface StoredAdminUser extends AdminUserPublic {
  id: string;
  passwordHash: string;
}

const memoryRegistrations = new Map<string, RegistrationRecord>();
const memoryAdmins = new Map<string, StoredAdminUser>();
let memoryConfig: EventConfig = { ...DEFAULT_EVENT_CONFIG };
let usingMongo = false;

seedMemoryPreviewData();

function seedMemoryPreviewData() {
  if (memoryRegistrations.size > 0) return;

  const sampleSeed: Array<{
    registrationId: string;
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
    theme: string;
    skills: string;
    languages: string;
    membersCount: number;
    paymentStatus: PaymentStatus;
    method?: string;
    orderId?: string;
    paymentId?: string;
    daysAgo: number;
  }> = [
    {
      registrationId: 'DRX-2026-K9M2V4',
      teamName: 'Vector Forge',
      leaderName: 'Ananya Nair',
      leaderEmail: 'ananya.nair@sample.edu',
      leaderPhone: '+919845011223',
      college: 'RV College of Engineering',
      department: 'Computer Science',
      course: 'B.E.',
      yearOfStudy: '3rd Year',
      city: 'Bengaluru',
      state: 'Karnataka',
      theme: 'Artificial Intelligence & Machine Learning',
      skills: 'PyTorch, LangChain, React, FastAPI',
      languages: 'Python, TypeScript, SQL',
      membersCount: 4,
      paymentStatus: 'SUCCESSFUL',
      method: 'UPI',
      orderId: 'order_sample_001',
      paymentId: 'pay_sample_001',
      daysAgo: 4,
    },
    {
      registrationId: 'DRX-2026-P4L7X8',
      teamName: 'ZeroTrust Labs',
      leaderName: 'Rohan Kulkarni',
      leaderEmail: 'rohan.k@sample.edu',
      leaderPhone: '+919820044556',
      college: 'NIT Surathkal',
      department: 'Information Technology',
      course: 'B.Tech',
      yearOfStudy: '4th Year',
      city: 'Mangaluru',
      state: 'Karnataka',
      theme: 'Cybersecurity',
      skills: 'eBPF, Rust, Kubernetes, Threat Modeling',
      languages: 'Rust, Go, Python',
      membersCount: 3,
      paymentStatus: 'SUCCESSFUL',
      method: 'Card',
      orderId: 'order_sample_002',
      paymentId: 'pay_sample_002',
      daysAgo: 3,
    },
    {
      registrationId: 'DRX-2026-R8N3Q2',
      teamName: 'LedgerPulse',
      leaderName: 'Priya Menon',
      leaderEmail: 'priya.menon@sample.edu',
      leaderPhone: '+919741088990',
      college: 'IIIT Hyderabad',
      department: 'Computer Science',
      course: 'B.Tech',
      yearOfStudy: '2nd Year',
      city: 'Hyderabad',
      state: 'Telangana',
      theme: 'FinTech',
      skills: 'Next.js, PostgreSQL, Risk Analytics, Stripe',
      languages: 'TypeScript, Python, Go',
      membersCount: 2,
      paymentStatus: 'PENDING',
      daysAgo: 2,
    },
    {
      registrationId: 'DRX-2026-W2C6B5',
      teamName: 'MedGrid Collective',
      leaderName: 'Siddharth Rao',
      leaderEmail: 'siddharth.r@sample.edu',
      leaderPhone: '+919900133445',
      college: 'VIT Vellore',
      department: 'Biomedical & AI',
      course: 'M.Tech',
      yearOfStudy: '1st Year',
      city: 'Vellore',
      state: 'Tamil Nadu',
      theme: 'Healthcare Technology',
      skills: 'FHIR, TensorFlow, Node.js, React',
      languages: 'Python, JavaScript, C++',
      membersCount: 4,
      paymentStatus: 'FAILED',
      orderId: 'order_sample_004',
      daysAgo: 1,
    },
  ];

  for (const item of sampleSeed) {
    const feeBreakdown = calculateRegistrationFee(
      DEFAULT_EVENT_CONFIG.registrationFeeInr,
      DEFAULT_EVENT_CONFIG.taxPercent,
      item.membersCount,
      DEFAULT_EVENT_CONFIG.feeMode
    );
    const createdAt = new Date(Date.now() - item.daysAgo * 86400000).toISOString();
    const members = Array.from({ length: item.membersCount }, (_, idx) => ({
      fullName: idx === 0 ? item.leaderName : `Member ${idx + 1} (${item.teamName})`,
      email: idx === 0 ? item.leaderEmail : `member${idx + 1}.${item.registrationId.slice(-4).toLowerCase()}@sample.edu`,
      phone: idx === 0 ? item.leaderPhone : `+9198000000${10 + idx}`,
      collegeId: `ID2026-${item.registrationId.slice(-4)}-${idx + 1}`,
      department: item.department,
      yearOfStudy: item.yearOfStudy,
      isLeader: idx === 0,
    }));

    memoryRegistrations.set(item.registrationId, {
      registrationId: item.registrationId,
      teamInfo: {
        teamName: item.teamName,
        leaderName: item.leaderName,
        leaderEmail: item.leaderEmail,
        leaderPhone: item.leaderPhone,
        college: item.college,
        department: item.department,
        course: item.course,
        yearOfStudy: item.yearOfStudy,
        city: item.city,
        state: item.state,
      },
      members,
      additionalInfo: {
        preferredTheme: item.theme,
        technicalSkills: item.skills,
        programmingLanguages: item.languages,
        hasPreviousExperience: item.membersCount > 2 ? 'Yes' : 'No',
        githubUrl: 'https://github.com/drunix-sample',
        projectIdea: `Sample seeded registration record for ${item.theme} preview inside the admin console.`,
      },
      terms: {
        participantDeclaration: true,
        rulesAccepted: true,
        privacyAccepted: true,
        termsAccepted: true,
        accuracyConfirmed: true,
      },
      feeBreakdown,
      paymentStatus: item.paymentStatus,
      payment: {
        orderId: item.orderId,
        paymentId: item.paymentId,
        signatureVerified: item.paymentStatus === 'SUCCESSFUL',
        method: item.method,
        status: item.paymentStatus,
        amountInr: feeBreakdown.totalAmountInr,
        currency: 'INR',
        paidAt: item.paymentStatus === 'SUCCESSFUL' ? createdAt : undefined,
        failureReason: item.paymentStatus === 'FAILED' ? 'Sample bank authorization declined' : undefined,
      },
      createdAt,
      updatedAt: createdAt,
      emailSent: item.paymentStatus === 'SUCCESSFUL',
    });
  }
}

export async function initDatabase(): Promise<'mongodb' | 'memory'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    usingMongo = false;
    seedMemoryPreviewData();
    return 'memory';
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    usingMongo = true;
    const existingConfig = await EventConfigModel.findOne({ key: 'default' }).lean();
    if (!existingConfig) {
      await EventConfigModel.create({ key: 'default', ...DEFAULT_EVENT_CONFIG });
    }
    return 'mongodb';
  } catch (err) {
    console.warn('[db] MongoDB connection failed, falling back to in-memory preview store:', (err as Error).message);
    usingMongo = false;
    seedMemoryPreviewData();
    return 'memory';
  }
}

export function isUsingMongo(): boolean {
  return usingMongo;
}

export async function getEventConfig(): Promise<EventConfig> {
  if (usingMongo) {
    const doc = await EventConfigModel.findOne({ key: 'default' }).lean<Record<string, unknown> | null>();
    if (doc) {
      return {
        eventName: String(doc.eventName ?? DEFAULT_EVENT_CONFIG.eventName),
        tagline: String(doc.tagline ?? DEFAULT_EVENT_CONFIG.tagline),
        eventDateIso: String(doc.eventDateIso ?? DEFAULT_EVENT_CONFIG.eventDateIso),
        eventEndDateIso: String(doc.eventEndDateIso ?? DEFAULT_EVENT_CONFIG.eventEndDateIso),
        venue: String(doc.venue ?? DEFAULT_EVENT_CONFIG.venue),
        mode: String(doc.mode ?? DEFAULT_EVENT_CONFIG.mode),
        minTeamSize: Number(doc.minTeamSize ?? DEFAULT_EVENT_CONFIG.minTeamSize),
        maxTeamSize: Number(doc.maxTeamSize ?? DEFAULT_EVENT_CONFIG.maxTeamSize),
        registrationFeeInr: Number(doc.registrationFeeInr ?? DEFAULT_EVENT_CONFIG.registrationFeeInr),
        feeMode: (doc.feeMode === 'PER_MEMBER' ? 'PER_MEMBER' : 'PER_TEAM'),
        taxPercent: Number(doc.taxPercent ?? DEFAULT_EVENT_CONFIG.taxPercent),
        registrationOpen: Boolean(doc.registrationOpen ?? DEFAULT_EVENT_CONFIG.registrationOpen),
        supportEmail: String(doc.supportEmail ?? DEFAULT_EVENT_CONFIG.supportEmail),
        supportPhone: String(doc.supportPhone ?? DEFAULT_EVENT_CONFIG.supportPhone),
        prizePoolTotal: String(doc.prizePoolTotal ?? DEFAULT_EVENT_CONFIG.prizePoolTotal),
      };
    }
  }
  return { ...memoryConfig };
}

export async function updateEventConfig(patch: Partial<EventConfig>): Promise<EventConfig> {
  const current = await getEventConfig();
  const next: EventConfig = { ...current, ...patch };
  if (next.minTeamSize > next.maxTeamSize) {
    next.maxTeamSize = next.minTeamSize;
  }
  if (usingMongo) {
    await EventConfigModel.findOneAndUpdate(
      { key: 'default' },
      { $set: { ...next, key: 'default' } },
      { upsert: true, new: true }
    );
  } else {
    memoryConfig = next;
  }
  return next;
}

export async function listAllRegistrationIds(): Promise<Set<string>> {
  if (usingMongo) {
    const docs = await RegistrationModel.find({}, { registrationId: 1 }).lean<Array<{ registrationId: string }>>();
    return new Set(docs.map((d) => d.registrationId));
  }
  return new Set(memoryRegistrations.keys());
}

export async function findDuplicateRegistration(
  teamName: string,
  memberEmails: string[]
): Promise<string | null> {
  const normalizedTeam = teamName.trim().toLowerCase();
  const normalizedEmails = new Set(memberEmails.map((e) => e.trim().toLowerCase()).filter(Boolean));

  const all = await listRegistrations();
  for (const reg of all) {
    if (reg.paymentStatus === 'CANCELLED' || reg.paymentStatus === 'REFUNDED') continue;
    if (reg.teamInfo.teamName.trim().toLowerCase() === normalizedTeam) {
      return `A team named "${reg.teamInfo.teamName}" is already registered (${reg.registrationId}).`;
    }
    for (const member of reg.members) {
      if (normalizedEmails.has(member.email.trim().toLowerCase())) {
        return `Email ${member.email} is already registered under team "${reg.teamInfo.teamName}" (${reg.registrationId}).`;
      }
    }
  }
  return null;
}

function normalizeMongoRegistration(doc: Record<string, unknown>): RegistrationRecord {
  return {
    registrationId: String(doc.registrationId),
    teamInfo: doc.teamInfo as RegistrationRecord['teamInfo'],
    members: (doc.members as RegistrationRecord['members']) ?? [],
    additionalInfo: doc.additionalInfo as RegistrationRecord['additionalInfo'],
    terms: doc.terms as RegistrationRecord['terms'],
    feeBreakdown: doc.feeBreakdown as RegistrationRecord['feeBreakdown'],
    paymentStatus: doc.paymentStatus as PaymentStatus,
    payment: doc.payment as RegistrationRecord['payment'],
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt ?? new Date().toISOString()),
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt ?? new Date().toISOString()),
    emailSent: Boolean(doc.emailSent),
    adminNotes: typeof doc.adminNotes === 'string' ? doc.adminNotes : undefined,
  };
}

export async function saveRegistration(record: RegistrationRecord): Promise<RegistrationRecord> {
  if (usingMongo) {
    await RegistrationModel.create(record);
    await TeamModel.create({
      registrationId: record.registrationId,
      ...record.teamInfo,
      members: record.members,
    });
    if (record.members.length > 0) {
      await TeamMemberModel.insertMany(
        record.members.map((m) => ({
          registrationId: record.registrationId,
          ...m,
        }))
      );
    }
    await PaymentModel.create({
      registrationId: record.registrationId,
      ...record.payment,
    });
  } else {
    memoryRegistrations.set(record.registrationId, record);
  }
  return record;
}

export async function getRegistrationById(registrationId: string): Promise<RegistrationRecord | null> {
  if (usingMongo) {
    const doc = await RegistrationModel.findOne({ registrationId }).lean<Record<string, unknown> | null>();
    return doc ? normalizeMongoRegistration(doc) : null;
  }
  return memoryRegistrations.get(registrationId) ?? null;
}

export async function getRegistrationByOrderId(orderId: string): Promise<RegistrationRecord | null> {
  if (usingMongo) {
    const doc = await RegistrationModel.findOne({ 'payment.orderId': orderId }).lean<Record<string, unknown> | null>();
    return doc ? normalizeMongoRegistration(doc) : null;
  }
  for (const reg of memoryRegistrations.values()) {
    if (reg.payment.orderId === orderId) return reg;
  }
  return null;
}

export async function listRegistrations(): Promise<RegistrationRecord[]> {
  if (usingMongo) {
    const docs = await RegistrationModel.find({})
      .sort({ createdAt: -1 })
      .lean<Array<Record<string, unknown>>>();
    return docs.map(normalizeMongoRegistration);
  }
  return Array.from(memoryRegistrations.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function updateRegistration(
  registrationId: string,
  updater: (current: RegistrationRecord) => RegistrationRecord
): Promise<RegistrationRecord | null> {
  const current = await getRegistrationById(registrationId);
  if (!current) return null;
  const next = updater({ ...current, updatedAt: new Date().toISOString() });

  if (usingMongo) {
    await RegistrationModel.updateOne(
      { registrationId },
      {
        $set: {
          paymentStatus: next.paymentStatus,
          payment: next.payment,
          emailSent: next.emailSent,
          adminNotes: next.adminNotes,
          updatedAt: new Date(),
        },
      }
    );
    await PaymentModel.updateOne(
      { registrationId },
      {
        $set: {
          orderId: next.payment.orderId,
          paymentId: next.payment.paymentId,
          signatureVerified: next.payment.signatureVerified,
          webhookVerified: next.payment.webhookVerified,
          method: next.payment.method,
          status: next.payment.status,
          amountInr: next.payment.amountInr,
          paidAt: next.payment.paidAt,
          failureReason: next.payment.failureReason,
        },
      }
    );
  } else {
    memoryRegistrations.set(registrationId, next);
  }
  return next;
}

export async function computeDashboardStats(): Promise<AdminDashboardStats> {
  const all = await listRegistrations();
  let paidRegistrations = 0;
  let pendingRegistrations = 0;
  let failedOrCancelled = 0;
  let refundedRegistrations = 0;
  let totalParticipants = 0;
  let totalRevenueInr = 0;

  for (const reg of all) {
    totalParticipants += reg.members.length;
    if (reg.paymentStatus === 'SUCCESSFUL') {
      paidRegistrations += 1;
      totalRevenueInr += reg.feeBreakdown.totalAmountInr;
    } else if (reg.paymentStatus === 'PENDING') {
      pendingRegistrations += 1;
    } else if (reg.paymentStatus === 'REFUNDED') {
      refundedRegistrations += 1;
    } else {
      failedOrCancelled += 1;
    }
  }

  return {
    totalRegistrations: all.length,
    paidRegistrations,
    pendingRegistrations,
    failedOrCancelled,
    refundedRegistrations,
    totalParticipants,
    totalRevenueInr: Math.round(totalRevenueInr * 100) / 100,
  };
}

export async function countAdminUsers(): Promise<number> {
  if (usingMongo) {
    return AdminUserModel.countDocuments();
  }
  return memoryAdmins.size;
}

export async function findAdminByEmail(email: string): Promise<StoredAdminUser | null> {
  const normalized = email.trim().toLowerCase();
  if (usingMongo) {
    const doc = await AdminUserModel.findOne({ email: normalized }).lean<Record<string, unknown> | null>();
    if (!doc) return null;
    return {
      id: String(doc._id),
      email: String(doc.email),
      name: String(doc.name),
      passwordHash: String(doc.passwordHash),
      role: doc.role === 'ORGANIZER' ? 'ORGANIZER' : 'SUPER_ADMIN',
      createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : new Date().toISOString(),
    };
  }
  return memoryAdmins.get(normalized) ?? null;
}

export async function createAdminUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  role: 'SUPER_ADMIN' | 'ORGANIZER';
}): Promise<StoredAdminUser> {
  const normalized = input.email.trim().toLowerCase();
  if (usingMongo) {
    const created = await AdminUserModel.create({
      email: normalized,
      name: input.name.trim(),
      passwordHash: input.passwordHash,
      role: input.role,
    });
    return {
      id: String(created._id),
      email: normalized,
      name: input.name.trim(),
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date().toISOString(),
    };
  }
  const user: StoredAdminUser = {
    id: `admin-${Date.now()}`,
    email: normalized,
    name: input.name.trim(),
    passwordHash: input.passwordHash,
    role: input.role,
    createdAt: new Date().toISOString(),
  };
  memoryAdmins.set(normalized, user);
  return user;
}
