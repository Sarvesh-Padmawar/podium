import { motion } from 'motion/react';

export default function Tabs({ items, value, onChange, className = '', layoutId = 'tabs-active' }) {
  return (
    <div className={`flex min-h-11 border-b border-rule ${className}`} role="tablist">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={`relative min-h-11 flex-1 px-3 text-sm font-semibold ${active ? 'text-accent' : 'text-muted'}`}
          >
            {item.label}
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-x-2 bottom-0 h-[2px] bg-accent"
                transition={{ duration: 0.2, ease: 'easeOut' }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
