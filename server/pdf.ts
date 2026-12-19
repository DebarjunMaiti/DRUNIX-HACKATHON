import PDFDocument from 'pdfkit';
import type { EventConfig, RegistrationRecord } from '../src/shared/types.ts';

function formatInrPlain(amount: number): string {
  return `INR ${amount.toFixed(2)}`;
}

export function generateReceiptPdfBuffer(
  registration: RegistrationRecord,
  config: EventConfig,
  type: 'registration' | 'payment' = 'registration'
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 108).fill('#070B18');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(22).text(config.eventName, 48, 34);
    doc
      .fillColor('#93C5FD')
      .font('Helvetica')
      .fontSize(10.5)
      .text(
        type === 'payment' ? 'OFFICIAL PAYMENT RECEIPT' : 'OFFICIAL REGISTRATION RECEIPT',
        48,
        64
      );
    doc
      .fillColor('#CBD5E1')
      .font('Helvetica')
      .fontSize(9.5)
      .text(config.tagline, 48, 81);

    // Registration ID & Status block
    let y = 136;
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text('Registration Summary', 48, y);
    y += 22;
    doc.moveTo(48, y).lineTo(547, y).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
    y += 14;

    const summaryRows: Array<[string, string]> = [
      ['Registration ID', registration.registrationId],
      ['Team Name', registration.teamInfo.teamName],
      ['Team Leader', registration.teamInfo.leaderName],
      ['Leader Email', registration.teamInfo.leaderEmail],
      ['Mobile Number', registration.teamInfo.leaderPhone],
      ['Institution', `${registration.teamInfo.college} (${registration.teamInfo.city}, ${registration.teamInfo.state})`],
      ['Preferred Theme', registration.additionalInfo.preferredTheme],
      ['Participants', String(registration.members.length)],
      ['Payment Status', registration.paymentStatus],
      ['Order ID', registration.payment.orderId || 'Not initiated'],
      ['Transaction ID', registration.payment.paymentId || 'Pending'],
      ['Issued At', new Date(registration.updatedAt).toLocaleString('en-IN')],
    ];

    doc.fontSize(10);
    for (const [label, value] of summaryRows) {
      doc.fillColor('#475569').font('Helvetica-Bold').text(label, 48, y, { width: 160 });
      doc.fillColor('#0F172A').font('Helvetica').text(value, 210, y, { width: 335 });
      y += 18;
    }

    // Fee Breakdown
    y += 16;
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text('Fee Breakdown', 48, y);
    y += 20;
    doc.rect(48, y, 499, 86).fillAndStroke('#F8FAFC', '#E2E8F0');
    y += 14;

    doc.fontSize(10).fillColor('#334155').font('Helvetica');
    doc.text(
      `Registration Fee (${registration.feeBreakdown.feeMode === 'PER_MEMBER' ? `${registration.feeBreakdown.participantCount} members × ${formatInrPlain(registration.feeBreakdown.unitFeeInr)}` : 'Flat per team'})`,
      64,
      y,
      { width: 330 }
    );
    doc.text(formatInrPlain(registration.feeBreakdown.baseAmountInr), 400, y, {
      width: 130,
      align: 'right',
    });
    y += 20;

    doc.text(`Applicable Tax / GST (${registration.feeBreakdown.taxPercent}%)`, 64, y, { width: 330 });
    doc.text(formatInrPlain(registration.feeBreakdown.taxAmountInr), 400, y, {
      width: 130,
      align: 'right',
    });
    y += 20;

    doc.moveTo(64, y - 4).lineTo(531, y - 4).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11);
    doc.text('Total Amount Payable', 64, y + 4, { width: 330 });
    doc.text(formatInrPlain(registration.feeBreakdown.totalAmountInr), 400, y + 4, {
      width: 130,
      align: 'right',
    });

    // Team Roster
    y += 54;
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text('Team Members', 48, y);
    y += 20;
    doc.moveTo(48, y).lineTo(547, y).strokeColor('#CBD5E1').lineWidth(0.75).stroke();
    y += 10;

    registration.members.forEach((member, idx) => {
      if (y > 720) {
        doc.addPage();
        y = 48;
      }
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text(`${idx + 1}. ${member.fullName}${member.isLeader ? ' (Team Leader)' : ''}`, 48, y);
      y += 14;
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9)
        .text(
          `${member.email}  ·  ${member.phone}  ·  ID: ${member.collegeId}  ·  ${member.department}, ${member.yearOfStudy}`,
          60,
          y,
          { width: 485 }
        );
      y += 20;
    });

    // Footer
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        `Support: ${config.supportEmail}  ·  ${config.venue}  ·  Computer-generated receipt (signature verification ${registration.payment.signatureVerified ? 'CONFIRMED' : 'PENDING'})`,
        48,
        doc.page.height - 52,
        { width: 499, align: 'center' }
      );

    doc.end();
  });
}
