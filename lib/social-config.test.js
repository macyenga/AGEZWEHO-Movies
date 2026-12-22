import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeExternalUrl,
  resolveWhatsAppSocialUrl,
  getSocialConfig,
  getSocialLinks,
  getAllSocialLinks,
} from './social-config.js';

test('normalizeExternalUrl validates URLs and safely blocks non-HTTP schemes', () => {
  assert.equal(
    normalizeExternalUrl('https://www.instagram.com/agasobanuye_official/', 'https://fallback.test'),
    'https://www.instagram.com/agasobanuye_official/'
  );
  assert.equal(
    normalizeExternalUrl('tiktok.com/@agasobanuyerw', 'https://fallback.test'),
    'https://tiktok.com/@agasobanuyerw'
  );
  assert.equal(
    normalizeExternalUrl('javascript:alert(1)', 'https://fallback.test'),
    'https://fallback.test'
  );
  assert.equal(normalizeExternalUrl('', 'https://fallback.test'), 'https://fallback.test');
});

test('resolveWhatsAppSocialUrl prioritizes NEXT_PUBLIC_WHATSAPP_LINK and normalizes phone fallback', () => {
  assert.equal(
    resolveWhatsAppSocialUrl({
      whatsappLink: 'https://wa.me/250788392120',
      whatsappNumber: '0780000000',
    }),
    'https://wa.me/250788392120'
  );

  assert.equal(
    resolveWhatsAppSocialUrl({
      whatsappLink: '',
      whatsappNumber: '0788392120',
    }),
    'https://wa.me/250788392120'
  );
});

test('getSocialLinks builds WhatsApp, Instagram, and TikTok links from config keys', () => {
  const links = getSocialLinks({
    merchantName: 'Agasobanuye',
    whatsappLink: 'https://wa.me/250788392120',
    instagramUrl: 'https://www.instagram.com/agasobanuye.rw/',
    tiktokUrl: 'https://www.tiktok.com/@agasobanuye.rw',
  });

  assert.equal(links.length, 3);
  assert.deepEqual(
    links.map((l) => l.id),
    ['whatsapp', 'instagram', 'tiktok']
  );
  assert.equal(links[0].href, 'https://wa.me/250788392120');
  assert.equal(links[1].href, 'https://www.instagram.com/agasobanuye.rw/');
  assert.equal(links[2].href, 'https://www.tiktok.com/@agasobanuye.rw');
  assert.match(links[0].ariaLabel, /Agasobanuye/);
});

test('getAllSocialLinks places Telegram first (marked as group chat) followed by active platforms', () => {
  const links = getAllSocialLinks();
  assert.deepEqual(
    links.map((l) => l.id),
    ['telegram', 'instagram', 'tiktok', 'youtube', 'facebook', 'x']
  );
  assert.equal(links[0].isGroupChat, true);
  assert.ok(links[0].href.startsWith('https://t.me/'));
  assert.ok(links.every((l) => l.href.startsWith('https://')));

  const withWhatsApp = getAllSocialLinks({ whatsappLink: 'https://chat.whatsapp.com/exampleGroup' });
  const wa = withWhatsApp.find((l) => l.id === 'whatsapp');
  assert.ok(wa);
  assert.equal(wa.isGroupChat, true);
});

test('getSocialConfig supplies MoMo Pay 156833 and safe defaults without personal phone number', () => {
  const cfg = getSocialConfig({
    telegramUrl: '',
    whatsappLink: '',
    whatsappNumber: '',
    instagramUrl: '',
    tiktokUrl: '',
    youtubeUrl: '',
    facebookUrl: '',
    xUrl: '',
    siteUrl: '',
  });
  assert.equal(cfg.merchantName, 'Agasobanuye');
  assert.ok(cfg.telegramUrl.startsWith('https://t.me/'));
  assert.equal(cfg.momoCode, '156833');
  assert.equal(cfg.momoUssd, '*182*8*1*156833#');
  assert.equal(cfg.whatsappUrl, '');
  assert.ok(!JSON.stringify(cfg).includes('789690247'));
  assert.match(cfg.instagramUrl, /^https:\/\/www\.instagram\.com\//);
  assert.match(cfg.tiktokUrl, /^https:\/\/www\.tiktok\.com\//);
  assert.match(cfg.youtubeUrl, /^https:\/\/www\.youtube\.com\//);
  assert.match(cfg.facebookUrl, /^https:\/\/www\.facebook\.com\//);
  assert.match(cfg.xUrl, /^https:\/\/x\.com\//);
  assert.equal(cfg.siteUrl, 'https://agasobanuye.rw');
});

test('getDirectContactChannels exposes gated Telegram group, MoMo Pay 156833, and Email without 0789690247', async () => {
  const { getDirectContactChannels } = await import('./social-config.js');
  const channels = getDirectContactChannels();
  const tgChannel = channels.find((c) => c.id === 'telegram-channel');
  const momoPay = channels.find((c) => c.id === 'momo-pay');
  const emailDirect = channels.find((c) => c.id === 'email-direct');
  assert.ok(tgChannel);
  assert.equal(tgChannel.isGroupChat, true);
  assert.equal(tgChannel.href, 'https://t.me/+n3etNnm3RxI5NGZl');
  assert.ok(momoPay);
  assert.equal(momoPay.handle, '156833');
  assert.equal(momoPay.isGroupChat, false);
  assert.ok(emailDirect);
  assert.ok(!JSON.stringify(channels).includes('789690247'));
});
