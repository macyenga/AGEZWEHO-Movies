import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OPEN_SYNC_TTL_MS,
  OPEN_SOURCE_FEEDS,
  isSafeOpenSyncUrl,
  shouldRefreshSync,
  parseRssOrAtomFeed,
  parseM3uChannels,
  mergeUniqueRecords,
  cleanAgasobanuyeSearchTitle,
} from './open-sources.js';

test('OPEN_SOURCE_FEEDS excludes generic movie/TV catalog scrapers and focuses on Agasobanuye helpers', () => {
  assert.equal('tvmazeShows' in OPEN_SOURCE_FEEDS, false);
  assert.equal('internetArchiveMovies' in OPEN_SOURCE_FEEDS, false);
  assert.ok(OPEN_SOURCE_FEEDS.rwandaNewsRss.length >= 3);
  assert.ok(OPEN_SOURCE_FEEDS.iptvPlaylists.length >= 2);
});

test('isSafeOpenSyncUrl allows verified open sources and blocks private/SSRF targets', () => {
  assert.equal(isSafeOpenSyncUrl('https://www.igihe.com/spip.php?page=backend'), true);
  assert.equal(isSafeOpenSyncUrl('https://www.ktpress.rw/feed/'), true);
  assert.equal(isSafeOpenSyncUrl('https://iptv-org.github.io/iptv/countries/rw.m3u'), true);
  assert.equal(isSafeOpenSyncUrl('https://rest.opensubtitles.org/search/query-pushpa'), true);

  assert.equal(isSafeOpenSyncUrl('https://evil.example.com/feed.xml'), false);
  assert.equal(isSafeOpenSyncUrl('http://127.0.0.1:3000/api/admin'), false);
  assert.equal(isSafeOpenSyncUrl('http://169.254.169.254/latest/meta-data', true), false);
  assert.equal(isSafeOpenSyncUrl('http://192.168.1.10/stream.m3u8', true), false);
  assert.equal(isSafeOpenSyncUrl('https://user:pass@www.igihe.com/feed'), false);
  assert.equal(isSafeOpenSyncUrl('http://stream.example.com/live.m3u8', true), false);
  assert.equal(isSafeOpenSyncUrl('https://stream.example.com/live.m3u8', true), true);
});

test('shouldRefreshSync respects TTL freshness window', () => {
  const now = 1_700_000_000_000;
  assert.equal(shouldRefreshSync(0, DEFAULT_OPEN_SYNC_TTL_MS, now), true);
  assert.equal(shouldRefreshSync(now - 5 * 60 * 1000, DEFAULT_OPEN_SYNC_TTL_MS, now), false);
  assert.equal(shouldRefreshSync(now - 31 * 60 * 1000, DEFAULT_OPEN_SYNC_TTL_MS, now), true);
});

test('cleanAgasobanuyeSearchTitle strips interpreter prefixes for accurate subtitle lookups', () => {
  assert.equal(cleanAgasobanuyeSearchTitle('Agasobanuye: Rocky 2026 — The Agent'), '');
  assert.equal(cleanAgasobanuyeSearchTitle('Agasobanuye: Sankara 2026 — Bloodline'), '');
  assert.equal(cleanAgasobanuyeSearchTitle('Mirzapur Season 3'), 'Mirzapur');
  assert.equal(cleanAgasobanuyeSearchTitle('Pushpa 2: The Rule'), 'Pushpa 2: The Rule');
});

test('parseRssOrAtomFeed extracts clean news stories and strips unsafe HTML/scripts', () => {
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
    <channel>
      <item>
        <title><![CDATA[Amakuru mashya: Kigali Film Festival 2026]]></title>
        <link>https://www.igihe.com/amakuru/kigali-film-2026</link>
        <description><![CDATA[<script>alert(1)</script><p>Abasobanuzi bakomeye bahuriye i Kigali.</p>]]></description>
        <pubDate>Tue, 15 Dec 2026 08:30:00 GMT</pubDate>
        <media:thumbnail url="https://www.igihe.com/images/poster.jpg" />
      </item>
      <item>
        <title>Blocked Local Link Story</title>
        <link>http://127.0.0.1/internal</link>
        <description>Safe summary text</description>
      </item>
    </channel>
  </rss>`;

  const parsed = parseRssOrAtomFeed(rss, {
    sourceName: 'Igihe Amakuru',
    defaultCategory: 'Amakuru agezweho',
    limit: 5,
  });

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].title, 'Amakuru mashya: Kigali Film Festival 2026');
  assert.ok(!parsed[0].content.includes('<script>'));
  assert.ok(parsed[0].content.includes('Abasobanuzi bakomeye bahuriye i Kigali.'));
  assert.equal(parsed[0].image_url, 'https://www.igihe.com/images/poster.jpg');
  assert.equal(parsed[0].source_url, 'https://www.igihe.com/amakuru/kigali-film-2026');
  assert.equal(parsed[1].source_url, null);
});

test('parseM3uChannels parses valid HTTPS HLS channels and ignores insecure/private streams', () => {
  const m3u = `#EXTM3U
#EXTINF:-1 tvg-language="kin" group-title="Rwanda",Kigali Open Channel
https://cdn.example.org/live/kigali.m3u8
#EXTINF:-1 group-title="Unsafe",Local Trap
http://127.0.0.1:8080/trap.m3u8
#EXTINF:-1 group-title="Unsafe",Plain HTTP Stream
http://cdn.example.org/live/plain.m3u8`;

  const parsed = parseM3uChannels(m3u, { category: 'Rwanda TV', region: 'Rwanda', limit: 5 });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].label, 'Kigali Open Channel');
  assert.equal(parsed[0].url, 'https://cdn.example.org/live/kigali.m3u8');
  assert.equal(parsed[0].category, 'Rwanda TV');
});

test('mergeUniqueRecords deduplicates by id, title, and url without overwriting seeds', () => {
  const existing = [
    { id: 'pushpa-2-the-rule', title: 'Pushpa 2: The Rule', views: 112400 },
  ];
  const incoming = [
    { id: 'dup-id', title: 'Pushpa 2: The Rule', views: 10 },
    { id: 'agahinde-rocky', title: 'Agahinde', views: 129800 },
  ];

  const { merged, addedCount } = mergeUniqueRecords(existing, incoming);
  assert.equal(addedCount, 1);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].views, 112400);
});
