import { useRef } from 'react';
import { motion } from 'framer-motion';

const WIDTHS = { '3xl': 'max-w-3xl', '6xl': 'max-w-6xl' };

export default function FilterNav({ items = [], active = '', onSelect = () => {}, accent = '#c9a84c', maxWidth = '6xl', children }) {
  const navRef = useRef(null);
  const scroll = (dir) => {
    if (navRef.current) navRef.current.scrollBy({ left: dir * 220, behavior: 'smooth' });
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.4 }}
      className="sticky top-[110px] md:top-[64px] z-40 rounded-2xl"
      style={{
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(16px)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div className={`relative ${WIDTHS[maxWidth] || 'max-w-6xl'} mx-auto px-3 sm:px-5`}>
        <div className="flex items-center gap-2">
          <div ref={navRef} className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-2.5 flex-1"
            style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}>
            {items.map(item => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <motion.button key={item.id} onClick={() => onSelect(item.id)}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer"
                  style={{
                    background: isActive ? `color-mix(in srgb, ${accent} 16%, transparent)` : 'var(--bg-ghost)',
                    border: `1px solid ${isActive ? `color-mix(in srgb, ${accent} 48%, transparent)` : 'var(--border)'}`,
                    color: isActive ? accent : 'var(--muted)',
                  }}>
                  {Icon && <Icon size={11} />} {item.label}
                </motion.button>
              );
            })}
          </div>
          {children && <div className="flex-shrink-0">{children}</div>}
        </div>
      </div>
    </motion.div>
  );
}
