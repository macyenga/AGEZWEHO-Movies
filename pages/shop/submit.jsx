import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import SEOHead from '../../components/SEOHead';
import CinematicBackground from '../../components/CinematicBackground';
import { ArrowLeft, Send, Image as ImageIcon, Loader2, Smartphone, CheckCircle2, ShoppingBag, AlertTriangle, MessageCircle, DollarSign, Info } from 'lucide-react';

const CATEGORIES = [
  'Electronics', 'Fashion', 'Phones & Tablets', 'Vehicles',
  'Property', 'Home & Garden', 'Sports', 'Books', 'Services', 'Other',
];

export default function SubmitShop() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [sellerWhatsapp, setSellerWhatsapp] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [whatsappLink, setWhatsappLink] = useState('');

  if (success) return (
    <div className="min-h-screen bg-deep flex items-center justify-center">
      <CinematicBackground />
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 text-center px-6 max-w-md">
        <CheckCircle2 size={56} className="mx-auto mb-4" style={{ color: 'var(--green)' }} />
        <h2 className="font-cinzel text-2xl mb-2" style={{ fontFamily: 'Cinzel,serif', color: 'var(--green)' }}>Listed!</h2>
        <p className="text-sm mb-6" style={{ color: 'var(--text2)' }}>Your item is now live on Shop.</p>
        <div className="flex gap-3 justify-center">
          <Link href="/shop">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ background: 'var(--gold)', color: 'var(--accent-ink)' }}>
              <ShoppingBag size={14} /> View Shop
            </motion.div>
          </Link>
          <motion.button type="button" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => { setSuccess(false); setTitle(''); setDescription(''); setPrice(''); setImageUrl(''); setSellerName(''); setSellerWhatsapp(''); setWhatsappLink(''); }}
            className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
            List Another
          </motion.button>
        </div>
      </motion.div>
    </div>
  );

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    if (!sellerWhatsapp.trim()) { setError('WhatsApp number is required for buyers to contact you'); return; }
    setPosting(true);
    setError('');
    try {
      const res = await fetch('/api/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          price: price.trim() || null,
          image_url: imageUrl.trim() || null,
          category,
          seller_name: sellerName.trim() || 'Anonymous',
          seller_whatsapp: sellerWhatsapp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to list');
      setWhatsappLink(`https://wa.me/${sellerWhatsapp.trim().replace(/^0/, '250')}`);
      setSuccess(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="min-h-screen bg-deep">
      <SEOHead title="Sell an Item" description="List an item for sale on Agasobanuye.rw Shop" canonical="https://agasobanuye.rw/shop/submit" />
      <CinematicBackground />

      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 pt-20 pb-24">
        <motion.div initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
          <Link href="/shop">
            <motion.div whileHover={{ x: -3 }} className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-80"
              style={{ color: 'var(--muted)' }}>
              <ArrowLeft size={13} /> Back to Shop
            </motion.div>
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}>
            <ShoppingBag size={24} style={{ color: 'var(--gold2)' }} />
          </div>
          <h1 className="font-cinzel font-bold text-xl mb-2" style={{
            fontFamily: 'Cinzel,serif',
            color: 'var(--gold2)',
          }}>Sell an Item</h1>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>List your item for free — buyers contact you directly on WhatsApp</p>
          <div className="divider-gold w-16 mx-auto mt-3" />
        </motion.div>

        {/* How it works */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="mb-4 p-4 rounded-xl" style={{ background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' }}>
          <div className="flex gap-3 items-start">
            <Info size={16} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--gold2)' }} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold mb-1" style={{ color: 'var(--gold2)' }}>How it works</p>
              <ul className="text-[11px] leading-relaxed space-y-0.5" style={{ color: 'var(--text2)' }}>
                <li>List your item — no account needed, no fees</li>
                <li>Interested buyers contact you directly via WhatsApp</li>
                <li>You handle the deal, delivery, and payment yourself</li>
                <li>We just connect buyers and sellers</li>
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Image Guide */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="mb-6 p-4 rounded-xl"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--accent-border)', boxShadow: 'var(--shadow-card)' }}>
          <div className="flex gap-3 items-start">
            <Info size={16} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--gold2)' }} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--gold2)' }}>Image Guide — How to Add an Image</p>
              <ol className="text-[11px] leading-relaxed space-y-1" style={{ color: 'var(--text2)' }}>
                <li><span style={{ color: 'var(--gold2)' }}>1.</span> Go to <strong>https://postimages.org</strong> (free, no account needed)</li>
                <li><span style={{ color: 'var(--gold2)' }}>2.</span> Click <strong>&ldquo;Choose your images&rdquo;</strong> and select your photo</li>
                <li><span style={{ color: 'var(--gold2)' }}>3.</span> Wait for upload, then copy the <strong>&ldquo;Direct link&rdquo;</strong> URL</li>
                <li><span style={{ color: 'var(--gold2)' }}>4.</span> Paste that URL into the <strong>Image URL</strong> field below</li>
                <li className="pt-1" style={{ color: 'var(--muted)' }}>Alternatively use ImgBB, Imgur, or any image host with a direct image URL.</li>
              </ol>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="space-y-5 p-6 rounded-2xl"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)', backdropFilter: 'blur(20px)' }}>

          {/* Title */}
          <div>
            <label htmlFor="shop-title-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
              Title <span style={{ color: 'var(--danger)' }}>*</span>
              <span className="ml-2 text-[10px] normal-case tracking-normal tabular-nums" style={{ color: 'var(--muted)' }}>{title.length}/100</span>
            </label>
            <input id="shop-title-input" className={`input-dark w-full px-3 py-2 rounded-lg text-sm ${error && !title.trim() ? 'border-red-500/40' : ''}`}
              value={title} onChange={e => { if (e.target.value.length <= 100) setTitle(e.target.value); setError(''); }}
              placeholder="e.g. iPhone 14 Pro Max 256GB" />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="shop-desc-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
              Description <span style={{ color: 'var(--muted)' }}>optional</span>
              <span className="ml-2 text-[10px] normal-case tracking-normal tabular-nums" style={{ color: 'var(--muted)' }}>{description.length}/500</span>
            </label>
            <textarea id="shop-desc-input" className="input-dark w-full px-3 py-2 rounded-lg text-sm resize-none" rows={4}
              value={description} onChange={e => { if (e.target.value.length <= 500) setDescription(e.target.value); }}
              placeholder="Describe your item — condition, features, location, etc." />
          </div>

          {/* Price */}
          <div>
            <label htmlFor="shop-price-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
              <DollarSign size={10} className="inline mr-1" />Price <span style={{ color: 'var(--muted)' }}>optional</span>
            </label>
            <input id="shop-price-input" className="input-dark w-full px-3 py-2 rounded-lg text-sm"
              value={price} onChange={e => setPrice(e.target.value)}
              placeholder="e.g. 150,000 RWF or Negotiable" />
          </div>

          {/* Category */}
          <div>
            <label htmlFor="shop-category-select" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>Category</label>
            <select id="shop-category-select" className="input-dark w-full px-3 py-2 rounded-lg text-sm cursor-pointer"
              value={category} onChange={e => setCategory(e.target.value)}>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Image URL */}
          <div>
            <label htmlFor="shop-image-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
              <ImageIcon size={10} className="inline mr-1" />Image URL <span style={{ color: 'var(--muted)' }}>(optional)</span>
            </label>
            <input id="shop-image-input" className="input-dark w-full px-3 py-2 rounded-lg text-sm"
              value={imageUrl} onChange={e => setImageUrl(e.target.value)}
              placeholder="https://..." />
            <AnimatePresence>
              {imageUrl && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="mt-2">
                  <img src={imageUrl} alt="preview" className="w-full max-h-40 object-cover rounded-lg"
                    style={{ border: '1px solid var(--accent-border)' }}
                    onError={e => { e.target.style.display = 'none'; }} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Seller Name */}
          <div>
            <label htmlFor="shop-seller-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--text2)' }}>
              Your Name <span style={{ color: 'var(--muted)' }}>optional</span>
            </label>
            <input id="shop-seller-input" className="input-dark w-full px-3 py-2 rounded-lg text-sm"
              value={sellerName} onChange={e => setSellerName(e.target.value)}
              placeholder="e.g. Jean Pierre" />
          </div>

          {/* WhatsApp */}
          <div className="p-4 rounded-xl" style={{ background: 'var(--green-bg)', border: '1px solid var(--green-border)' }}>
            <label htmlFor="shop-whatsapp-input" className="block text-[11px] font-medium mb-1.5 tracking-[1.5px] uppercase" style={{ color: 'var(--green)' }}>
              <MessageCircle size={10} className="inline mr-1" />WhatsApp Number <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <input id="shop-whatsapp-input" className="input-dark w-full px-3 py-2 rounded-lg text-sm"
              value={sellerWhatsapp} onChange={e => setSellerWhatsapp(e.target.value)}
              placeholder="e.g. 0788123456 — buyers will contact you here" />
            <p className="text-[11px] mt-1.5" style={{ color: 'var(--muted)' }}>
              Buyers will message you directly on WhatsApp. All deals happen outside the platform.
            </p>
          </div>

          {/* Error */}
          {error && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="flex items-center gap-2 p-3 rounded-lg text-xs"
              style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}>
              <AlertTriangle size={14} /> {error}
            </motion.div>
          )}

          {/* Submit */}
          <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={handleSubmit} disabled={posting || !title.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: !title.trim() ? 'var(--bg-ghost)' : 'var(--gold)',
              border: `1px solid ${!title.trim() ? 'var(--border)' : 'var(--accent-border)'}`,
              color: !title.trim() ? 'var(--muted)' : 'var(--accent-ink)',
            }}>
            {posting ? <Loader2 size={16} className="animate-spin" /> : <ShoppingBag size={16} />}
            {posting ? 'Listing...' : 'List Item for Sale'}
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
}
