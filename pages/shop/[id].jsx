import { motion } from 'framer-motion';
import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import { supabaseAdmin } from '../../lib/server/supabase-admin';
import { ArrowLeft, MessageCircle, ShoppingBag, Clock, Tag, Share2, AlertTriangle } from 'lucide-react';

function formatWhatsApp(phone) {
  const cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) return `250${cleaned.slice(1)}`;
  if (cleaned.startsWith('250')) return cleaned;
  return cleaned;
}

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24); if (d < 7) return `${d}d ago`;
  return new Date(date).toLocaleDateString();
}

export default function ShopDetail({ item }) {
  if (!item || item.status !== 'active') return (
    <div className="min-h-screen flex items-center justify-center bg-deep">
      <CinematicBackground />
      <div className="text-center z-10">
        <AlertTriangle size={40} className="mx-auto mb-3" style={{ color: '#fbbf24' }} />
        <h1 className="font-cinzel text-xl mb-4" style={{ color: '#fbbf24' }}>Not Available</h1>
        <Link href="/shop"><span className="btn-ghost px-4 py-2 rounded-lg text-sm inline-block cursor-pointer">← Back to Shop</span></Link>
      </div>
    </div>
  );

  const waLink = `https://wa.me/${formatWhatsApp(item.seller_whatsapp)}?text=${encodeURIComponent(`Hi, I'm interested in "${item.title}" listed on Agasobanuye.rw Shop.`)}`;

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: item.title, url: window.location.href });
    } else {
      navigator.clipboard?.writeText(window.location.href);
    }
  };

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead title={item.title} description={item.description || item.title} canonical={`https://agasobanuye.rw/shop/${item.id}`} />
      <CinematicBackground />

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 pt-20 pb-24">
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
          <Link href="/shop">
            <motion.div whileHover={{ x: -3 }} className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-80"
              style={{ color: 'var(--muted)' }}>
              <ArrowLeft size={13} /> Back to Shop
            </motion.div>
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)', boxShadow: 'var(--shadow-card)' }}>

          {/* Image */}
          {item.image_url ? (
            <div className="aspect-video overflow-hidden" style={{ background: 'var(--bg3)' }}>
              <img src={item.image_url} alt={item.title} className="w-full h-full object-cover"
                onError={e => e.target.style.display = 'none'} />
            </div>
          ) : (
            <div className="aspect-video flex items-center justify-center" style={{ background: 'var(--bg-card-subtle)' }}>
              <ShoppingBag size={48} style={{ color: 'var(--dim)' }} />
            </div>
          )}

          <div className="p-6">
            {/* Meta */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="text-[10px] px-2 py-0.5 rounded font-medium" style={{ background: 'var(--accent-bg)', color: 'var(--gold2)' }}>
                {item.category}
              </span>
              <span className="text-[11px] flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                <Clock size={10} /> {timeAgo(item.created_at)}
              </span>
              <motion.button type="button" whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
                onClick={handleShare}
                className="ml-auto flex items-center gap-1 text-[11px] transition-opacity hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--gold2)' }}>
                <Share2 size={12} /> Share
              </motion.button>
            </div>

            {/* Title */}
            <h1 className="font-cinzel font-bold text-xl mb-2 leading-tight" style={{
              fontFamily: 'Cinzel,serif',
              color: 'var(--text)',
            }}>{item.title}</h1>

            {/* Price */}
            {item.price && (
              <div className="flex items-center gap-2 mb-4">
                <Tag size={14} style={{ color: 'var(--gold2)' }} />
                <span className="text-lg font-bold" style={{ color: 'var(--gold2)' }}>{item.price}</span>
              </div>
            )}

            {/* Seller */}
            <div className="flex items-center gap-2 mb-4 p-3 rounded-xl" style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border-subtle)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-bg)', color: 'var(--gold2)' }}>
                {item.seller_name?.charAt(0) || '?'}
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text)' }}>{item.seller_name}</p>
                <p className="text-[10px]" style={{ color: 'var(--muted)' }}>Seller</p>
              </div>
            </div>

            {/* Description */}
            {item.description && (
              <div className="text-sm leading-relaxed mb-6 whitespace-pre-wrap" style={{ color: 'var(--text2)' }}>
                {item.description}
              </div>
            )}

            {/* WhatsApp CTA */}
            <motion.a whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              href={waLink} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl text-sm font-semibold"
              style={{
                background: 'var(--green-bg)',
                border: '1px solid var(--green-border)',
                color: 'var(--green)',
              }}>
              <MessageCircle size={20} />
              Contact via WhatsApp
            </motion.a>
            <p className="text-[11px] text-center mt-2" style={{ color: 'var(--muted)' }}>
              Deal directly with the seller. Agasobanuye.rw is not responsible for transactions.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export async function getServerSideProps({ params }) {
  try {
    const { data: item } = await supabaseAdmin
      .from('shop')
      .select('*')
      .eq('id', params.id)
      .single();
    if (!item) return { notFound: true };
    return { props: { item } };
  } catch {
    return { notFound: true };
  }
}
