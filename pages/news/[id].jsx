import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { supabaseAdmin } from '../../lib/server/supabase-admin';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import ScrollProgressBar from '../../components/ScrollProgressBar';
import { ArrowLeft, Heart, MessageCircle, Clock, Share2, Smartphone, Crown, HeartHandshake } from 'lucide-react';

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 7) return `${d}d ago`;
  return new Date(date).toLocaleDateString();
}

export default function NewsDetail({ news }) {
  const [likes, setLikes] = useState(news?.likes || 0);
  const [showTip, setShowTip] = useState(false);

  if (!news) return (
    <div className="min-h-screen flex items-center justify-center bg-deep">
      <CinematicBackground />
      <div className="text-center z-10">
        <h1 className="font-cinzel text-xl mb-4" style={{ color: '#38bdf8' }}>Not Found</h1>
        <Link href="/news"><span className="btn-ghost px-4 py-2 rounded-lg text-sm inline-block cursor-pointer">← Back</span></Link>
      </div>
    </div>
  );

  const handleLike = async () => {
    const res = await fetch(`/api/news/${news.id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setLikes(data.likes);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: news.title, url: window.location.href });
    } else {
      navigator.clipboard?.writeText(window.location.href);
    }
  };

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead title={news.title} description={news.content || news.title} canonical={`https://agasobanuye.rw/news/${news.id}`} />
      <ScrollProgressBar label={`${news.title} reading progress`} accent="sky" />
      <CinematicBackground />

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 pt-20 pb-24">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
          <Link href="/news">
            <motion.div whileHover={{ x: -3 }} className="inline-flex items-center gap-1.5 text-xs transition-colors hover:opacity-80"
              style={{ color: 'var(--muted)' }}>
              <ArrowLeft size={13} /> Back to Amakuru
            </motion.div>
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-2xl"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--blue-border)', boxShadow: 'var(--shadow-card)' }}>

          {/* Meta */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-xs font-medium" style={{ color: 'var(--blue)' }}>{news.author_name}</span>
            <span className="text-[10px]" style={{ color: 'var(--dim)' }}>·</span>
            <span className="text-[11px] px-2 py-0.5 rounded font-medium" style={{ background: 'var(--blue-bg)', color: 'var(--blue)' }}>
              {news.category}
            </span>
            <span className="text-[11px] flex items-center gap-1 ml-auto" style={{ color: 'var(--muted)' }}>
              <Clock size={10} /> {timeAgo(news.created_at)}
            </span>
          </div>

          {/* Title */}
          <h1 className="font-cinzel font-bold text-xl mb-4 leading-tight" style={{
            fontFamily: 'Cinzel,serif',
            color: 'var(--text)',
          }}>{news.title}</h1>

          {/* Image */}
          {news.image_url && (
            <div className="rounded-xl overflow-hidden mb-4">
              <img src={news.image_url} alt={news.title} className="w-full object-cover max-h-96"
                onError={e => e.target.style.display = 'none'} />
            </div>
          )}

          {/* Content */}
          {news.content && (
            <div className="text-sm leading-relaxed mb-6 whitespace-pre-wrap" style={{ color: 'var(--text2)' }}>
              {news.content}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-4 pt-4" style={{ borderTop: '1px solid var(--border-subtle)' }}>
            <motion.button type="button" whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={handleLike}
              className="flex items-center gap-1.5 text-xs transition-opacity hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--muted)' }}>
              <Heart size={15} style={{ color: 'var(--danger)' }} /> <span>{likes}</span>
            </motion.button>
            <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--muted)' }}>
              <MessageCircle size={15} /> {news.comments_count || 0}
            </span>
            {news.publisher_momo && (
              <motion.button type="button" whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                onClick={() => setShowTip(true)}
                className="flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--green)' }}>
                <Smartphone size={14} /> Tip
              </motion.button>
            )}
            <motion.button type="button" whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={handleShare}
              className="flex items-center gap-1.5 text-xs ml-auto transition-opacity hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--blue)' }}>
              <Share2 size={14} /> Share
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* Tip Modal */}
      <AnimatePresence>
        {showTip && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
            onClick={() => { setShowTip(false); }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl p-6"
              style={{ background: 'var(--bg3)', border: '1px solid var(--accent-border)', boxShadow: 'var(--shadow-card)' }}>
              <HeartHandshake size={36} style={{ color: 'var(--gold)', margin: '0 auto 12px', display: 'block' }} />
              <h3 className="font-cinzel text-lg mb-1 text-center" style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold2)' }}>Tip Publisher</h3>
              <p className="text-xs text-center mb-4" style={{ color: 'var(--text2)' }}>
                Support <strong style={{ color: 'var(--blue)' }}>{news.author_name}</strong> for their news post
              </p>
              <p className="text-xs leading-relaxed mb-4 text-center" style={{ color: 'var(--muted)' }}>
                Tip via a secure MTN MoMo / Airtel Money donation — funds reach the publisher automatically.
              </p>
              <Link href="/support">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium mb-2"
                  style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--gold2)' }}>
                  <Smartphone size={16} /> Donate via MTN MoMo / Airtel
                </motion.div>
              </Link>
              <Link href="/subscribe">
                <div className="p-2 rounded-xl text-center cursor-pointer"
                  style={{ background: 'var(--warn-bg)', border: '1px solid var(--warn-border)' }}>
                  <p className="text-[11px]" style={{ color: 'var(--gold2)' }}>
                    <Crown size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
                    Go Pro — support all publishers, no per-tip fees
                  </p>
                </div>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export async function getServerSideProps({ params }) {
  try {
    const { data: news } = await supabaseAdmin
      .from('news')
      .select('*')
      .eq('id', params.id)
      .single();
    if (!news) return { notFound: true };
    return { props: { news } };
  } catch {
    return { notFound: true };
  }
}
