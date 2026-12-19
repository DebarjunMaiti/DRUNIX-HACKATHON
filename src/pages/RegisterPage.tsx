import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { api } from '../lib/api';
import {
  HACKATHON_THEMES,
  calculateRegistrationFee,
  findDuplicateMemberEmails,
  formatInr,
} from '../shared/hackathonLogic';
import {
  additionalInfoSchema,
  teamInfoSchema,
  teamMemberSchema,
  termsSchema,
} from '../shared/validation';

const formSchema = z.object({
  teamInfo: teamInfoSchema,
  members: z.array(teamMemberSchema).min(1),
  additionalInfo: additionalInfoSchema,
  terms: termsSchema,
});

type RegistrationFormValues = z.infer<typeof formSchema>;

const STEPS = [
  { id: 1, label: 'Team Info' },
  { id: 2, label: 'Members' },
  { id: 3, label: 'Details' },
  { id: 4, label: 'Terms' },
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Postgraduate', 'PhD'];

export function RegisterPage() {
  const { config, rememberReceiptToken } = useAppContext();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      teamInfo: {
        teamName: '',
        leaderName: '',
        leaderEmail: '',
        leaderPhone: '',
        college: '',
        department: '',
        course: '',
        yearOfStudy: '3rd Year',
        city: '',
        state: '',
      },
      members: [
        {
          fullName: '',
          email: '',
          phone: '',
          collegeId: '',
          department: '',
          yearOfStudy: '3rd Year',
          isLeader: true,
        },
      ],
      additionalInfo: {
        preferredTheme: HACKATHON_THEMES[0].title,
        technicalSkills: '',
        programmingLanguages: '',
        hasPreviousExperience: 'No',
        githubUrl: '',
        linkedinUrl: '',
        projectIdea: '',
      },
      terms: {
        participantDeclaration: false as unknown as true,
        rulesAccepted: false as unknown as true,
        privacyAccepted: false as unknown as true,
        termsAccepted: false as unknown as true,
        accuracyConfirmed: false as unknown as true,
      },
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'members',
  });

  const leaderName = form.watch('teamInfo.leaderName');
  const leaderEmail = form.watch('teamInfo.leaderEmail');
  const leaderPhone = form.watch('teamInfo.leaderPhone');
  const leaderDepartment = form.watch('teamInfo.department');
  const leaderYear = form.watch('teamInfo.yearOfStudy');

  // Keep member #0 synced with leader details only when values actually change
  useEffect(() => {
    if (form.getValues('members.0.fullName') !== leaderName) {
      form.setValue('members.0.fullName', leaderName, { shouldValidate: false });
    }
    if (form.getValues('members.0.email') !== leaderEmail) {
      form.setValue('members.0.email', leaderEmail, { shouldValidate: false });
    }
    if (form.getValues('members.0.phone') !== leaderPhone) {
      form.setValue('members.0.phone', leaderPhone, { shouldValidate: false });
    }
    if (form.getValues('members.0.department') !== leaderDepartment) {
      form.setValue('members.0.department', leaderDepartment, { shouldValidate: false });
    }
    if (form.getValues('members.0.yearOfStudy') !== leaderYear) {
      form.setValue('members.0.yearOfStudy', leaderYear, { shouldValidate: false });
    }
    if (!form.getValues('members.0.isLeader')) {
      form.setValue('members.0.isLeader', true, { shouldValidate: false });
    }
  }, [leaderName, leaderEmail, leaderPhone, leaderDepartment, leaderYear, form]);

  const memberCount = fields.length;
  const feeSummary = useMemo(
    () =>
      calculateRegistrationFee(
        config.registrationFeeInr,
        config.taxPercent,
        memberCount,
        config.feeMode
      ),
    [config.registrationFeeInr, config.taxPercent, config.feeMode, memberCount]
  );

  const handleNext = async () => {
    setSubmitError(null);
    if (step === 1) {
      const ok = await form.trigger('teamInfo');
      if (ok) setStep(2);
    } else if (step === 2) {
      const ok = await form.trigger('members');
      if (!ok) return;
      const members = form.getValues('members');
      if (members.length < config.minTeamSize) {
        setSubmitError(`Your team needs at least ${config.minTeamSize} participant(s).`);
        return;
      }
      const dups = findDuplicateMemberEmails(members);
      if (dups.length > 0) {
        setSubmitError(`Duplicate email address found in your team: ${dups.join(', ')}`);
        return;
      }
      setStep(3);
    } else if (step === 3) {
      const ok = await form.trigger('additionalInfo');
      if (ok) setStep(4);
    }
  };

  const onSubmit = async (values: RegistrationFormValues) => {
    setSubmitError(null);
    const dups = findDuplicateMemberEmails(values.members);
    if (dups.length > 0) {
      setSubmitError(`Duplicate email address found in your team: ${dups.join(', ')}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.createRegistration(values);
      if (created.receiptToken) {
        rememberReceiptToken(created.registrationId, created.receiptToken);
      }
      const tokenParam = created.receiptToken ? `?token=${encodeURIComponent(created.receiptToken)}` : '';
      navigate(`/payment/${encodeURIComponent(created.registrationId)}${tokenParam}`);
    } catch (err) {
      setSubmitError((err as Error).message || 'Could not save registration. Please check your entries.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full rounded-lg border border-white/15 bg-[#070B16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6] transition-colors';
  const labelClass = 'block text-sm font-medium text-slate-200';
  const errClass = 'mt-1.5 text-xs text-rose-400';

  return (
    <main className="min-h-[80vh] py-12 sm:py-16 bg-[#05070D]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mb-8 space-y-2">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Team Registration
          </h1>
          <p className="text-sm sm:text-base text-slate-400">
            Complete all four steps to generate your official Registration ID and proceed to payment.
          </p>
        </div>

        {!config.registrationOpen ? (
          <div className="glass-surface rounded-2xl p-8 text-center space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">Registrations Are Closed</h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              The organizing committee has temporarily paused new team registrations. Contact {config.supportEmail} for assistance.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Multi-step Form Column */}
            <div className="lg:col-span-8">
              {/* Step Indicator */}
              <ol className="mb-6 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Registration steps">
                {STEPS.map((s) => {
                  const done = step > s.id;
                  const active = step === s.id;
                  return (
                    <li
                      key={s.id}
                      className={`rounded-lg border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 ${
                        active
                          ? 'border-[#3B82F6] bg-[#2563EB]/15 text-white'
                          : done
                          ? 'border-white/20 bg-white/5 text-slate-200'
                          : 'border-white/10 bg-[#080C17] text-slate-500'
                      }`}
                    >
                      <span className="font-mono tabular-nums">
                        {done ? <Check className="h-3.5 w-3.5 text-[#60A5FA]" /> : `0${s.id}`}
                      </span>
                      <span className="truncate">{s.label}</span>
                    </li>
                  );
                })}
              </ol>

              <form onSubmit={form.handleSubmit(onSubmit)} className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6" noValidate>
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-400" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* STEP 1: TEAM INFORMATION */}
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">Step 1: Team Information</h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Enter your team identity and leader details. The team leader is automatically added as Member 1.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="teamName" className={labelClass}>Team Name *</label>
                        <input id="teamName" type="text" placeholder="e.g. Quantum Builders" {...form.register('teamInfo.teamName')} className={inputClass} />
                        {form.formState.errors.teamInfo?.teamName && (
                          <p className={errClass}>{form.formState.errors.teamInfo.teamName.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="leaderName" className={labelClass}>Team Leader Name *</label>
                        <input id="leaderName" type="text" placeholder="Full legal name" {...form.register('teamInfo.leaderName')} className={inputClass} />
                        {form.formState.errors.teamInfo?.leaderName && (
                          <p className={errClass}>{form.formState.errors.teamInfo.leaderName.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="leaderEmail" className={labelClass}>Team Leader Email *</label>
                        <input id="leaderEmail" type="email" placeholder="leader@university.edu" {...form.register('teamInfo.leaderEmail')} className={inputClass} />
                        {form.formState.errors.teamInfo?.leaderEmail && (
                          <p className={errClass}>{form.formState.errors.teamInfo.leaderEmail.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="leaderPhone" className={labelClass}>Mobile Number *</label>
                        <input id="leaderPhone" type="tel" placeholder="+919876543210" {...form.register('teamInfo.leaderPhone')} className={inputClass} />
                        {form.formState.errors.teamInfo?.leaderPhone && (
                          <p className={errClass}>{form.formState.errors.teamInfo.leaderPhone.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="college" className={labelClass}>College / University *</label>
                        <input id="college" type="text" placeholder="Institution name" {...form.register('teamInfo.college')} className={inputClass} />
                        {form.formState.errors.teamInfo?.college && (
                          <p className={errClass}>{form.formState.errors.teamInfo.college.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="department" className={labelClass}>Department *</label>
                        <input id="department" type="text" placeholder="e.g. Computer Science" {...form.register('teamInfo.department')} className={inputClass} />
                        {form.formState.errors.teamInfo?.department && (
                          <p className={errClass}>{form.formState.errors.teamInfo.department.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="course" className={labelClass}>Course / Degree *</label>
                        <input id="course" type="text" placeholder="e.g. B.Tech, B.E., M.Sc." {...form.register('teamInfo.course')} className={inputClass} />
                        {form.formState.errors.teamInfo?.course && (
                          <p className={errClass}>{form.formState.errors.teamInfo.course.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="yearOfStudy" className={labelClass}>Current Year of Study *</label>
                        <select id="yearOfStudy" {...form.register('teamInfo.yearOfStudy')} className={inputClass}>
                          {YEARS.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                        {form.formState.errors.teamInfo?.yearOfStudy && (
                          <p className={errClass}>{form.formState.errors.teamInfo.yearOfStudy.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="city" className={labelClass}>City *</label>
                        <input id="city" type="text" placeholder="e.g. Bengaluru" {...form.register('teamInfo.city')} className={inputClass} />
                        {form.formState.errors.teamInfo?.city && (
                          <p className={errClass}>{form.formState.errors.teamInfo.city.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="state" className={labelClass}>State *</label>
                        <input id="state" type="text" placeholder="e.g. Karnataka" {...form.register('teamInfo.state')} className={inputClass} />
                        {form.formState.errors.teamInfo?.state && (
                          <p className={errClass}>{form.formState.errors.teamInfo.state.message}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: TEAM MEMBERS */}
                {step === 2 && (
                  <div className="space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-white">Step 2: Team Member Information</h2>
                        <p className="mt-1 text-sm text-slate-400">
                          Allowed team size: {config.minTeamSize} to {config.maxTeamSize} participants. Member 1 is linked to your team leader profile.
                        </p>
                      </div>
                      {fields.length < config.maxTeamSize && (
                        <button
                          type="button"
                          onClick={() =>
                            append({
                              fullName: '',
                              email: '',
                              phone: '',
                              collegeId: '',
                              department: form.getValues('teamInfo.department') || '',
                              yearOfStudy: form.getValues('teamInfo.yearOfStudy') || '3rd Year',
                              isLeader: false,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3B82F6]/40 bg-[#2563EB]/15 px-3.5 py-2 text-xs font-semibold text-[#93C5FD] hover:bg-[#2563EB]/25 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add Member</span>
                        </button>
                      )}
                    </div>

                    <div className="divide-y divide-white/10">
                      {fields.map((field, index) => {
                        const isLeader = index === 0;
                        const memberErrors = form.formState.errors.members?.[index];
                        return (
                          <div key={field.id} className="py-5 first:pt-1 space-y-4">
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-white">
                                Member {index + 1} {isLeader ? '· Team Leader' : ''}
                              </h3>
                              {!isLeader && (
                                <button
                                  type="button"
                                  aria-label={`Remove Member ${index + 1}`}
                                  onClick={() => remove(index)}
                                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                              <div>
                                <label htmlFor={`m-${index}-name`} className={labelClass}>Full Name *</label>
                                <input
                                  id={`m-${index}-name`}
                                  type="text"
                                  readOnly={isLeader}
                                  {...form.register(`members.${index}.fullName`)}
                                  className={`${inputClass} ${isLeader ? 'opacity-70 cursor-not-allowed' : ''}`}
                                />
                                {memberErrors?.fullName && <p className={errClass}>{memberErrors.fullName.message}</p>}
                              </div>

                              <div>
                                <label htmlFor={`m-${index}-email`} className={labelClass}>Email Address *</label>
                                <input
                                  id={`m-${index}-email`}
                                  type="email"
                                  readOnly={isLeader}
                                  {...form.register(`members.${index}.email`)}
                                  className={`${inputClass} ${isLeader ? 'opacity-70 cursor-not-allowed' : ''}`}
                                />
                                {memberErrors?.email && <p className={errClass}>{memberErrors.email.message}</p>}
                              </div>

                              <div>
                                <label htmlFor={`m-${index}-phone`} className={labelClass}>Mobile Number *</label>
                                <input
                                  id={`m-${index}-phone`}
                                  type="tel"
                                  readOnly={isLeader}
                                  {...form.register(`members.${index}.phone`)}
                                  className={`${inputClass} ${isLeader ? 'opacity-70 cursor-not-allowed' : ''}`}
                                />
                                {memberErrors?.phone && <p className={errClass}>{memberErrors.phone.message}</p>}
                              </div>

                              <div>
                                <label htmlFor={`m-${index}-collegeId`} className={labelClass}>College ID / Roll Number *</label>
                                <input
                                  id={`m-${index}-collegeId`}
                                  type="text"
                                  placeholder="e.g. 1RV23CS042"
                                  {...form.register(`members.${index}.collegeId`)}
                                  className={inputClass}
                                />
                                {memberErrors?.collegeId && <p className={errClass}>{memberErrors.collegeId.message}</p>}
                              </div>

                              <div>
                                <label htmlFor={`m-${index}-dept`} className={labelClass}>Department *</label>
                                <input
                                  id={`m-${index}-dept`}
                                  type="text"
                                  readOnly={isLeader}
                                  {...form.register(`members.${index}.department`)}
                                  className={`${inputClass} ${isLeader ? 'opacity-70 cursor-not-allowed' : ''}`}
                                />
                                {memberErrors?.department && <p className={errClass}>{memberErrors.department.message}</p>}
                              </div>

                              <div>
                                <label htmlFor={`m-${index}-year`} className={labelClass}>Year of Study *</label>
                                <select
                                  id={`m-${index}-year`}
                                  disabled={isLeader}
                                  {...form.register(`members.${index}.yearOfStudy`)}
                                  className={`${inputClass} ${isLeader ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                  {YEARS.map((y) => (
                                    <option key={y} value={y}>{y}</option>
                                  ))}
                                </select>
                                {memberErrors?.yearOfStudy && <p className={errClass}>{memberErrors.yearOfStudy.message}</p>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STEP 3: ADDITIONAL INFORMATION */}
                {step === 3 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">Step 3: Additional Information</h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Help mentors understand your team focus, stack, and experience level.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="preferredTheme" className={labelClass}>Preferred Hackathon Theme *</label>
                        <select id="preferredTheme" {...form.register('additionalInfo.preferredTheme')} className={inputClass}>
                          {HACKATHON_THEMES.map((t) => (
                            <option key={t.id} value={t.title}>{t.title}</option>
                          ))}
                        </select>
                        {form.formState.errors.additionalInfo?.preferredTheme && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.preferredTheme.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="technicalSkills" className={labelClass}>Technical Skills *</label>
                        <input
                          id="technicalSkills"
                          type="text"
                          placeholder="e.g. React, Node.js, PyTorch, Docker, Embedded Systems"
                          {...form.register('additionalInfo.technicalSkills')}
                          className={inputClass}
                        />
                        {form.formState.errors.additionalInfo?.technicalSkills && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.technicalSkills.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="programmingLanguages" className={labelClass}>Programming Languages Known *</label>
                        <input
                          id="programmingLanguages"
                          type="text"
                          placeholder="e.g. TypeScript, Python, C++"
                          {...form.register('additionalInfo.programmingLanguages')}
                          className={inputClass}
                        />
                        {form.formState.errors.additionalInfo?.programmingLanguages && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.programmingLanguages.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="hasPreviousExperience" className={labelClass}>Previous Hackathon Experience *</label>
                        <select id="hasPreviousExperience" {...form.register('additionalInfo.hasPreviousExperience')} className={inputClass}>
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="githubUrl" className={labelClass}>GitHub Profile URL (optional)</label>
                        <input id="githubUrl" type="url" placeholder="https://github.com/username" {...form.register('additionalInfo.githubUrl')} className={inputClass} />
                        {form.formState.errors.additionalInfo?.githubUrl && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.githubUrl.message}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="linkedinUrl" className={labelClass}>LinkedIn Profile URL (optional)</label>
                        <input id="linkedinUrl" type="url" placeholder="https://linkedin.com/in/username" {...form.register('additionalInfo.linkedinUrl')} className={inputClass} />
                        {form.formState.errors.additionalInfo?.linkedinUrl && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.linkedinUrl.message}</p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="projectIdea" className={labelClass}>Project Idea / Brief Description (optional)</label>
                        <textarea
                          id="projectIdea"
                          rows={4}
                          placeholder="Briefly share the problem you are considering tackling..."
                          {...form.register('additionalInfo.projectIdea')}
                          className={inputClass}
                        />
                        {form.formState.errors.additionalInfo?.projectIdea && (
                          <p className={errClass}>{form.formState.errors.additionalInfo.projectIdea.message}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: TERMS & CONDITIONS */}
                {step === 4 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">Step 4: Terms &amp; Declarations</h2>
                      <p className="mt-1 text-sm text-slate-400">
                        All declarations below are mandatory before submitting your team registration.
                      </p>
                    </div>

                    <div className="space-y-3.5">
                      {[
                        {
                          key: 'participantDeclaration' as const,
                          text: 'I declare that all listed team members are eligible participants and agree to uphold respectful conduct during the event.',
                        },
                        {
                          key: 'rulesAccepted' as const,
                          text: 'We have read and agree to abide by all DRUNIX Hackathon 2026 rules, originality guidelines, and judging criteria.',
                        },
                        {
                          key: 'privacyAccepted' as const,
                          text: (
                            <>
                              I accept the{' '}
                              <Link to="/privacy" target="_blank" className="text-[#60A5FA] underline underline-offset-2">
                                Privacy Policy
                              </Link>{' '}
                              regarding collection and storage of team registration data.
                            </>
                          ),
                        },
                        {
                          key: 'termsAccepted' as const,
                          text: (
                            <>
                              I accept the{' '}
                              <Link to="/terms" target="_blank" className="text-[#60A5FA] underline underline-offset-2">
                                Terms and Conditions
                              </Link>{' '}
                              governing registration fees, payment verification, and participation.
                            </>
                          ),
                        },
                        {
                          key: 'accuracyConfirmed' as const,
                          text: 'I confirm that every detail submitted in this registration form is accurate and verifiable.',
                        },
                      ].map((item) => {
                        const fieldErr = form.formState.errors.terms?.[item.key];
                        return (
                          <div key={item.key}>
                            <label className="flex items-start gap-3 rounded-lg border border-white/10 bg-[#070B16]/70 p-3.5 cursor-pointer hover:border-white/25 transition-colors">
                              <input
                                type="checkbox"
                                {...form.register(`terms.${item.key}`)}
                                className="mt-0.5 h-4 w-4 rounded border-white/25 bg-[#05070D] accent-[#2563EB] shrink-0"
                              />
                              <span className="text-sm leading-relaxed text-slate-300">{item.text}</span>
                            </label>
                            {fieldErr && <p className={errClass}>{fieldErr.message}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="flex items-center justify-between border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                    disabled={step === 1 || isSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  {step < 4 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-sm font-semibold text-white cta-glow"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold text-white cta-glow disabled:opacity-60"
                    >
                      {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Submit &amp; Proceed to Payment</span>
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Live Fee Summary Sidebar */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="glass-surface rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">Registration Summary</h2>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-300">
                    <dt>Participants</dt>
                    <dd className="font-mono tabular-nums text-white">{feeSummary.participantCount}</dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <dt>
                      Base Fee ({config.feeMode === 'PER_MEMBER' ? 'per member' : 'per team'})
                    </dt>
                    <dd className="font-mono tabular-nums text-white">{formatInr(feeSummary.baseAmountInr)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <dt>Applicable Tax ({feeSummary.taxPercent}%)</dt>
                    <dd className="font-mono tabular-nums text-white">{formatInr(feeSummary.taxAmountInr)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3 text-base font-semibold text-white">
                    <dt>Total Payable</dt>
                    <dd className="font-mono tabular-nums text-[#93C5FD]">{formatInr(feeSummary.totalAmountInr)}</dd>
                  </div>
                </dl>
                <p className="text-xs leading-relaxed text-slate-400">
                  Your team registration is saved in Pending Payment status first. Final confirmation is granted after server-side Razorpay signature verification.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#080C17] p-5 space-y-2 text-xs text-slate-400">
                <p className="font-semibold text-slate-200">Accepted Payment Methods</p>
                <p>UPI · Debit Card · Credit Card · Net Banking · Supported Wallets</p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
