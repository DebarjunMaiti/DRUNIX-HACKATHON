import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import {
  calculateRegistrationFee,
  escapeCsvCell,
  findDuplicateMemberEmails,
  generateRegistrationId,
} from './src/shared/hackathonLogic.ts';
import {
  adminLoginSchema,
  adminSetupSchema,
  createRegistrationSchema,
  eventConfigUpdateSchema,
  paymentStatusUpdateSchema,
} from './src/shared/validation.ts';
import type { RegistrationRecord } from './src/shared/types.ts';
import {
  computeDashboardStats,
  countAdminUsers,
  createAdminUser,
  findAdminByEmail,
  findDuplicateRegistration,
  getEventConfig,
  getRegistrationById,
  getRegistrationByOrderId,
  initDatabase,
  isUsingMongo,
  listAllRegistrationIds,
  listRegistrations,
  saveRegistration,
  updateEventConfig,
  updateRegistration,
} from './server/repository.ts';
import {
  hashPassword,
  safeStringEqual,
  sanitizePlainText,
  signAdminToken,
  signReceiptToken,
  verifyAdminToken,
  verifyPassword,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyReceiptToken,
  type AdminTokenPayload,
} from './server/security.ts';
import { createRazorpayOrder, getRazorpayStatus } from './server/razorpay.ts';
import { isSmtpConfigured, sendRegistrationConfirmationEmail } from './server/email.ts';
import { generateReceiptPdfBuffer } from './server/pdf.ts';

const PORT = Number(process.env.PORT || '3000');
const isProd = process.env.NODE_ENV === 'production';

interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload;
  rawBody?: Buffer;
}

async function isEnvAdminConfigured(): Promise<boolean> {
  return Boolean(process.env.ADMIN_PASSCODE?.trim());
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
    return;
  }
  req.admin = payload;
  next();
}

function attachReceiptToken(record: RegistrationRecord): RegistrationRecord {
  return {
    ...record,
    receiptToken: signReceiptToken(record.registrationId),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Lightweight health check for Cloud Run
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true, databaseMode: isUsingMongo() ? 'mongodb' : 'memory' });
  });

  // Security headers compatible with iframe preview
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Capture raw JSON body for Razorpay webhook HMAC verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req: AuthenticatedRequest, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // --- Public Event Configuration ---
  app.get('/api/config', async (_req, res) => {
    try {
      const config = await getEventConfig();
      const rz = getRazorpayStatus();
      res.json({
        ...config,
        razorpayConfigured: rz.configured,
        razorpayMode: rz.mode,
        databaseMode: isUsingMongo() ? 'mongodb' : 'memory',
        smtpConfigured: isSmtpConfigured(),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to load configuration' });
    }
  });

  // --- Public Registration Creation ---
  app.post('/api/registrations', async (req, res) => {
    try {
      const config = await getEventConfig();
      if (!config.registrationOpen) {
        res.status(403).json({ error: 'Registrations are currently closed by the organizers.' });
        return;
      }

      const parsed = createRegistrationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Please review the highlighted registration fields.',
          fieldErrors: parsed.error.flatten(),
        });
        return;
      }

      const { teamInfo, members, additionalInfo, terms } = parsed.data;
      if (members.length < config.minTeamSize || members.length > config.maxTeamSize) {
        res.status(400).json({
          error: `Team size must be between ${config.minTeamSize} and ${config.maxTeamSize} participants.`,
        });
        return;
      }

      const dupWithinTeam = findDuplicateMemberEmails(members);
      if (dupWithinTeam.length > 0) {
        res.status(400).json({
          error: `Duplicate member email within your team: ${dupWithinTeam.join(', ')}`,
        });
        return;
      }

      const duplicateError = await findDuplicateRegistration(
        teamInfo.teamName,
        members.map((m) => m.email)
      );
      if (duplicateError) {
        res.status(409).json({ error: duplicateError });
        return;
      }

      const existingIds = await listAllRegistrationIds();
      const registrationId = generateRegistrationId(existingIds);
      const feeBreakdown = calculateRegistrationFee(
        config.registrationFeeInr,
        config.taxPercent,
        members.length,
        config.feeMode
      );
      const now = new Date().toISOString();

      const record: RegistrationRecord = {
        registrationId,
        teamInfo: {
          ...teamInfo,
          leaderEmail: teamInfo.leaderEmail.toLowerCase(),
        },
        members: members.map((m, idx) => ({
          ...m,
          email: m.email.toLowerCase(),
          isLeader: idx === 0,
        })),
        additionalInfo: {
          ...additionalInfo,
          githubUrl: additionalInfo.githubUrl || undefined,
          linkedinUrl: additionalInfo.linkedinUrl || undefined,
          projectIdea: additionalInfo.projectIdea || undefined,
        },
        terms,
        feeBreakdown,
        paymentStatus: 'PENDING',
        payment: {
          signatureVerified: false,
          status: 'PENDING',
          amountInr: feeBreakdown.totalAmountInr,
          currency: 'INR',
        },
        createdAt: now,
        updatedAt: now,
        emailSent: false,
      };

      await saveRegistration(record);
      res.status(201).json(attachReceiptToken(record));
    } catch (err) {
      console.error('[api/registrations] error:', err);
      res.status(500).json({ error: 'Unable to save registration. Please try again.' });
    }
  });

  // --- Fetch Single Registration (requires valid receiptToken or Admin JWT) ---
  app.get('/api/registrations/:regId', async (req: AuthenticatedRequest, res) => {
    try {
      const regId = sanitizePlainText(req.params.regId, 40).toUpperCase();
      const record = await getRegistrationById(regId);
      if (!record) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      const tokenQuery = typeof req.query.token === 'string' ? req.query.token : undefined;
      const bearer = extractBearerToken(req);
      const isAdmin = bearer ? Boolean(verifyAdminToken(bearer)) : false;

      if (!isAdmin && !verifyReceiptToken(regId, tokenQuery)) {
        res.status(403).json({
          error: 'Valid registration access token required.',
        });
        return;
      }

      res.json(attachReceiptToken(record));
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to load registration' });
    }
  });

  // --- PDF Receipt Download (protected by receiptToken or Admin JWT) ---
  app.get('/api/registrations/:regId/receipt.pdf', async (req, res) => {
    try {
      const regId = sanitizePlainText(req.params.regId, 40).toUpperCase();
      const record = await getRegistrationById(regId);
      if (!record) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      const tokenQuery = typeof req.query.token === 'string' ? req.query.token : undefined;
      const bearer = extractBearerToken(req);
      const isAdmin = bearer ? Boolean(verifyAdminToken(bearer)) : false;

      if (!isAdmin && !verifyReceiptToken(regId, tokenQuery)) {
        res.status(403).json({ error: 'Unauthorized receipt request.' });
        return;
      }

      const type = req.query.type === 'payment' ? 'payment' : 'registration';
      const config = await getEventConfig();
      const pdfBuffer = await generateReceiptPdfBuffer(record, config, type);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${regId}-${type}-receipt.pdf"`
      );
      res.send(pdfBuffer);
    } catch (err) {
      console.error('[pdf] error:', err);
      res.status(500).json({ error: 'Failed to generate PDF receipt.' });
    }
  });

  // --- Create Razorpay Order (Server-side only) ---
  app.post('/api/payments/create-order', async (req, res) => {
    try {
      const regId = sanitizePlainText(req.body?.registrationId, 40).toUpperCase();
      const receiptToken = sanitizePlainText(req.body?.receiptToken, 128);
      if (!regId || !verifyReceiptToken(regId, receiptToken)) {
        res.status(403).json({ error: 'Invalid registration access token.' });
        return;
      }

      const record = await getRegistrationById(regId);
      if (!record) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }
      if (record.paymentStatus === 'SUCCESSFUL') {
        res.status(409).json({ error: 'This registration is already paid and confirmed.' });
        return;
      }

      const order = await createRazorpayOrder({
        amountInr: record.feeBreakdown.totalAmountInr,
        receipt: record.registrationId,
        notes: {
          registrationId: record.registrationId,
          teamName: record.teamInfo.teamName,
        },
      });

      await updateRegistration(regId, (curr) => ({
        ...curr,
        payment: {
          ...curr.payment,
          orderId: order.orderId,
          status: 'PENDING',
          amountInr: curr.feeBreakdown.totalAmountInr,
        },
      }));

      res.json(order);
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      if (code === 'GATEWAY_NOT_CONFIGURED') {
        res.status(503).json({ error: (err as Error).message, code });
        return;
      }
      console.error('[payments/create-order] error:', err);
      res.status(502).json({ error: (err as Error).message || 'Unable to create Razorpay order.' });
    }
  });

  // --- Verify Razorpay Payment Signature (Server-side HMAC-SHA256) ---
  app.post('/api/payments/verify', async (req, res) => {
    try {
      const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (!keySecret) {
        res.status(503).json({
          error: 'Razorpay secret key is not configured on the server.',
          code: 'GATEWAY_NOT_CONFIGURED',
        });
        return;
      }

      const regId = sanitizePlainText(req.body?.registrationId, 40).toUpperCase();
      const receiptToken = sanitizePlainText(req.body?.receiptToken, 128);
      const orderId = sanitizePlainText(req.body?.razorpay_order_id, 120);
      const paymentId = sanitizePlainText(req.body?.razorpay_payment_id, 120);
      const signature = sanitizePlainText(req.body?.razorpay_signature, 256);

      if (!regId || !verifyReceiptToken(regId, receiptToken)) {
        res.status(403).json({ error: 'Invalid registration access token.' });
        return;
      }

      const record = await getRegistrationById(regId);
      if (!record) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      if (!record.payment.orderId || record.payment.orderId !== orderId) {
        res.status(400).json({ error: 'Order ID does not match this registration.' });
        return;
      }

      const isValid = verifyRazorpayPaymentSignature(orderId, paymentId, signature, keySecret);
      if (!isValid) {
        await updateRegistration(regId, (curr) => ({
          ...curr,
          paymentStatus: 'FAILED',
          payment: {
            ...curr.payment,
            paymentId,
            signatureVerified: false,
            status: 'FAILED',
            failureReason: 'Payment signature verification failed.',
          },
        }));
        res.status(400).json({ error: 'Cryptographic payment verification failed.' });
        return;
      }

      const paidAt = new Date().toISOString();
      const updated = await updateRegistration(regId, (curr) => ({
        ...curr,
        paymentStatus: 'SUCCESSFUL',
        payment: {
          ...curr.payment,
          orderId,
          paymentId,
          signatureVerified: true,
          status: 'SUCCESSFUL',
          paidAt,
          failureReason: undefined,
        },
      }));

      if (updated) {
        const config = await getEventConfig();
        const emailResult = await sendRegistrationConfirmationEmail(updated, config);
        if (emailResult.sent) {
          await updateRegistration(regId, (curr) => ({ ...curr, emailSent: true }));
        }
        res.json({ verified: true, registration: attachReceiptToken({ ...updated, emailSent: emailResult.sent }) });
        return;
      }
      res.status(500).json({ error: 'Failed to update registration status.' });
    } catch (err) {
      console.error('[payments/verify] error:', err);
      res.status(500).json({ error: 'Payment verification error.' });
    }
  });

  // --- Record cancelled / failed checkout attempt ---
  app.post('/api/payments/mark-attempt', async (req, res) => {
    try {
      const regId = sanitizePlainText(req.body?.registrationId, 40).toUpperCase();
      const receiptToken = sanitizePlainText(req.body?.receiptToken, 128);
      const status = req.body?.status === 'CANCELLED' ? 'CANCELLED' : 'FAILED';
      const reason = sanitizePlainText(req.body?.reason, 240);

      if (!regId || !verifyReceiptToken(regId, receiptToken)) {
        res.status(403).json({ error: 'Invalid registration access token.' });
        return;
      }
      const record = await getRegistrationById(regId);
      if (!record || record.paymentStatus === 'SUCCESSFUL') {
        res.status(409).json({ error: 'Registration cannot be modified.' });
        return;
      }

      const updated = await updateRegistration(regId, (curr) => ({
        ...curr,
        paymentStatus: status,
        payment: {
          ...curr.payment,
          status,
          failureReason: reason || undefined,
        },
      }));
      res.json(updated ? attachReceiptToken(updated) : null);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // --- Razorpay Webhook Reconciliation ---
  app.post('/api/webhooks/razorpay', async (req: AuthenticatedRequest, res) => {
    try {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
      if (!webhookSecret) {
        res.status(503).json({ error: 'Webhook secret not configured.' });
        return;
      }
      const sigHeader = String(req.headers['x-razorpay-signature'] || '');
      const rawBody = req.rawBody;
      if (!rawBody || !verifyRazorpayWebhookSignature(rawBody, sigHeader, webhookSecret)) {
        res.status(400).json({ error: 'Invalid webhook signature.' });
        return;
      }

      const event = req.body as {
        event?: string;
        payload?: { payment?: { entity?: { id?: string; order_id?: string; method?: string; error_description?: string } } };
      };
      const entity = event.payload?.payment?.entity;
      const orderId = entity?.order_id;
      if (!orderId) {
        res.json({ ok: true, ignored: true });
        return;
      }

      const reg = await getRegistrationByOrderId(orderId);
      if (!reg) {
        res.json({ ok: true, unmatched: true });
        return;
      }

      if (event.event === 'payment.captured') {
        const updated = await updateRegistration(reg.registrationId, (curr) => ({
          ...curr,
          paymentStatus: 'SUCCESSFUL',
          payment: {
            ...curr.payment,
            paymentId: entity.id || curr.payment.paymentId,
            method: entity.method || curr.payment.method,
            status: 'SUCCESSFUL',
            webhookVerified: true,
            signatureVerified: true,
            paidAt: curr.payment.paidAt || new Date().toISOString(),
            failureReason: undefined,
          },
        }));
        if (updated && !updated.emailSent) {
          const config = await getEventConfig();
          const mail = await sendRegistrationConfirmationEmail(updated, config);
          if (mail.sent) {
            await updateRegistration(reg.registrationId, (curr) => ({ ...curr, emailSent: true }));
          }
        }
      } else if (event.event === 'payment.failed' && reg.paymentStatus !== 'SUCCESSFUL') {
        await updateRegistration(reg.registrationId, (curr) => ({
          ...curr,
          paymentStatus: 'FAILED',
          payment: {
            ...curr.payment,
            paymentId: entity.id || curr.payment.paymentId,
            status: 'FAILED',
            webhookVerified: true,
            failureReason: entity.error_description || 'Payment failed via webhook',
          },
        }));
      } else if (event.event === 'refund.processed') {
        await updateRegistration(reg.registrationId, (curr) => ({
          ...curr,
          paymentStatus: 'REFUNDED',
          payment: {
            ...curr.payment,
            status: 'REFUNDED',
            webhookVerified: true,
          },
        }));
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('[webhook] error:', err);
      res.status(500).json({ error: 'Webhook processing error' });
    }
  });

  // --- Admin Auth Status / First-Run Setup / Login ---
  app.get('/api/admin/auth-status', async (_req, res) => {
    const envConfigured = await isEnvAdminConfigured();
    const adminCount = await countAdminUsers();
    res.json({
      setupRequired: !envConfigured && adminCount === 0,
      envConfigured,
      databaseMode: isUsingMongo() ? 'mongodb' : 'memory',
    });
  });

  app.post('/api/admin/bootstrap', async (req, res) => {
    try {
      if (await isEnvAdminConfigured()) {
        res.status(403).json({
          error: 'Admin access is managed via environment secrets. Please sign in directly.',
        });
        return;
      }
      if ((await countAdminUsers()) > 0) {
        res.status(403).json({
          error: 'An administrator account has already been created. Please sign in.',
        });
        return;
      }

      const parsed = adminSetupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup input.' });
        return;
      }

      const created = await createAdminUser({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: hashPassword(parsed.data.password),
        role: 'SUPER_ADMIN',
      });

      const token = signAdminToken({
        sub: created.id,
        email: created.email,
        name: created.name,
        role: created.role,
      });

      res.status(201).json({
        token,
        admin: {
          email: created.email,
          name: created.name,
          role: created.role,
          createdAt: created.createdAt,
        },
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Bootstrap failed' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const parsed = adminLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
        return;
      }

      const email = parsed.data.email.toLowerCase();
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

      if (envPasscode) {
        const emailMatches = !envEmail || safeStringEqual(email, envEmail);
        if (emailMatches && safeStringEqual(parsed.data.password, envPasscode)) {
          const adminUser = {
            email: envEmail || email,
            name: 'DRUNIX Administrator',
            role: 'SUPER_ADMIN' as const,
            createdAt: new Date().toISOString(),
          };
          const token = signAdminToken({
            sub: 'env-admin',
            email: adminUser.email,
            name: adminUser.name,
            role: adminUser.role,
          });
          res.json({ token, admin: adminUser });
          return;
        }
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }

      const found = await findAdminByEmail(email);
      if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }

      const token = signAdminToken({
        sub: found.id,
        email: found.email,
        name: found.name,
        role: found.role,
      });

      res.json({
        token,
        admin: {
          email: found.email,
          name: found.name,
          role: found.role,
          createdAt: found.createdAt,
        },
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Login failed' });
    }
  });

  // --- Protected Admin Endpoints ---
  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ admin: req.admin });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      const [stats, config] = await Promise.all([computeDashboardStats(), getEventConfig()]);
      const rz = getRazorpayStatus();
      res.json({
        stats,
        config: {
          ...config,
          razorpayConfigured: rz.configured,
          razorpayMode: rz.mode,
          databaseMode: isUsingMongo() ? 'mongodb' : 'memory',
          smtpConfigured: isSmtpConfigured(),
        },
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to load dashboard overview' });
    }
  });

  app.get('/api/admin/registrations', requireAdmin, async (req, res) => {
    try {
      const search = sanitizePlainText(req.query.search, 120).toLowerCase();
      const status = sanitizePlainText(req.query.status, 20).toUpperCase();

      let records = await listRegistrations();
      if (status && status !== 'ALL') {
        records = records.filter((r) => r.paymentStatus === status);
      }
      if (search) {
        records = records.filter((r) => {
          const hay = [
            r.registrationId,
            r.teamInfo.teamName,
            r.teamInfo.leaderName,
            r.teamInfo.leaderEmail,
            r.teamInfo.college,
            r.additionalInfo.preferredTheme,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(search);
        });
      }

      res.json({ registrations: records.map(attachReceiptToken) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to fetch registrations' });
    }
  });

  app.patch('/api/admin/registrations/:regId', requireAdmin, async (req, res) => {
    try {
      const regId = sanitizePlainText(req.params.regId, 40).toUpperCase();
      const parsed = paymentStatusUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update' });
        return;
      }

      const updated = await updateRegistration(regId, (curr) => ({
        ...curr,
        paymentStatus: parsed.data.paymentStatus,
        adminNotes: parsed.data.adminNotes ?? curr.adminNotes,
        payment: {
          ...curr.payment,
          status: parsed.data.paymentStatus,
          paidAt:
            parsed.data.paymentStatus === 'SUCCESSFUL'
              ? curr.payment.paidAt || new Date().toISOString()
              : curr.payment.paidAt,
        },
      }));

      if (!updated) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }
      res.json({ registration: attachReceiptToken(updated) });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to update registration' });
    }
  });

  app.get('/api/admin/export.csv', requireAdmin, async (_req, res) => {
    try {
      const records = await listRegistrations();
      const header = [
        'Registration ID',
        'Team Name',
        'Leader Name',
        'Leader Email',
        'Leader Phone',
        'College',
        'Department',
        'Course',
        'Year',
        'City',
        'State',
        'Theme',
        'Participants',
        'Base Fee (INR)',
        'Tax (INR)',
        'Total (INR)',
        'Payment Status',
        'Order ID',
        'Transaction ID',
        'Created At',
      ];
      const rows = records.map((r) =>
        [
          r.registrationId,
          r.teamInfo.teamName,
          r.teamInfo.leaderName,
          r.teamInfo.leaderEmail,
          r.teamInfo.leaderPhone,
          r.teamInfo.college,
          r.teamInfo.department,
          r.teamInfo.course,
          r.teamInfo.yearOfStudy,
          r.teamInfo.city,
          r.teamInfo.state,
          r.additionalInfo.preferredTheme,
          r.members.length,
          r.feeBreakdown.baseAmountInr,
          r.feeBreakdown.taxAmountInr,
          r.feeBreakdown.totalAmountInr,
          r.paymentStatus,
          r.payment.orderId || '',
          r.payment.paymentId || '',
          r.createdAt,
        ]
          .map(escapeCsvCell)
          .join(',')
      );

      const csv = [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="drunix-2026-registrations.csv"');
      res.send(csv);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'CSV export failed' });
    }
  });

  app.put('/api/admin/config', requireAdmin, async (req, res) => {
    try {
      const parsed = eventConfigUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid configuration values' });
        return;
      }
      const next = await updateEventConfig(parsed.data);
      const rz = getRazorpayStatus();
      res.json({
        ...next,
        razorpayConfigured: rz.configured,
        razorpayMode: rz.mode,
        databaseMode: isUsingMongo() ? 'mongodb' : 'memory',
        smtpConfigured: isSmtpConfigured(),
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to save configuration' });
    }
  });

  // --- Serve Vite Dev Middleware or Built SPA ---
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] DRUNIX HACKATHON 2026 server listening on http://localhost:${PORT}`);
    // Initialize database in background so port health checks pass immediately
    void initDatabase()
      .then((dbMode) => {
        console.log(`[server] Database initialized in ${dbMode} mode`);
      })
      .catch((err) => {
        console.warn('[server] Background database initialization warning:', (err as Error).message);
      });
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
