import '../styles/globals.css';
import { useEffect } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import DonationFloat from '../components/DonationFloat';
import ErrorBoundary from '../components/ErrorBoundary';
import OfflineIndicator from '../components/OfflineIndicator';
import { registerPwaServiceWorker } from '../hooks/usePWAInstall';
import { AuthProvider } from '../contexts/AuthContext';
import { DonateProvider } from '../contexts/DonateContext';
import { LanguageProvider } from '../contexts/LanguageContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { TrailerProvider } from '../contexts/TrailerContext';
import { CommunityGateProvider } from '../contexts/CommunityGateContext';
import {
  MOVIE_CARD_SELECTOR,
  REVEAL_PENDING_CLASS,
  REVEAL_VISIBLE_CLASS,
  getRevealStaggerDelay,
  isElementInOrAboveViewport,
  shouldObserveMovieCard,
  prefersReducedMotionEnabled,
} from '../lib/reveal-observer';

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } },
  exit:    { opacity: 0, y: -6, transition: { duration: 0.12 } },
};

function useMovieCardRevealObserver(routeKey) {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const rootContainer = document.getElementById('main-content') || document.body;
    const reducedMotion = prefersReducedMotionEnabled(window.matchMedia?.bind(window));
    const cleanupTimers = new Set();
    const observedElements = new Set();

    const markRevealed = (el, staggerIndex = 0) => {
      if (!el || el.dataset?.revealState === 'revealed') return;
      const delayMs = reducedMotion ? 0 : getRevealStaggerDelay(staggerIndex);
      if (delayMs > 0) {
        el.style.transitionDelay = `${delayMs}ms`;
      } else {
        el.style.transitionDelay = '';
      }
      el.classList.remove(REVEAL_PENDING_CLASS);
      el.classList.add(REVEAL_VISIBLE_CLASS);
      el.dataset.revealState = 'revealed';

      const clearDelayTimer = window.setTimeout(() => {
        el.style.transitionDelay = '';
        cleanupTimers.delete(clearDelayTimer);
      }, delayMs + 560);
      cleanupTimers.add(clearDelayTimer);
    };

    let intersectionObserver = null;
    if (!reducedMotion && typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          let batchIndex = 0;
          entries.forEach((entry) => {
            if (!entry.isIntersecting && entry.intersectionRatio <= 0) return;
            const target = entry.target;
            markRevealed(target, batchIndex);
            batchIndex += 1;
            intersectionObserver?.unobserve(target);
            observedElements.delete(target);
          });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -24px 0px',
        }
      );
    }

    const scanCards = () => {
      const cards = rootContainer.querySelectorAll(MOVIE_CARD_SELECTOR);
      const viewportHeight = window.innerHeight || 900;
      const viewportWidth = window.innerWidth || 1440;
      let immediateIdx = 0;

      cards.forEach((el) => {
        if (!shouldObserveMovieCard(el)) return;

        if (reducedMotion || !intersectionObserver) {
          markRevealed(el, 0);
          return;
        }

        const rect = el.getBoundingClientRect();
        if (isElementInOrAboveViewport(rect, viewportHeight, viewportWidth, 24)) {
          // If it was waiting off-screen and scrolled into view, fade it in smoothly
          if (el.classList.contains(REVEAL_PENDING_CLASS)) {
            markRevealed(el, immediateIdx);
            immediateIdx += 1;
          } else {
            // Above-the-fold on initial render stays crisp immediately
            markRevealed(el, 0);
          }
          intersectionObserver.unobserve(el);
          observedElements.delete(el);
          return;
        }

        if (!observedElements.has(el)) {
          el.classList.add(REVEAL_PENDING_CLASS);
          el.dataset.revealState = 'pending';
          observedElements.add(el);
          intersectionObserver.observe(el);
        }
      });
    };

    let rafId = null;
    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        scanCards();
      });
    };

    scanCards();
    const postTransitionTimer = window.setTimeout(scanCards, 240);
    cleanupTimers.add(postTransitionTimer);

    let mutationObserver = null;
    if (typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        scheduleScan();
      });
      mutationObserver.observe(rootContainer, {
        childList: true,
        subtree: true,
      });
    }

    window.addEventListener('resize', scheduleScan, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      cleanupTimers.forEach((id) => window.clearTimeout(id));
      cleanupTimers.clear();
      window.removeEventListener('resize', scheduleScan);
      mutationObserver?.disconnect();
      intersectionObserver?.disconnect();
      observedElements.clear();
    };
  }, [routeKey]);
}

export default function App({ Component, pageProps, router }) {
  useMovieCardRevealObserver(router.asPath);

  useEffect(() => {
    registerPwaServiceWorker();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <DonateProvider>
              <CommunityGateProvider>
                <TrailerProvider>
                  <a href="#main-content" className="skip-link">
                    Skip to main content
                  </a>
                  <Navbar />
                  <main id="main-content" tabIndex={-1} className="outline-none">
                    <ErrorBoundary>
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={router.route}
                          variants={pageVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="page-wrapper pt-12 md:pt-0"
                        >
                          <Component {...pageProps} />
                        </motion.div>
                      </AnimatePresence>
                    </ErrorBoundary>
                  </main>
                  <Footer />
                  <DonationFloat />
                  <OfflineIndicator />
                </TrailerProvider>
              </CommunityGateProvider>
            </DonateProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
