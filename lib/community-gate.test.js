import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTRIBUTION_MOMO_DETAILS,
  isGroupChatUrl,
  isGroupChatLink,
  canProceedToGroupJoin,
  getGroupJoinCopy,
} from './community-gate.js';

test('CONTRIBUTION_MOMO_DETAILS exposes MoMo Pay 156833 without legacy phone number', () => {
  assert.equal(CONTRIBUTION_MOMO_DETAILS.code, '156833');
  assert.equal(CONTRIBUTION_MOMO_DETAILS.ussd, '*182*8*1*156833#');
  assert.ok(!JSON.stringify(CONTRIBUTION_MOMO_DETAILS).includes('789690247'));
});

test('isGroupChatUrl detects Telegram and WhatsApp group invites while ignoring share links', () => {
  assert.equal(isGroupChatUrl('https://t.me/+n3etNnm3RxI5NGZl'), true);
  assert.equal(isGroupChatUrl('https://chat.whatsapp.com/ABC123xyz'), true);
  assert.equal(isGroupChatUrl('https://wa.me/250788000111'), true);
  assert.equal(isGroupChatUrl('https://t.me/share/url?url=https://agasobanuye.rw'), false);
  assert.equal(isGroupChatUrl('https://wa.me/?text=Hello'), false);
  assert.equal(isGroupChatUrl('https://www.instagram.com/agasobanuye.rw/'), false);
  assert.equal(isGroupChatUrl(''), false);
});

test('isGroupChatLink flags Telegram/WhatsApp items accurately', () => {
  assert.equal(isGroupChatLink({ id: 'telegram', href: 'https://t.me/+n3etNnm3RxI5NGZl' }), true);
  assert.equal(isGroupChatLink({ id: 'whatsapp', href: 'https://chat.whatsapp.com/abc' }), true);
  assert.equal(isGroupChatLink({ id: 'custom', isGroupChat: true, href: 'https://example.com' }), true);
  assert.equal(isGroupChatLink({ id: 'instagram', href: 'https://www.instagram.com/agasobanuye.rw/' }), false);
  assert.equal(isGroupChatLink({ id: 'email-direct', href: 'mailto:macyenga@gmail.com' }), false);
});

test('canProceedToGroupJoin requires both contribution understanding checkboxes', () => {
  assert.equal(canProceedToGroupJoin({}), false);
  assert.equal(canProceedToGroupJoin({ understandsPurpose: true, knowsMomoCode: false }), false);
  assert.equal(canProceedToGroupJoin({ understandsPurpose: false, knowsMomoCode: true }), false);
  assert.equal(canProceedToGroupJoin({ understandsPurpose: true, knowsMomoCode: true }), true);
});

test('getGroupJoinCopy returns clean EN and RW copy with MoMo Pay 156833 and no legacy phone', () => {
  const en = getGroupJoinCopy({ name: 'Telegram', platform: 'telegram' }, 'en');
  const rw = getGroupJoinCopy({ name: 'Telegram', platform: 'telegram' }, 'rw');

  assert.match(en.title, /Telegram/);
  assert.match(en.checkboxMomo, /156833/);
  assert.ok(!JSON.stringify(en).includes('789690247'));

  assert.match(rw.title, /Telegram/);
  assert.match(rw.checkboxMomo, /156833/);
  assert.ok(!JSON.stringify(rw).includes('789690247'));
});
