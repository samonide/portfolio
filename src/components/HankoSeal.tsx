import { useState } from 'react';
import { motion } from 'motion/react';

interface HankoSealProps {
  characters?: [string, string];
  size?: 'sm' | 'md';
  label?: string;
}

export function HankoSeal({
  characters = ['墨', '印'],
  size = 'md',
  label = 'Interactive cinnabar seal stamp',
}: HankoSealProps) {
  const [stampCount, setStampCount] = useState(0);

  const dims = size === 'sm' ? 'h-10 w-10 text-xs' : 'h-14 w-14 text-base';

  return (
    <motion.button
      type="button"
      onClick={() => setStampCount((c) => c + 1)}
      aria-label={label}
      key={stampCount}
      initial={{ scale: stampCount === 0 ? 1.35 : 1.28, rotate: -10, opacity: 0.35 }}
      animate={{ scale: 1, rotate: -3, opacity: 1 }}
      whileHover={{ scale: 1.07, rotate: 0 }}
      whileTap={{ scale: 0.92, rotate: -6 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      className={`group relative inline-flex cursor-pointer flex-col items-center justify-center rounded-[5px] border-2 border-[var(--vermilion)] bg-[var(--vermilion-soft)] font-jp font-bold leading-none text-[var(--vermilion)] select-none shrink-0 ${dims}`}
      title="Click to restamp seal"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[var(--vermilion)]/45"
      />
      <span className="relative z-10 tracking-tighter">{characters[0]}</span>
      <span className="relative z-10 mt-0.5 tracking-tighter">{characters[1]}</span>
    </motion.button>
  );
}
