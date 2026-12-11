import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { playHankoStamp } from '../utils/zenAudio';

const SEAL_CYCLE: { chars: [string, string]; title: string }[] = [
  { chars: ['墨', '印'], title: 'Sumi Ink Seal' },
  { chars: ['速', '道'], title: 'Way of Speed' },
  { chars: ['無', '心'], title: 'Still Mind (Mushin)' },
  { chars: ['緑', '青'], title: 'Rokushō Verdigris' },
];

interface HankoSealProps {
  characters?: [string, string];
  size?: 'sm' | 'md';
  label?: string;
  cycleable?: boolean;
  soundEnabled?: boolean;
}

export function HankoSeal({
  characters = ['墨', '印'],
  size = 'md',
  label = 'Interactive Rokusho mineral seal stamp',
  cycleable = false,
  soundEnabled = false,
}: HankoSealProps) {
  const [stampCount, setStampCount] = useState(0);

  const dims = size === 'sm' ? 'h-10 w-10 text-xs' : 'h-14 w-14 text-base';
  const activeSeal = cycleable
    ? SEAL_CYCLE[stampCount % SEAL_CYCLE.length]
    : { chars: characters, title: 'Restamp seal' };

  const handleStamp = () => {
    setStampCount((c) => c + 1);
    playHankoStamp(soundEnabled);
  };

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      {/* Pressurized ink-ring shockwave on every stamp */}
      <AnimatePresence>
        {stampCount > 0 && (
          <motion.span
            key={`wave-${stampCount}`}
            aria-hidden="true"
            initial={{ scale: 0.85, opacity: 0.65 }}
            animate={{ scale: 1.75, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 rounded-[7px] border-2 border-[var(--accent)]"
          />
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={handleStamp}
        aria-label={label}
        data-stamp-count={stampCount}
        data-seal={activeSeal.chars.join('')}
        key={stampCount}
        initial={{ scale: stampCount === 0 ? 1.32 : 1.24, rotate: -10, opacity: 0.4 }}
        animate={{ scale: 1, rotate: -3, opacity: 1 }}
        whileHover={{ scale: 1.07, rotate: 0 }}
        whileTap={{ scale: 0.9, rotate: -6 }}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        className={`group relative inline-flex cursor-pointer flex-col items-center justify-center rounded-[5px] border-2 border-[var(--accent)] bg-[var(--accent-soft)] font-jp font-bold leading-none text-[var(--accent)] select-none shrink-0 ${dims}`}
        title={cycleable ? `${activeSeal.title} — click to cycle seal` : 'Click to restamp seal'}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[var(--accent)]/45"
        />
        <span className="relative z-10 tracking-tighter">{activeSeal.chars[0]}</span>
        <span className="relative z-10 mt-0.5 tracking-tighter">{activeSeal.chars[1]}</span>
      </motion.button>
    </div>
  );
}
