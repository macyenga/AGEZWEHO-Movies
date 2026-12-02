import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTH_COUNTRY_CODES,
  applyDialCodeToPhone,
  isSyntheticPhoneEmail,
  normalizeAuthPhone,
  isValidAuthEmail,
  phoneToSyntheticEmail,
  parseAuthIdentifier,
  validateAuthSignupInput,
  getUserContactSummary,
  getPasswordStrength,
} from './auth-helpers.js';

test('applyDialCodeToPhone formats local and cross-country numbers cleanly', () => {
  assert.ok(AUTH_COUNTRY_CODES.some((c) => c.dial === '+250'));
  assert.equal(applyDialCodeToPhone('0789690247', '+250'), '+250789690247');
  assert.equal(applyDialCodeToPhone('+250789690247', '+1'), '+1789690247');
  assert.equal(applyDialCodeToPhone('', '+44'), '+44 ');
});

test('normalizeAuthPhone normalizes Rwanda local and spaced numbers to E.164', () => {
  const mtn = normalizeAuthPhone('0789 690 247');
  assert.equal(mtn.valid, true);
  assert.equal(mtn.e164, '+250789690247');
  assert.equal(mtn.isRwanda, true);
  assert.equal(mtn.formatted, '+250 789 690 247');

  const airtelShort = normalizeAuthPhone('731234567');
  assert.equal(airtelShort.valid, true);
  assert.equal(airtelShort.e164, '+250731234567');

  const intl = normalizeAuthPhone('+1 (415) 555-0199');
  assert.equal(intl.valid, true);
  assert.equal(intl.e164, '+14155550199');
  assert.equal(intl.isRwanda, false);

  const doubleZero = normalizeAuthPhone('0032471234567');
  assert.equal(doubleZero.valid, true);
  assert.equal(doubleZero.e164, '+32471234567');
});

test('normalizeAuthPhone rejects invalid or too-short numbers', () => {
  assert.equal(normalizeAuthPhone('').valid, false);
  assert.equal(normalizeAuthPhone('12345').valid, false);
  assert.equal(normalizeAuthPhone('abc12345').valid, false);
});

test('parseAuthIdentifier detects email vs Rwanda/international phone', () => {
  const emailRes = parseAuthIdentifier('  Player@Gmail.com ');
  assert.equal(emailRes.kind, 'email');
  assert.equal(emailRes.valid, true);
  assert.equal(emailRes.value, 'player@gmail.com');

  const rwPhone = parseAuthIdentifier('0789690247');
  assert.equal(rwPhone.kind, 'phone');
  assert.equal(rwPhone.valid, true);
  assert.equal(rwPhone.value, '+250789690247');
  assert.equal(rwPhone.isRwanda, true);

  const intlPhone = parseAuthIdentifier('+44 7700 900077');
  assert.equal(intlPhone.kind, 'phone');
  assert.equal(intlPhone.valid, true);
  assert.equal(intlPhone.value, '+447700900077');
});

test('validateAuthSignupInput allows phone-only, email-only, or both', () => {
  const phoneOnly = validateAuthSignupInput({
    fullName: 'Kigali Fan',
    phone: '0789690247',
    password: 'secret123',
  });
  assert.equal(phoneOnly.valid, true);
  assert.equal(phoneOnly.normalized.phone, '+250789690247');
  assert.equal(phoneOnly.normalized.email, '');
  assert.equal(phoneOnly.normalized.authEmail, 'p250789690247@phone.agasobanuye.rw');
  assert.equal(isSyntheticPhoneEmail(phoneOnly.normalized.authEmail), true);

  const emailOnly = validateAuthSignupInput({
    email: 'abroad@example.com',
    password: 'secret123',
  });
  assert.equal(emailOnly.valid, true);
  assert.equal(emailOnly.normalized.authEmail, 'abroad@example.com');
  assert.equal(isSyntheticPhoneEmail(emailOnly.normalized.authEmail), false);

  const neither = validateAuthSignupInput({ password: 'secret123' });
  assert.equal(neither.valid, false);
  assert.match(neither.error, /phone number or an email/i);

  const badEmail = isValidAuthEmail('not-an-email');
  assert.equal(badEmail.valid, false);
});

test('getUserContactSummary hides synthetic internal email and prioritizes real contact', () => {
  const phoneUser = getUserContactSummary({
    id: 'u1',
    email: phoneToSyntheticEmail('+250789690247'),
    phone: '+250789690247',
    user_metadata: { full_name: 'Kigali Member', phone: '+250789690247' },
  });
  assert.equal(phoneUser.email, '');
  assert.equal(phoneUser.phoneDisplay, '+250 789 690 247');
  assert.equal(phoneUser.displayName, 'Kigali Member');
  assert.equal(phoneUser.primaryContact, '+250 789 690 247');

  const noNamePhoneUser = getUserContactSummary({
    id: 'u2',
    email: phoneToSyntheticEmail('+250789690247'),
    phone: '+250789690247',
  });
  assert.equal(noNamePhoneUser.displayName, '+250 789 690 247');
});

test('getPasswordStrength scores password lengths and complexity accurately', () => {
  assert.equal(getPasswordStrength('123').level, 'weak');
  assert.equal(getPasswordStrength('123456').level, 'fair');
  assert.equal(getPasswordStrength('Abcd1234').level, 'strong');
});
