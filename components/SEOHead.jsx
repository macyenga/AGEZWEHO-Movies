import Head from 'next/head';
import { resolveSiteBaseUrl, DEFAULT_OG_IMAGE_PATH, SITE_NAME } from '../lib/movie-seo';

export default function SEOHead({
  title,
  description,
  ogTitle,
  ogDescription,
  ogImage,
  ogImageAlt,
  ogType = 'website',
  canonical,
  videoReleaseDate,
  videoTags,
  jsonLd,
  noIndex = false,
  keywords,
}) {
  const siteUrl = resolveSiteBaseUrl();
  const defaultImage = `${siteUrl}${DEFAULT_OG_IMAGE_PATH}`;

  const t = title
    ? title.includes(SITE_NAME)
      ? title
      : `${title} — ${SITE_NAME}`
    : `${SITE_NAME} — Rwanda's Home for Agasobanuye Movies & Entertainment`;
  const d =
    description ||
    "Rwanda's #1 home for Agasobanuye movies, series & anime. Watch Agasobanuye Rocky 2026, Rocky Kimomo, Sankara 2026, Agent Kim, Gashya 2026 Netflix, Mujyosi Store — completely free.";
  const ogT = ogTitle || t;
  const ogD = ogDescription || d;
  const ogI = ogImage || defaultImage;
  const ogAlt = ogImageAlt || ogT;
  const c =
    canonical ||
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : siteUrl);

  const normalizedTags = Array.isArray(videoTags) ? videoTags.filter(Boolean) : [];

  return (
    <Head>
      <title>{t}</title>
      <meta key="description" name="description" content={d} />
      {keywords && <meta key="keywords" name="keywords" content={keywords} />}
      {noIndex && <meta key="robots" name="robots" content="noindex, nofollow" />}
      <link key="canonical" rel="canonical" href={c} />

      <meta key="og:type" property="og:type" content={ogType} />
      <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
      <meta key="og:title" property="og:title" content={ogT} />
      <meta key="og:description" property="og:description" content={ogD} />
      <meta key="og:image" property="og:image" content={ogI} />
      <meta key="og:image:alt" property="og:image:alt" content={ogAlt} />
      <meta key="og:url" property="og:url" content={c} />
      <meta key="og:locale" property="og:locale" content="rw_RW" />
      <meta key="og:locale:alternate:en" property="og:locale:alternate" content="en_US" />
      <meta key="og:locale:alternate:fr" property="og:locale:alternate" content="fr_FR" />
      <meta key="og:locale:alternate:sw" property="og:locale:alternate" content="sw_KE" />

      {videoReleaseDate && <meta key="og:video:release_date" property="og:video:release_date" content={videoReleaseDate} />}
      {normalizedTags.map((tag) => (
        <meta key={`og:video:tag:${tag}`} property="og:video:tag" content={tag} />
      ))}

      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta key="twitter:title" name="twitter:title" content={ogT} />
      <meta key="twitter:description" name="twitter:description" content={ogD} />
      <meta key="twitter:image" name="twitter:image" content={ogI} />
      <meta key="twitter:image:alt" name="twitter:image:alt" content={ogAlt} />
      <meta key="twitter:site" name="twitter:site" content="@agasobanuyerw" />

      <link key="alt:rw" rel="alternate" hrefLang="rw" href={c} />
      <link key="alt:en" rel="alternate" hrefLang="en" href={c} />
      <link key="alt:fr" rel="alternate" hrefLang="fr" href={c} />
      <link key="alt:sw" rel="alternate" hrefLang="sw" href={c} />
      <link key="alt:x-default" rel="alternate" hrefLang="x-default" href={c} />

      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(Array.isArray(jsonLd) ? jsonLd : [jsonLd].filter(Boolean)),
          }}
        />
      )}
    </Head>
  );
}
