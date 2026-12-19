import nodemailer from 'nodemailer';
import { formatInr } from '../src/shared/hackathonLogic.ts';
import type { EventConfig, RegistrationRecord } from '../src/shared/types.ts';

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

export async function sendRegistrationConfirmationEmail(
  registration: RegistrationRecord,
  config: EventConfig
): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || `${config.eventName} <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const textBody = [
    `Congratulations! Your team "${registration.teamInfo.teamName}" is confirmed for ${config.eventName}.`,
    ``,
    `Registration ID: ${registration.registrationId}`,
    `Team Leader: ${registration.teamInfo.leaderName}`,
    `College: ${registration.teamInfo.college}`,
    `Preferred Theme: ${registration.additionalInfo.preferredTheme}`,
    `Participants: ${registration.members.length}`,
    `Payment Status: ${registration.paymentStatus}`,
    `Transaction ID: ${registration.payment.paymentId || 'N/A'}`,
    `Amount Paid: ${formatInr(registration.feeBreakdown.totalAmountInr)}`,
    ``,
    `Venue: ${config.venue}`,
    `Need help? Contact ${config.supportEmail}`,
  ].join('\n');

  try {
    await transporter.sendMail({
      from,
      to: registration.teamInfo.leaderEmail,
      subject: `Registration Confirmed – ${registration.registrationId} | ${config.eventName}`,
      text: textBody,
    });
    return { sent: true };
  } catch (err) {
    console.warn('[email] Failed to send confirmation email:', (err as Error).message);
    return { sent: false, reason: 'SMTP_SEND_FAILED' };
  }
}
