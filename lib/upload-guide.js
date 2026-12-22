import { UPLOADER_MONETIZATION_CONFIG } from './uploader-earnings.js';

export const UPLOAD_DESTINATIONS = [
  {
    id: 'movie',
    href: '/submit',
    labelEn: 'Agasobanuye Movie',
    labelRw: 'Filime Isomye',
    descEn: '50% tips + 250 RWF / 1K views',
    descRw: '50% z’inkunga + 250 RWF / 1,000',
  },
  {
    id: 'vault',
    href: '/submit-game',
    labelEn: 'Private Vault / Game',
    labelRw: 'Imikino & Amashusho',
    descEn: 'Keep 70% of paid unlocks',
    descRw: '70% y’ibyo abaguzi bishyuye',
  },
  {
    id: 'news',
    href: '/news/submit',
    labelEn: 'Cinema News',
    labelRw: 'Amakuru y’Imyidagaduro',
    descEn: 'Publish trailers & updates',
    descRw: 'Tangaza amakuru mashya',
  },
  {
    id: 'shop',
    href: '/shop/submit',
    labelEn: 'Shop Listing',
    labelRw: 'Icuruza mu Isoko',
    descEn: 'Sell gear & digital items',
    descRw: 'Curuza ibikoresho na serivisi',
  },
];

export const PLATFORM_GUIDES = [
  {
    id: 'telegram',
    name: 'Telegram',
    badgeEn: 'Recommended',
    badgeRw: 'Biteganywa cyane',
    bestForEn: 'Fast mobile downloads & large HD files (up to 2 GB free).',
    bestForRw: 'Gukurura byihuse kuri telefoni na dosiye nini za HD (kugeza kuri 2 GB).',
    exampleUrl: 'https://t.me/yourchannel/123',
    stepsEn: [
      'Upload the movie file to your Telegram channel (public channels work best for instant access).',
      'Tap the 3 dots on the post and select "Copy Link" — avoid copying only the channel username.',
      'Paste that exact post link in Download Links and include quality info like "1080p HD" or "Part 1".',
    ],
    stepsRw: [
      'Shyira filime kuri channel yawe ya Telegram (channel ifunguye iroroha cyane ku bareba).',
      'Kanda utudomo 3 kuri iyo post uhitemo "Copy Link" — wirinde gushyiraho izina rya channel gusa.',
      'Shyira iyo link muri Download Links wongeremo ubusobanuro nka "1080p HD" cyangwa "Igice cya 1".',
    ],
    tipEn: 'Never link a private group that expires unless you add the permanent invite note in Link Info.',
    tipRw: 'Ntushyireho link ya group ifunze irangira vuba utavuze uburyo abareba bayigeraho.',
  },
  {
    id: 'gdrive',
    name: 'Google Drive',
    badgeEn: 'Watch + Download',
    badgeRw: 'Kureba + Gukurura',
    bestForEn: 'Direct browser streaming & reliable desktop/mobile downloads.',
    bestForRw: 'Kurebera ako kanya kuri browser no gukurura neza kuri telefoni na mudasobwa.',
    exampleUrl: 'https://drive.google.com/file/d/FILE_ID/view',
    stepsEn: [
      'Upload your MP4/MKV file to Google Drive, then right-click → Share.',
      'Under General access, change "Restricted" to "Anyone with the link" (Viewer).',
      'Click "Copy link" and paste it in Watch Online (for streaming) and/or Download Links.',
    ],
    stepsRw: [
      'Shyira dosiye yawe ya MP4/MKV kuri Google Drive, hanyuma ukande right-click → Share.',
      'Muri General access, hindura "Restricted" uyishyire kuri "Anyone with the link" (Viewer).',
      'Kanda "Copy link" uyishyire muri Watch Online (kureba) cyangwa Download Links (gukurura).',
    ],
    tipEn: 'Links left on "Restricted" are rejected automatically because viewers see "Access Denied".',
    tipRw: 'Link zasizwe kuri "Restricted" zirangwa kuko abareba basanga "Access Denied".',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    badgeEn: 'Instant Stream',
    badgeRw: 'Kureba Ako Kanya',
    bestForEn: 'Trailers, full free releases, and Kinyarwanda subtitle playback.',
    bestForRw: 'Trailers, filime z’ubuntu, no gukina hamwe na subtitles z’Ikinyarwanda.',
    exampleUrl: 'https://www.youtube.com/watch?v=VIDEO_ID',
    stepsEn: [
      'Set the YouTube video visibility to "Public" or "Unlisted" (never "Private").',
      'Copy the full video link from Share → Copy Link (youtu.be or youtube.com/watch).',
      'Paste it under Watch Online and click "Test Play" right inside the form to confirm it loads.',
    ],
    stepsRw: [
      'Shyira videwo ya YouTube kuri "Public" cyangwa "Unlisted" (ntukayishyire kuri "Private").',
      'Kora Copy kuri link yuzuye (Share → Copy Link).',
      'Yishyire muri Watch Online maze ukande "Test Play" kugira ngo ugenzure ko ikina neza.',
    ],
    tipEn: 'Use "Test Play" before submitting so our review approves your upload faster.',
    tipRw: 'Koresha "Test Play" mbere yo kohereza kugira ngo admin yemeze upload yawe vuba.',
  },
  {
    id: 'mega',
    name: 'Mega / MediaFire',
    badgeEn: 'Backup Mirror',
    badgeRw: 'Link y’Inyongera',
    bestForEn: 'Backup mirror links so viewers still download if one host hits a limit.',
    bestForRw: 'Link y’inyongera kugira ngo abareba bakomeze gukurura igihe indi link yagize ikibazo.',
    exampleUrl: 'https://mega.nz/file/ID#KEY',
    stepsEn: [
      'Upload the file to Mega.nz or MediaFire and wait until 100% completes.',
      'For Mega.nz, choose "Get link" and include the full URL with the #decryptionKey at the end.',
      'Label clearly with file size and quality (e.g. "720p · 680 MB").',
    ],
    stepsRw: [
      'Shyira dosiye kuri Mega.nz cyangwa MediaFire utegereze ko irangira 100%.',
      'Kuri Mega.nz, hitamo "Get link" wongeremo link yuzuye ifite #key ku mpera.',
      'Andika neza ubunini na quality (urugero: "720p · 680 MB").',
    ],
    tipEn: 'Adding 2 working mirrors increases viewer satisfaction, shares, and Gurira MB tips.',
    tipRw: 'Gushyiraho link 2 zikora byongera abareba n’inkunga za Gurira MB ubona.',
  },
  {
    id: 'subtitles',
    name: 'Subtitles',
    badgeEn: 'Bonus Quality',
    badgeRw: 'Subtitles',
    bestForEn: 'Attach direct .SRT or .VTT subtitle links (especially Kinyarwanda!).',
    bestForRw: 'Ongeraho link za .SRT cyangwa .VTT (cyane cyane iz’Ikinyarwanda!).',
    exampleUrl: 'https://example.com/movie-rw.vtt',
    stepsEn: [
      'Need Kinyarwanda subtitles? Open our Subtitles Studio (/subtitles) to fetch & translate cue lines.',
      'Host the finished .VTT or .SRT file on a direct HTTPS link (GitHub raw, archive.org, or public CDN).',
      'Select the language (Kinyarwanda, English, French, or Swahili) and paste the file URL.',
    ],
    stepsRw: [
      'Ukeneye subtitles z’Ikinyarwanda? Fungura Subtitles Studio (/subtitles) ubikore mu buryo bworoshye.',
      'Bika dosiye ya .VTT cyangwa .SRT kuri link ya HTTPS ifunguye (GitHub raw cyangwa CDN).',
      'Hitamo ururimi (Ikinyarwanda, English, French, Swahili) ushyiremo link yayo.',
    ],
    tipEn: 'Uploads with subtitles and a poster image get featured higher in search results.',
    tipRw: 'Filime zifite subtitles n’ifoto (poster) zigaragara mbere mu bushakashatsi.',
  },
];

function hasValidHttpUrl(url) {
  const value = String(url || '').trim();
  return /^https?:\/\/.+\..+/i.test(value);
}

export function evaluateUploadReadiness({
  title = '',
  year = '',
  uploadedBy = '',
  posterUrl = '',
  watchLinks = [],
  links = [],
  subtitles = [],
  momoNumber = '',
  momoValid = false,
} = {}) {
  const hasTitle = String(title || '').trim().length >= 2;
  const hasYear = /^\d{4}$/.test(String(year || '').trim());
  const validWatchCount = (Array.isArray(watchLinks) ? watchLinks : []).filter((l) =>
    hasValidHttpUrl(l?.url)
  ).length;
  const validDownloadCount = (Array.isArray(links) ? links : []).filter((l) =>
    hasValidHttpUrl(l?.url)
  ).length;
  const validSubtitleCount = (Array.isArray(subtitles) ? subtitles : []).filter((s) =>
    hasValidHttpUrl(s?.url)
  ).length;
  const hasWorkingLink = validWatchCount + validDownloadCount > 0;
  const hasPoster = hasValidHttpUrl(posterUrl);
  const hasCredit = String(uploadedBy || '').trim().length >= 2;
  const hasPayout = Boolean(momoValid && String(momoNumber || '').trim());

  const checks = [
    {
      id: 'basics',
      done: hasTitle && hasYear,
      required: true,
      weight: 30,
      labelEn: 'Title & Release Year',
      labelRw: 'Izina n’Umwaka wa Filime',
      hintEn: 'Search OMDB/TMDB to auto-fill title, year & poster.',
      hintRw: 'Shakisha kuri OMDB/TMDB kugira ngo izina, umwaka n’ifoto byiyuzuze.',
    },
    {
      id: 'link',
      done: hasWorkingLink,
      required: true,
      weight: 35,
      labelEn: 'Working Stream or Download Link',
      labelRw: 'Link yo Kureba cyangwa Gukurura',
      hintEn: 'Add at least 1 valid https:// Watch Online or Download URL.',
      hintRw: 'Ongeraho nibura link 1 ya https:// ikora neza yo kureba cyangwa gukurura.',
    },
    {
      id: 'credit',
      done: hasCredit,
      required: false,
      weight: 10,
      labelEn: 'Creator / Interpreter Credit',
      labelRw: 'Izina ryawe / Uwasobanuye',
      hintEn: 'Get recognized publicly on the movie page.',
      hintRw: 'Izina ryawe rigaragara ku mugaragaro kuri paji ya filime.',
    },
    {
      id: 'poster',
      done: hasPoster,
      required: false,
      weight: 10,
      labelEn: 'Poster Artwork',
      labelRw: 'Ifoto ya Filime (Poster)',
      hintEn: 'Auto-filled when you pick a match from the title search.',
      hintRw: 'Iyuzura mu buryo bwikora iyo uhisemo filime mu bushakashatsi.',
    },
    {
      id: 'momo',
      done: hasPayout,
      required: false,
      weight: 10,
      labelEn: 'MoMo / Airtel Payout Number',
      labelRw: 'Nimero ya MoMo / Airtel yo Kwishyurwa',
      hintEn: 'Required later to receive your tips & view bonuses.',
      hintRw: 'Ikenerwa kugira ngo ubone inkunga n’inyungu z’amarebera.',
    },
    {
      id: 'subtitles',
      done: validSubtitleCount > 0,
      required: false,
      weight: 5,
      labelEn: 'Subtitles (.SRT / .VTT)',
      labelRw: 'Subtitles (.SRT / .VTT)',
      hintEn: 'Optional bonus — boosts accessibility & watch time.',
      hintRw: 'Si itegeko ariko byongera abareba n’ubwiza bwa filime.',
    },
  ];

  const score = checks.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0);
  const completedCount = checks.filter((item) => item.done).length;
  const requiredReady = hasTitle && hasYear;
  const firstMissing = checks.find((item) => !item.done) || null;

  return {
    score,
    completedCount,
    totalChecks: checks.length,
    requiredReady,
    hasWorkingLink,
    validWatchCount,
    validDownloadCount,
    validSubtitleCount,
    checks,
    nextTipEn: firstMissing
      ? firstMissing.hintEn
      : 'Everything looks great — ready to submit for fast review!',
    nextTipRw: firstMissing
      ? firstMissing.hintRw
      : 'Byose bimeze neza — witeguye kohereza kugira ngo byemezwe vuba!',
  };
}

export function getUploadGuidanceCopy(language = 'en') {
  const isRw = language === 'rw';
  const tipPct = Math.round(UPLOADER_MONETIZATION_CONFIG.movieTipShareRate * 100);
  const gamePct = Math.round(UPLOADER_MONETIZATION_CONFIG.gameUnlockShareRate * 100);
  const per1k = UPLOADER_MONETIZATION_CONFIG.movieViewBonusPer1k;
  const minPay = UPLOADER_MONETIZATION_CONFIG.minPayoutRwf.toLocaleString();

  if (isRw) {
    return {
      ctaBadge: 'Gahunda y’Abashyiraho Filime',
      ctaTitle: 'Shyiraho Agasobanuye Kawe — Uhembwe kuri MoMo',
      ctaSubtitle: `Sangiza abareba filime zisomye, ibikino cyangwa subtitles zikora neza. Ubona ${tipPct}% y’inkunga za Gurira MB, ${per1k} RWF kuri buri view 1,000, cyangwa ${gamePct}% kuri Private Vault.`,
      ctaPrimary: 'Ohereza Filime Ubu',
      ctaSecondary: 'Reba Amabwiriza Yuzuye',
      ctaSteps: [
        { num: '01', title: 'Hitamo Filime', desc: 'Shakisha izina kugira ngo umwaka n’ifoto byiyuzuze.' },
        { num: '02', title: 'Ongeraho Link Ikora', desc: 'Telegram, Google Drive, YouTube, Mega cyangwa subtitles.' },
        { num: '03', title: 'Injiza kuri MoMo', desc: `Bikurwa guhera kuri ${minPay} RWF kuri MTN MoMo / Airtel.` },
      ],
      pageTitle: 'Ohereza Agasobanuye',
      pageSubtitle: 'Amabwiriza yuzuye yo kohereza filime, series cyangwa anime ikora neza ukinjiza amafaranga.',
      guideHeading: 'Amabwiriza Yuzuye yo Kohereza',
      guideSubheading: 'Kurikira izi ntambwe kugira ngo upload yawe yemezwe vuba.',
      readinessTitle: 'Uko Upload Yawe Iteguye',
      previewTitle: 'Uko Izagaragara',
      faqTitle: 'Ibibazo Bikunze Kubazwa',
      faqs: [
        {
          q: 'Bisaba igihe kingana iki kugira ngo filime igaragare?',
          a: 'Admin agenzura link zose zoherejwe kugira ngo zikore neza. Iyo link ikora neza kandi ifoto n’izina byuzuye, yemezwa vuba.',
        },
        {
          q: 'Kuki link ya Google Drive ishobora kwangwa?',
          a: 'Iyo wasize setting kuri "Restricted", abareba babona Access Denied. Hindura ushyire kuri "Anyone with the link" mbere yo kohereza.',
        },
        {
          q: 'Nabona nte amafaranga yanjye?',
          a: `Inyungu zibikwa mu gikapu cyawe (Creator Wallet) kuri /earnings. Ushobora gusaba kubikuza guhera kuri ${minPay} RWF kuri MTN MoMo cyangwa Airtel Money.`,
        },
      ],
      nextStepsTitle: 'Ibikurikiraho Nyuma yo Kohereza',
      nextSteps: [
        'Admin aragenzura ko link yawe ifunguka neza kandi idafite ikibazo.',
        'Iyo yemejwe, igaragara ku rutonde rwa Agasobanuye.rw iriho izina ryawe.',
        'Kurikirana views, inkunga n’ubwishyu bwa MoMo muri paji ya Creator Earnings.',
      ],
      navLabel: 'Ohereza',
      footerLabel: 'Ohereza Filime',
      heroLabel: 'Ohereza & Injiza',
    };
  }

  return {
    ctaBadge: 'Creator & Uploader Program',
    ctaTitle: 'Upload Your Agasobanuye — Get Paid via MoMo',
    ctaSubtitle: `Every working movie, series, or subtitle upload helps Rwanda’s community grow. Earn ${tipPct}% of viewer Gurira MB tips, ${per1k} RWF per 1,000 verified views, and ${gamePct}% on Private Vault unlocks.`,
    ctaPrimary: 'Upload Now & Earn',
    ctaSecondary: 'Full Upload Guide',
    ctaSteps: [
      { num: '01', title: 'Auto-Fill Details', desc: 'Search a title to pull poster, year, and plot instantly.' },
      { num: '02', title: 'Add a Working Link', desc: 'Telegram, Google Drive, YouTube, Mega, or .SRT/.VTT subtitles.' },
      { num: '03', title: 'Withdraw to MoMo', desc: `Request payouts from ${minPay} RWF via MTN MoMo or Airtel.` },
    ],
    pageTitle: 'Add Agasobanuye',
    pageSubtitle: 'Step-by-step guided upload for movies, series, and anime — built for fast approval and creator payouts.',
    guideHeading: 'Full Upload Guidance',
    guideSubheading: 'Follow the host guide below so your links pass review on the first try.',
    readinessTitle: 'Upload Readiness',
    previewTitle: 'Live Listing Preview',
    faqTitle: 'Quick Upload FAQ',
    faqs: [
      {
        q: 'How long does admin review take?',
        a: 'Every submission is checked for working links before going live. Uploads with a valid stream/download link, title, year, and poster are approved fastest.',
      },
      {
        q: 'Why do Google Drive links sometimes get rejected?',
        a: 'Files left on "Restricted" show "Access Denied" to viewers. Set General Access to "Anyone with the link" (Viewer) before copying the URL.',
      },
      {
        q: 'How do creator payouts work?',
        a: `Sign in before uploading so views and viewer tips automatically credit your Creator Wallet (/earnings). Withdraw from ${minPay} RWF to MTN MoMo or Airtel Money.`,
      },
    ],
    nextStepsTitle: 'What Happens Next',
    nextSteps: [
      'Our team verifies that your stream or download link opens cleanly without errors.',
      'Once approved, your release goes live with your creator credit and subtitle support.',
      'Track views, Gurira MB tips, and MoMo payout requests anytime inside Creator Earnings.',
    ],
    navLabel: 'Upload',
    footerLabel: 'Upload Movie',
    heroLabel: 'Upload & Earn',
  };
}
