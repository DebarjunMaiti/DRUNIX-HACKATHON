import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRegistrationFee,
  escapeCsvCell,
  findDuplicateMemberEmails,
  generateRegistrationId,
  getCountdownParts,
} from './hackathonLogic';
import { isSafeHttpUrl, teamInfoSchema } from './validation';

test('calculateRegistrationFee computes per-team fee with 28% GST accurately', () => {
  const fee = calculateRegistrationFee(3000, 28, 4, 'PER_TEAM');
  assert.equal(fee.baseAmountInr, 3000);
  assert.equal(fee.taxAmountInr, 840);
  assert.equal(fee.totalAmountInr, 3840);
  assert.equal(fee.participantCount, 4);
});

test('calculateRegistrationFee computes per-member fee accurately', () => {
  const fee = calculateRegistrationFee(250, 10, 3, 'PER_MEMBER');
  assert.equal(fee.baseAmountInr, 750);
  assert.equal(fee.taxAmountInr, 75);
  assert.equal(fee.totalAmountInr, 825);
});

test('generateRegistrationId matches DRX-2026 format and avoids collisions', () => {
  const existing = new Set<string>(['DRX-2026-AAAAAA']);
  const id = generateRegistrationId(existing);
  assert.match(id, /^DRX-2026-[A-Z0-9]{6}$/);
  assert.equal(existing.has(id), false);
});

test('findDuplicateMemberEmails detects case-insensitive duplicates', () => {
  const duplicates = findDuplicateMemberEmails([
    { email: 'Alice@Example.edu' },
    { email: 'bob@example.edu' },
    { email: 'alice@example.edu ' },
  ]);
  assert.deepEqual(duplicates, ['alice@example.edu']);
});

test('escapeCsvCell neutralizes spreadsheet formula injection and quotes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('Team "Alpha"'), `"Team ""Alpha"""`);
  assert.equal(escapeCsvCell('+919999999999'), `"'+919999999999"`);
});

test('getCountdownParts returns exact time segments and handles expired timestamps', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  const target = '2026-01-03T04:05:06Z';
  assert.deepEqual(getCountdownParts(target, now), {
    days: 2,
    hours: 4,
    minutes: 5,
    seconds: 6,
    isExpired: false,
  });
  assert.equal(getCountdownParts('2025-01-01T00:00:00Z', now).isExpired, true);
});

test('isSafeHttpUrl rejects javascript and data URIs', () => {
  assert.equal(isSafeHttpUrl('https://github.com/drunix'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
  assert.equal(isSafeHttpUrl(''), true);
});

test('teamInfoSchema validates required fields cleanly', () => {
  const valid = teamInfoSchema.safeParse({
    teamName: 'Vector Forge',
    leaderName: 'Aarav Sen',
    leaderEmail: 'aarav@institute.edu',
    leaderPhone: '+919876543210',
    college: 'National Institute of Engineering',
    department: 'Computer Science',
    course: 'B.Tech',
    yearOfStudy: '3rd Year',
    city: 'Bengaluru',
    state: 'Karnataka',
  });
  assert.equal(valid.success, true);

  const invalid = teamInfoSchema.safeParse({
    teamName: 'A',
    leaderName: '',
    leaderEmail: 'not-an-email',
    leaderPhone: '123',
    college: '',
    department: '',
    course: '',
    yearOfStudy: '',
    city: '',
    state: '',
  });
  assert.equal(invalid.success, false);
});
