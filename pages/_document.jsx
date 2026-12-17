import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="rw" className="dark" data-theme="dark">
 <Head>
  {/* Zero-FOUC High-Contrast Theme Initialization */}
  <script
    dangerouslySetInnerHTML={{
      __html: `(function(){try{var t=localStorage.getItem('agasobanuye_theme');var m=(t==='light'||t==='day'||t==='daylight')?'light':'dark';var r=document.documentElement;r.classList.remove('dark','light');r.classList.add(m);r.setAttribute('data-theme',m);r.style.colorScheme=m;}catch(e){}})();`,
    }}
  />
  {/* Fonts */}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

  {/* Favicon & PWA Icons */}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="shortcut icon" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/site.webmanifest" />

  {/* Theme */}
  <meta name="theme-color" content="#c9a84c" />
  <meta name="msapplication-TileColor" content="#0a0a0f" />

  {/* Primary SEO (page-specific description, keywords, OG & Twitter tags are injected per route via SEOHead) */}
  <meta name="author" content="Agasobanuye.rw" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="googlebot" content="index, follow" />
  <meta name="language" content="Kinyarwanda, English, French, Swahili, Kirundi" />
  <meta name="revisit-after" content="3 days" />
  <meta name="rating" content="general" />

  {/* Mobile / PWA */}
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Agasobanuye" />
  <meta name="application-name" content="Agasobanuye" />

  {/* Google Verification & AdSense */}
  <meta name="google-site-verification" content="4R4CtipfBA-100wi1HYBeuWjzYxL5I_hYzQlkjIh9q0" />
  {process.env.NEXT_PUBLIC_ADSENSE_CLIENT && (
    <>
      <meta name="google-adsense-account" content={process.env.NEXT_PUBLIC_ADSENSE_CLIENT} />
      <script
        async
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(process.env.NEXT_PUBLIC_ADSENSE_CLIENT)}`}
        crossOrigin="anonymous"
      />
    </>
  )}

  {/* JSON-LD Structured Data */}
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Agasobanuye.rw",
      "alternateName": ["Agasobanuye", "Agasobanuye.rw", "Agasobanuye Subtitles Studio", "Agasobanuye Live TV"],
      "url": "https://agasobanuye.rw",
      "description": "Rwanda's home for Agasobanuye movies, Live Rwanda TV, official movie subtitles (.SRT/.VTT), and a multi-language Subtitle Studio supporting Kinyarwanda, English, French, Swahili, and Kirundi.",
      "inLanguage": ["rw", "en", "fr", "sw"],
      "areaServed": [
        { "@type": "Country", "name": "Rwanda" },
        { "@type": "Place", "name": "Worldwide Diaspora" }
      ],
      "publisher": {
        "@type": "Organization",
        "name": "Agasobanuye.rw",
        "url": "https://agasobanuye.rw",
        "sameAs": [
          "https://t.me/+250789690247",
          "https://t.me/+n3etNnm3RxI5NGZl",
          "https://www.instagram.com/agasobanuye.rw/",
          "https://www.tiktok.com/@agasobanuye.rw",
          "https://www.youtube.com/@agasobanuyerw"
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+250789690247",
          "contactType": "customer support",
          "url": "https://t.me/+250789690247",
          "areaServed": "Worldwide",
          "availableLanguage": ["Kinyarwanda", "English", "French", "Swahili", "Kirundi"]
        }
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://agasobanuye.rw/finder?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    })}}
  />
</Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
