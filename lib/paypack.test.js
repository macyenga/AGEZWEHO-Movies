import test from 'node:test';
import assert from 'node:assert/strict';
import { toPaypackPhone, isValidRwandaPhone, isPaypackConfigured, PAYPACK_MERCHANT_NAME } from './server/paypack.js';
import {
  buildWhatsAppConfirmationUrl,
  formatRwf,
  normalizeRwandaPhone,
  MOMO_VIRTUAL_CARD_CONFIG,
  PRO_SUBSCRIPTION_PLANS,
  resolveProPlan,
  resolveMinimumPaymentAmount,
  resolvePaymentPurpose,
} from './paypack-client.js';

test('toPaypackPhone and normalizeRwandaPhone normalize various Rwandan phone formats', () => {
  for (const fn of [toPaypackPhone, normalizeRwandaPhone]) {
    assert.equal(fn('+250788392120'), '0788392120');
    assert.equal(fn('250788392120'), '0788392120');
    assert.equal(fn('788392120'), '0788392120');
    assert.equal(fn('0788392120'), '0788392120');
    assert.equal(fn('0738392120'), '0738392120');
    assert.equal(fn('0791234567'), '0791234567');
    assert.equal(fn('0721234567'), '0721234567');
    assert.equal(fn(' 078 839 2120 '), '0788392120');
  }
});

test('isValidRwandaPhone validates authentic Rwandan network prefixes', () => {
  assert.equal(isValidRwandaPhone('0788392120'), true);
  assert.equal(isValidRwandaPhone('0791234567'), true);
  assert.equal(isValidRwandaPhone('0738392120'), true);
  assert.equal(isValidRwandaPhone('0721234567'), true);
  assert.equal(isValidRwandaPhone('+250788392120'), true);

  assert.equal(isValidRwandaPhone('0718392120'), false);
  assert.equal(isValidRwandaPhone('0778392120'), false);
  assert.equal(isValidRwandaPhone('12345'), false);
  assert.equal(isValidRwandaPhone(''), false);
});

test('Paypack is properly configured with merchant name Iradukunda Didier', () => {
  assert.equal(isPaypackConfigured(), true);
  assert.equal(PAYPACK_MERCHANT_NAME, 'Iradukunda Didier');
});

test('buildWhatsAppConfirmationUrl uses .env whatsappLink and includes merchant Iradukunda Didier', () => {
  const url = buildWhatsAppConfirmationUrl({
    whatsappLink: 'https://wa.me/250788392120',
    merchantName: 'Iradukunda Didier',
    amount: 1500,
    phone: '0788392120',
    paypackRef: 'paypack_ref_12345',
    txRef: 'AGZ_999',
    purpose: 'Support Agasobanuye.rw',
  });

  assert.ok(url.startsWith('https://wa.me/250788392120?text='));
  const parsed = new URL(url);
  const text = parsed.searchParams.get('text') || '';
  assert.ok(text.includes('Iradukunda Didier'));
  assert.ok(text.includes('1,500 RWF') || text.includes('1500'));
  assert.ok(text.includes('0788392120'));
  assert.ok(text.includes('paypack_ref_12345'));
  assert.ok(text.includes('AGZ_999'));
});

test('buildWhatsAppConfirmationUrl preserves existing query params when custom whatsappLink is supplied', () => {
  const url = buildWhatsAppConfirmationUrl({
    whatsappLink: 'https://api.whatsapp.com/send?phone=250788392120',
    merchantName: 'Iradukunda Didier',
    amount: 2000,
  });

  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('phone'), '250788392120');
  assert.ok((parsed.searchParams.get('text') || '').includes('Merchant: Iradukunda Didier'));
});

test('formatRwf formats amounts cleanly', () => {
  assert.equal(formatRwf(1000), '1,000 RWF');
  assert.equal(formatRwf(0), '0 RWF');
});

test('MOMO_VIRTUAL_CARD_CONFIG exposes *182*2*6# USSD code and Mastercard network', () => {
  assert.equal(MOMO_VIRTUAL_CARD_CONFIG.ussdCode, '*182*2*6#');
  assert.equal(MOMO_VIRTUAL_CARD_CONFIG.network, 'Mastercard');
});

test('PRO_SUBSCRIPTION_PLANS and resolveProPlan resolve multi-month Pro pricing cleanly', () => {
  assert.deepEqual(
    PRO_SUBSCRIPTION_PLANS.map((p) => ({ id: p.id, months: p.months, amount: p.amount })),
    [
      { id: 'pro_1m', months: 1, amount: 2000 },
      { id: 'pro_3m', months: 3, amount: 5000 },
      { id: 'pro_12m', months: 12, amount: 18000 },
    ]
  );

  assert.equal(resolveProPlan({ months: 1 }).amount, 2000);
  assert.equal(resolveProPlan({ months: 1, subscriptionPrice: 2500 }).amount, 2500);
  assert.equal(resolveProPlan({ months: 3 }).amount, 5000);
  assert.equal(resolveProPlan({ months: 12 }).amount, 18000);
  assert.equal(resolveProPlan({ months: 6 }).amount, 12000);
  assert.equal(resolveProPlan({ months: 6 }).purpose, 'Pro Membership (6 Months)');
  assert.equal(resolveProPlan({ months: 99 }).months, 12);
  assert.equal(resolveProPlan({ months: 0 }).months, 1);
});

test('resolveMinimumPaymentAmount and resolvePaymentPurpose keep rules consistent across all payment flows', () => {
  assert.equal(resolveMinimumPaymentAmount({ subscriptionPlan: 'pro' }), 2000);
  assert.equal(resolveMinimumPaymentAmount({ subscriptionPlan: 'pro', months: 3 }), 5000);
  assert.equal(resolveMinimumPaymentAmount({ subscriptionPlan: 'pro', months: 12 }), 18000);
  assert.equal(resolveMinimumPaymentAmount({ requestId: 'req_1' }), 50);
  assert.equal(resolveMinimumPaymentAmount({}), 100);

  assert.equal(resolvePaymentPurpose({ subscriptionPlan: 'pro' }), 'Pro Membership (1 Month)');
  assert.equal(resolvePaymentPurpose({ subscriptionPlan: 'pro', months: 3 }), 'Pro Membership (3 Months)');
  assert.equal(resolvePaymentPurpose({ subscriptionPlan: 'pro', months: 12 }), 'Pro Membership (12 Months)');
  assert.equal(resolvePaymentPurpose({ gameId: 'game_1' }), 'Game Unlock');
  assert.equal(resolvePaymentPurpose({ requestId: 'req_1' }), 'Request Vote Boost');
  assert.equal(resolvePaymentPurpose({}), 'Support Agasobanuye.rw');
  assert.equal(resolvePaymentPurpose({ purpose: 'Custom Note', requestId: 'req_1' }), 'Custom Note');
});
