import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeLinkList,
  validateOptionalHttpUrl,
  sanitizeShopSubmission,
  sanitizeNewsSubmission,
} from './submission-security.js';

test('sanitizeLinkList strips unsafe javascript/data URLs and deduplicates valid links', () => {
  const result = sanitizeLinkList([
    { label: 'XSS', url: 'javascript:alert(1)' },
    { label: 'DataURI', url: 'data:text/html,<script>alert(1)</script>' },
    { label: 'Mirror A', url: 'https://cdn.example.com/movie.mp4', color: '#c9a84c' },
    { label: 'Mirror A Dup', url: 'https://cdn.example.com/movie.mp4' },
    { label: 'Mirror B', url: 'http://media.example.org/watch', color: 'bad-color' },
  ]);

  assert.equal(result.length, 2);
  assert.equal(result[0].label, 'Mirror A');
  assert.equal(result[0].url, 'https://cdn.example.com/movie.mp4');
  assert.equal(result[0].color, '#c9a84c');
  assert.equal(result[1].color, undefined);
});

test('validateOptionalHttpUrl rejects unsafe protocols and allows empty or https URLs', () => {
  assert.deepEqual(validateOptionalHttpUrl('', 'Poster URL'), { ok: true, url: null });
  assert.equal(validateOptionalHttpUrl('javascript:alert(1)', 'Poster URL').ok, false);
  assert.deepEqual(validateOptionalHttpUrl('https://img.example.com/p.jpg', 'Poster URL'), {
    ok: true,
    url: 'https://img.example.com/p.jpg',
  });
});

test('sanitizeShopSubmission validates required fields and rejects unsafe image URLs', () => {
  const bad = sanitizeShopSubmission({
    title: 'Headset',
    seller_whatsapp: '+250788000000',
    image_url: 'javascript:evil()',
  });
  assert.equal(bad.ok, false);

  const good = sanitizeShopSubmission({
    title: '  Wireless Earbuds  ',
    seller_whatsapp: ' +250788000000 ',
    price: ' 15,000 RWF ',
    image_url: 'https://cdn.example.com/earbuds.jpg',
  });
  assert.equal(good.ok, true);
  assert.equal(good.data.title, 'Wireless Earbuds');
  assert.equal(good.data.seller_whatsapp, '+250788000000');
  assert.equal(good.data.price, '15,000 RWF');
});

test('sanitizeNewsSubmission ignores spoofed author_id and derives it from authenticatedUser', () => {
  const res = sanitizeNewsSubmission(
    {
      title: 'Kigali Film Festival',
      author_id: 'spoofed-admin-id',
      image_url: 'https://cdn.example.com/kff.jpg',
    },
    { id: 'verified-user-123', email: 'creator@agasobanuye.rw' }
  );

  assert.equal(res.ok, true);
  assert.equal(res.data.author_id, 'verified-user-123');

  const anonRes = sanitizeNewsSubmission(
    { title: 'Public Update', author_id: 'spoofed-id' },
    null
  );
  assert.equal(anonRes.ok, true);
  assert.equal(anonRes.data.author_id, null);
});
