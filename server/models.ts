import mongoose, { Schema } from 'mongoose';

const TeamMemberSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    collegeId: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    yearOfStudy: { type: String, required: true, trim: true },
    isLeader: { type: Boolean, default: false },
  },
  { _id: false }
);

const TeamSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true, index: true },
    teamName: { type: String, required: true, trim: true },
    leaderName: { type: String, required: true, trim: true },
    leaderEmail: { type: String, required: true, trim: true, lowercase: true, index: true },
    leaderPhone: { type: String, required: true, trim: true },
    college: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    yearOfStudy: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    members: { type: [TeamMemberSchema], default: [] },
  },
  { timestamps: true }
);

const PaymentSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true, index: true },
    orderId: { type: String, index: true },
    paymentId: { type: String, index: true },
    signatureVerified: { type: Boolean, default: false },
    webhookVerified: { type: Boolean, default: false },
    method: { type: String },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    amountInr: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paidAt: { type: String },
    failureReason: { type: String },
  },
  { timestamps: true }
);

const RegistrationSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true, index: true },
    teamInfo: {
      teamName: { type: String, required: true, trim: true },
      leaderName: { type: String, required: true, trim: true },
      leaderEmail: { type: String, required: true, trim: true, lowercase: true, index: true },
      leaderPhone: { type: String, required: true, trim: true },
      college: { type: String, required: true, trim: true },
      department: { type: String, required: true, trim: true },
      course: { type: String, required: true, trim: true },
      yearOfStudy: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
    },
    members: { type: [TeamMemberSchema], default: [] },
    additionalInfo: {
      preferredTheme: { type: String, required: true },
      technicalSkills: { type: String, required: true },
      programmingLanguages: { type: String, required: true },
      hasPreviousExperience: { type: String, enum: ['Yes', 'No'], required: true },
      githubUrl: { type: String },
      linkedinUrl: { type: String },
      projectIdea: { type: String },
    },
    terms: {
      participantDeclaration: { type: Boolean, required: true },
      rulesAccepted: { type: Boolean, required: true },
      privacyAccepted: { type: Boolean, required: true },
      termsAccepted: { type: Boolean, required: true },
      accuracyConfirmed: { type: Boolean, required: true },
    },
    feeBreakdown: {
      baseAmountInr: { type: Number, required: true },
      taxAmountInr: { type: Number, required: true },
      taxPercent: { type: Number, required: true },
      totalAmountInr: { type: Number, required: true },
      currency: { type: String, default: 'INR' },
      participantCount: { type: Number, required: true },
      feeMode: { type: String, enum: ['PER_TEAM', 'PER_MEMBER'], required: true },
      unitFeeInr: { type: Number, required: true },
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    payment: {
      orderId: { type: String },
      paymentId: { type: String },
      signatureVerified: { type: Boolean, default: false },
      webhookVerified: { type: Boolean, default: false },
      method: { type: String },
      status: {
        type: String,
        enum: ['PENDING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED'],
        default: 'PENDING',
      },
      amountInr: { type: Number, required: true },
      currency: { type: String, default: 'INR' },
      paidAt: { type: String },
      failureReason: { type: String },
    },
    emailSent: { type: Boolean, default: false },
    adminNotes: { type: String },
  },
  { timestamps: true }
);

const AdminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['SUPER_ADMIN', 'ORGANIZER'], default: 'SUPER_ADMIN' },
  },
  { timestamps: true }
);

const EventConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    eventName: { type: String, required: true },
    tagline: { type: String, required: true },
    eventDateIso: { type: String, required: true },
    eventEndDateIso: { type: String, required: true },
    venue: { type: String, required: true },
    mode: { type: String, required: true },
    minTeamSize: { type: Number, required: true },
    maxTeamSize: { type: Number, required: true },
    registrationFeeInr: { type: Number, required: true },
    feeMode: { type: String, enum: ['PER_TEAM', 'PER_MEMBER'], required: true },
    taxPercent: { type: Number, required: true },
    registrationOpen: { type: Boolean, required: true },
    supportEmail: { type: String, required: true },
    supportPhone: { type: String, required: true },
    prizePoolTotal: { type: String, required: true },
  },
  { timestamps: true }
);

const TeamMemberDirectorySchema = new Schema(
  {
    registrationId: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    fullName: { type: String, required: true, trim: true },
    collegeId: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    yearOfStudy: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    isLeader: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const RegistrationModel =
  mongoose.models.Registration || mongoose.model('Registration', RegistrationSchema);
export const TeamModel = mongoose.models.Team || mongoose.model('Team', TeamSchema);
export const TeamMemberModel =
  mongoose.models.TeamMember || mongoose.model('TeamMember', TeamMemberDirectorySchema);
export const PaymentModel = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
export const AdminUserModel = mongoose.models.AdminUser || mongoose.model('AdminUser', AdminUserSchema);
export const EventConfigModel =
  mongoose.models.EventConfig || mongoose.model('EventConfig', EventConfigSchema);
