import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { TYPING_PASSAGES } from '../../data/samonideData';
import { computeTypingMetrics, isCyberpunkTrigger } from '../../utils/portfolioLogic';
import { useIsMobile } from '../../utils/useIsMobile';

const PERSONAL_BEST_KEY = 'samonide_typing_best_wpm';

interface TypingSpeedSandboxProps {
  onTriggerCyberpunk?: () => void;
}

export function TypingSpeedSandbox({ onTriggerCyberpunk }: TypingSpeedSandboxProps) {
  const isMobile = useIsMobile();
  const [passageIdx, setPassageIdx] = useState(0);
  const [durationSec, setDurationSec] = useState<15 | 30>(30);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bestWpm, setBestWpm] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(PERSONAL_BEST_KEY);
      return saved ? Number.parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const passage = TYPING_PASSAGES[passageIdx];

  useEffect(() => {
    if (!startedAt || finished) return;
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      if (elapsed >= durationSec) {
        setElapsedSec(durationSec);
        setFinished(true);
      } else {
        setElapsedSec(elapsed);
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [startedAt, finished, durationSec]);

  const metrics = useMemo(
    () => computeTypingMetrics(passage.text, typed, Math.max(elapsedSec, 1)),
    [passage.text, typed, elapsedSec],
  );

  useEffect(() => {
    if (!finished) return;
    if (metrics.wpm > bestWpm) {
      setBestWpm(metrics.wpm);
      try {
        window.localStorage.setItem(PERSONAL_BEST_KEY, String(metrics.wpm));
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [finished, metrics.wpm, bestWpm]);

  const resetTest = (nextPassageIdx = passageIdx, nextDuration = durationSec) => {
    setPassageIdx(nextPassageIdx);
    setDurationSec(nextDuration);
    setTyped('');
    setStartedAt(null);
    setElapsedSec(0);
    setFinished(false);
    inputRef.current?.focus();
  };

  const handleChange = (value: string) => {
    if (finished) return;
    if (!startedAt && value.length > 0) {
      setStartedAt(Date.now());
    }
    setTyped(value);
    if (value.length >= passage.text.length) {
      const finalElapsed = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 1;
      setElapsedSec(Math.round(finalElapsed));
      setFinished(true);
    }
  };

  const remainingSec = Math.max(0, durationSec - elapsedSec);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isMobile && isCyberpunkTrigger(typed)) {
      e.preventDefault();
      setTyped('');
      setStartedAt(null);
      setElapsedSec(0);
      setFinished(false);
      onTriggerCyberpunk?.();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Keyboard Champ Typing Speed
          </h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Inspired by Monkeytype & my early typing tool — start typing below to measure live WPM
            and keystroke accuracy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-md border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-0.5">
            {([15, 30] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => resetTest(passageIdx, sec)}
                className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                  durationSec === sec
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => resetTest((passageIdx + 1) % TYPING_PASSAGES.length, durationSec)}
            className="cursor-pointer rounded-md border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--vermilion)]"
          >
            Next passage
          </button>

          <button
            type="button"
            onClick={() => resetTest()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--line-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap transition-colors hover:border-[var(--vermilion)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 border-y border-[var(--line-hairline)] py-4 sm:grid-cols-4">
        <div>
          <span className="text-xs text-[var(--ink-muted)]">Speed</span>
          <p
            data-testid="typing-wpm"
            className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]"
          >
            {metrics.wpm} <span className="text-xs font-normal text-[var(--ink-muted)]">WPM</span>
          </p>
        </div>
        <div>
          <span className="text-xs text-[var(--ink-muted)]">Accuracy</span>
          <p
            data-testid="typing-accuracy"
            className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]"
          >
            {metrics.accuracy}%
          </p>
        </div>
        <div>
          <span className="text-xs text-[var(--ink-muted)]">Time Remaining</span>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--vermilion)]">
            {remainingSec}s
          </p>
        </div>
        <div>
          <span className="text-xs text-[var(--ink-muted)]">Session Personal Best</span>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
            {bestWpm > 0 ? `${bestWpm} WPM` : '—'}
          </p>
        </div>
      </div>

      {/* Target Passage Display */}
      <div className="rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>{passage.title}</span>
          <span className="font-mono tabular-nums">{metrics.progressPercent}% complete</span>
        </div>

        <p
          aria-live="off"
          className="font-mono text-base leading-8 tracking-wide sm:text-lg sm:leading-9"
        >
          {passage.text.split('').map((char, idx) => {
            let cls = 'text-[var(--ink-muted)]/70';
            if (idx < typed.length) {
              cls =
                typed[idx] === char
                  ? 'text-[var(--ink-primary)]'
                  : 'bg-[var(--vermilion)]/20 text-[var(--vermilion)] underline decoration-[var(--vermilion)]';
            } else if (idx === typed.length && !finished) {
              cls = 'border-b-2 border-[var(--vermilion)] text-[var(--ink-secondary)]';
            }
            return (
              <span key={idx} className={cls}>
                {char}
              </span>
            );
          })}
        </p>

        <div className="mt-5">
          <label htmlFor="typing-speed-input" className="sr-only">
            Type the passage above to measure your typing speed
          </label>
          <input
            ref={inputRef}
            id="typing-speed-input"
            type="text"
            value={typed}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={finished}
            placeholder={
              finished
                ? 'Run complete — click Reset to try again'
                : 'Click here and start typing the passage above...'
            }
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:border-[var(--vermilion)] focus:outline-none disabled:opacity-60"
          />
        </div>

        {finished && (
          <p className="mt-3 text-sm text-[var(--ink-secondary)]">
            Run complete:{' '}
            <strong className="font-mono text-[var(--ink-primary)]">{metrics.wpm} WPM</strong> at{' '}
            <strong className="font-mono text-[var(--ink-primary)]">{metrics.accuracy}%</strong>{' '}
            accuracy ({metrics.correctChars} correct, {metrics.errorChars} mistyped).
          </p>
        )}
      </div>
    </div>
  );
}
