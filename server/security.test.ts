import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  hashPassword,
  signAdminToken,
  signReceiptToken,
  verifyAdminToken,
  verifyPassword,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyReceiptToken,
} from './security';

test('hashPassword and verifyPassword work with scrypt salting', () => {
  const hash1 = hashPassword('StrongPass#2026');
  const hash2 = hashPassword('StrongPass#2026');
  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('StrongPass#2026', hash1), true);
  assert.equal(verifyPassword('WrongPass', hash1), false);
});

test('verifyRazorpayPaymentSignature validates genuine HMAC-SHA256 signatures', () => {
  const secret = 'test_webhook_secret_key';
  const orderId = 'order_DRX123';
  const paymentId = 'pay_DRX456';
  const validSig = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret), true);
  assert.equal(verifyRazorpayPaymentSignature(orderId, paymentId, validSig + '0', secret), false);
  assert.equal(verifyRazorpayPaymentSignature(orderId, 'pay_TAMPERED', validSig, secret), false);
});

test('verifyRazorpayWebhookSignature validates raw webhook payload signatures', () => {
  const secret = 'whsec_test_123';
  const payload = JSON.stringify({ event: 'payment.captured', id: 'evt_1' });
  const validSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  assert.equal(verifyRazorpayWebhookSignature(payload, validSig, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(payload + ' ', validSig, secret), false);
});

test('signAdminToken and verifyAdminToken round-trip claims cleanly', () => {
  const token = signAdminToken({
    sub: 'admin-1',
    email: 'admin@drunix2026.org',
    name: 'Lead Organizer',
    role: 'SUPER_ADMIN',
  });
  const verified = verifyAdminToken(token);
  assert.ok(verified);
  assert.equal(verified.email, 'admin@drunix2026.org');
  assert.equal(verified.role, 'SUPER_ADMIN');
  assert.equal(verifyAdminToken('invalid.token.value'), null);
});

test('receipt token verifies only matching registration IDs', () => {
  const token = signReceiptToken('DRX-2026-AB12CD');
  assert.equal(verifyReceiptToken('DRX-2026-AB12CD', token), true);
  assert.equal(verifyReceiptToken('DRX-2026-OTHER1', token), false);
});
