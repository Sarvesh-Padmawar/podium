import { motion } from 'motion/react';

export default function SegmentedControl({ items, value, onChange, className = '', layoutId = 'segment-active' }) {
  return (
    <div className={`relative grid grid-cols-2 rounded-lg border-[1.5px] border-ink bg-paper p-1 ${className}`} role="radiogroup">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={item.disabled}
            onClick={() => onChange(item.value)}
            className={`relative z-10 min-h-11 rounded-md px-3 text-sm font-semibold ${
              item.disabled ? 'cursor-not-allowed text-muted opacity-60' : active ? 'text-white' : 'text-ink'
            }`}
            title={item.disabled ? item.disabledReason : undefined}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 -z-10 rounded-md bg-accent"
                transition={{ duration: 0.2, ease: 'easeOut' }}
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
