import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { ZENITH_VARIANTS, type ZenithVariant } from '../../data/samonideData';
import { analyzeCppComplexity, TIMESENSE_PRESETS } from '../../utils/complexityAnalyzer';
import {
  getCursorLineCol,
  resolveComplexityCurveMeta,
  tokenizeCppLine,
  type ComplexityTierId,
  type CppTokenKind,
} from '../../utils/cppHighlighter';

const SEVERITY_ACCENT: Record<ComplexityTierId, string> = {
  constant: '#9A968E',
  log: '#34D399',
  linear: '#60A5FA',
  nlogn: '#FBBF24',
  quadratic: '#FB923C',
  cubic: '#F87171',
};

// Deeper high-contrast equivalents for badges rendered on warm Washi Day cards
const SEVERITY_CARD_COLOR: Record<ComplexityTierId, string> = {
  constant: '#6F6C66',
  log: '#059669',
  linear: '#2563EB',
  nlogn: '#B45309',
  quadratic: '#C2410C',
  cubic: '#C6281E',
};

const GROWTH_CURVES: { id: ComplexityTierId; label: string; d: string; endY: number }[] = [
  { id: 'cubic', label: 'O(n³)', d: 'M 8 88 C 28 88, 44 74, 58 12', endY: 12 },
  { id: 'quadratic', label: 'O(n²)', d: 'M 8 88 C 44 88, 72 68, 96 16', endY: 16 },
  { id: 'nlogn', label: 'O(n log n)', d: 'M 8 88 C 52 82, 102 62, 152 24', endY: 24 },
  { id: 'linear', label: 'O(n)', d: 'M 8 88 L 176 44', endY: 44 },
  { id: 'log', label: 'O(log n)', d: 'M 8 88 C 34 74, 96 71, 176 68', endY: 68 },
  { id: 'constant', label: 'O(1)', d: 'M 8 84 L 176 84', endY: 84 },
];

const PERSONAL_BEST_KEY = 'samonide_typing_best_wpm';

function tokenColorForVariant(kind: CppTokenKind, variant: ZenithVariant): string {
  switch (kind) {
    case 'keyword':
      return variant.keyword;
    case 'type':
      return variant.accent;
    case 'func':
      return variant.func;
    case 'string':
      return variant.string;
    case 'number':
      return variant.number;
    case 'comment':
      return variant.muted;
    default:
      return variant.fg;
  }
}

interface TimesenseSandboxProps {
  variant: ZenithVariant;
  onSelectVariant: (variant: ZenithVariant) => void;
}

export function TimesenseSandbox({ variant, onSelectVariant }: TimesenseSandboxProps) {
  const [selectedPresetId, setSelectedPresetId] = useState(TIMESENSE_PRESETS[0].id);
  const [code, setCode] = useState(TIMESENSE_PRESETS[0].code);
  const [showVirtualText, setShowVirtualText] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [copiedBuffer, setCopiedBuffer] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const report = useMemo(() => analyzeCppComplexity(code), [code]);
  const lines = useMemo(() => code.split('\n'), [code]);
  const tokenizedLines = useMemo(() => lines.map((line) => tokenizeCppLine(line)), [lines]);
  const curveMeta = useMemo(
    () => resolveComplexityCurveMeta(report.overallTime),
    [report.overallTime],
  );
  const hotspots = useMemo(
    () => report.lineHints.filter((h) => h.timeHint || h.spaceHint),
    [report.lineHints],
  );

  const isLightEditor = variant.id === 'dawn';

  const handleSelectPreset = (presetId: string) => {
    const preset = TIMESENSE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setCode(preset.code);
    setCursorPos({ line: 1, col: 1 });
  };

  const syncCursor = (target: HTMLTextAreaElement) => {
    setCursorPos(getCursorLineCol(target.value, target.selectionStart ?? 0));
  };

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextCode = `${code.slice(0, start)}    ${code.slice(end)}`;
      setSelectedPresetId('custom');
      setCode(nextCode);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + 4, start + 4);
        setCursorPos(getCursorLineCol(nextCode, start + 4));
      });
    }
  };

  const jumpToLine = (lineNumber: number) => {
    const el = textareaRef.current;
    if (!el) return;
    let offset = 0;
    for (let i = 0; i < lineNumber - 1 && i < lines.length; i++) {
      offset += lines[i].length + 1;
    }
    el.focus();
    el.setSelectionRange(offset, offset);
    setCursorPos({ line: lineNumber, col: 1 });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return;
    }
    setCopiedBuffer(true);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedBuffer(false), 1500);
  };

  const activeCardColor = SEVERITY_CARD_COLOR[curveMeta.tier];

  return (
    <div className="space-y-5">
      {/* Header + Algorithm Presets */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Timesense.nvim Live Neovim Buffer
          </h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Edit C++ directly inside a Zenith-themed buffer with live inline Big-O virtual text and
            asymptotic telemetry.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="C++ algorithm presets"
        >
          {TIMESENSE_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border-[var(--line-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--line-strong)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Neovim Buffer (8 cols) + Live Complexity Inspector (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Authentic Zenith-Themed Editable Neovim Buffer */}
        <div
          data-testid="timesense-neovim-buffer"
          data-zenith-theme={variant.id}
          className="flex flex-col overflow-hidden rounded-xl border transition-colors duration-200 lg:col-span-8"
          style={{
            backgroundColor: variant.bg,
            borderColor: variant.border,
            color: variant.fg,
          }}
        >
          {/* Neovim Top Tabline with Zenith Theme Picker & :Timesense Toggle */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 font-mono text-[11px]"
            style={{
              backgroundColor: variant.surface,
              borderColor: variant.border,
              color: variant.muted,
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-medium"
                style={{
                  backgroundColor: variant.bg,
                  color: variant.fg,
                  border: `1px solid ${variant.border}`,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: variant.accent }}
                />
                <span>solution.cpp</span>
                {selectedPresetId === 'custom' && (
                  <span style={{ color: variant.number }} title="Modified buffer">
                    [+]
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={() => setShowVirtualText((v) => !v)}
                aria-pressed={showVirtualText}
                className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 transition-opacity hover:opacity-100"
                style={{
                  color: showVirtualText ? variant.string : variant.muted,
                  backgroundColor: showVirtualText ? `${variant.string}18` : 'transparent',
                }}
                title="Toggle inline :Timesense virtual text hints"
              >
                {showVirtualText ? (
                  <Eye className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                )}
                <span>:Timesense</span>
              </button>
            </div>

            {/* Compact Live Zenith Theme Swatches inside Buffer Header */}
            <div className="flex items-center gap-2">
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Buffer Zenith colorscheme"
              >
                {ZENITH_VARIANTS.map((v) => {
                  const isSelected = v.id === variant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVariant(v)}
                      aria-label={`Apply Zenith ${v.name} theme to buffer`}
                      aria-pressed={isSelected}
                      title={`Zenith ${v.name}`}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110"
                      style={{
                        border: isSelected
                          ? `1.5px solid ${variant.accent}`
                          : `1px solid ${variant.border}`,
                        backgroundColor: v.bg,
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: v.keyword }}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy C++ buffer"
                className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 transition-opacity hover:opacity-100"
                style={{ color: copiedBuffer ? variant.string : variant.muted }}
              >
                {copiedBuffer ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Unified Gutter + Syntax-Highlighted Editable Buffer + Inline Virtual Text */}
          <div className="relative flex flex-1 overflow-x-auto font-mono text-[12.5px] leading-[24px]">
            {/* Line Number & Severity Sign Gutter */}
            <div
              aria-hidden="true"
              className="sticky left-0 z-10 flex shrink-0 select-none flex-col border-r py-3.5 pr-2.5 pl-3 text-right"
              style={{
                backgroundColor: variant.bg,
                borderColor: `${variant.border}99`,
              }}
            >
              {lines.map((_, i) => {
                const hint = report.lineHints[i];
                const isCursorLine = cursorPos.line === i + 1;
                const hasHint = Boolean(hint?.timeHint || hint?.spaceHint);
                return (
                  <div
                    key={i}
                    className="flex h-[24px] items-center justify-end gap-1.5 tabular-nums"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: hasHint
                          ? SEVERITY_ACCENT[hint?.severity ?? 'constant']
                          : 'transparent',
                      }}
                    />
                    <span
                      className="w-5 text-[11px]"
                      style={{
                        color: isCursorLine ? variant.accent : variant.muted,
                        fontWeight: isCursorLine ? 600 : 400,
                      }}
                    >
                      {i + 1}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Synced Syntax Layer + Transparent Editable Textarea */}
            <div className="relative min-w-max flex-1">
              {/* Highlighted Code + Live Neovim Virtual Text Layer */}
              <div
                aria-hidden="true"
                data-testid="timesense-annotated-output"
                className="pointer-events-none py-3.5 pr-8 pl-3.5 whitespace-pre"
              >
                {tokenizedLines.map((tokens, i) => {
                  const hint = report.lineHints[i];
                  const badgeText = [hint?.timeHint, hint?.spaceHint].filter(Boolean).join(' · ');
                  const isCursorLine = cursorPos.line === i + 1;

                  return (
                    <div
                      key={i}
                      className="-mx-3.5 flex h-[24px] items-center px-3.5"
                      style={{
                        backgroundColor: isCursorLine
                          ? isLightEditor
                            ? 'rgba(0,0,0,0.045)'
                            : 'rgba(255,255,255,0.04)'
                          : 'transparent',
                      }}
                    >
                      <span>
                        {tokens.length === 0 ? (
                          ' '
                        ) : (
                          tokens.map((tok, tIdx) => (
                            <span
                              key={tIdx}
                              style={{
                                color: tokenColorForVariant(tok.kind, variant),
                                fontStyle: tok.kind === 'comment' ? 'italic' : 'normal',
                              }}
                            >
                              {tok.text}
                            </span>
                          ))
                        )}
                      </span>

                      {showVirtualText && badgeText && (
                        <span
                          className="ml-4 inline-flex items-center gap-1 rounded px-1.5 py-0 text-[11px] leading-[18px] italic"
                          style={{
                            color: SEVERITY_ACCENT[hint?.severity ?? 'constant'],
                            backgroundColor: isLightEditor
                              ? 'rgba(0,0,0,0.05)'
                              : 'rgba(255,255,255,0.05)',
                          }}
                        >
                          ↳ {badgeText}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Transparent Editable Textarea aligned pixel-for-pixel over code */}
              <label htmlFor="timesense-code-input" className="sr-only">
                Editable C++ source code for Timesense.nvim complexity analysis
              </label>
              <textarea
                ref={textareaRef}
                id="timesense-code-input"
                value={code}
                onChange={(e) => {
                  setSelectedPresetId('custom');
                  setCode(e.target.value);
                  syncCursor(e.target);
                }}
                onKeyDown={handleEditorKeyDown}
                onKeyUp={(e) => syncCursor(e.currentTarget)}
                onClick={(e) => syncCursor(e.currentTarget)}
                onFocus={(e) => {
                  setIsFocused(true);
                  syncCursor(e.currentTarget);
                }}
                onBlur={() => setIsFocused(false)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                wrap="off"
                className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent py-3.5 pr-8 pl-3.5 font-mono text-[12.5px] leading-[24px] whitespace-pre text-transparent focus:outline-none"
                style={{
                  caretColor: variant.accent,
                  tabSize: 4,
                }}
              />
            </div>
          </div>

          {/* Authentic Neovim Lualine Statusbar */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-1.5 font-mono text-[11px]"
            style={{
              backgroundColor: variant.surface,
              borderColor: variant.border,
              color: variant.muted,
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase"
                style={{
                  backgroundColor: isFocused ? variant.string : variant.accent,
                  color: variant.bg,
                }}
              >
                {isFocused ? 'INSERT' : 'NORMAL'}
              </span>
              <span style={{ color: variant.fg }}>solution.cpp</span>
              <span className="hidden sm:inline">cpp</span>
            </div>

            <div className="flex items-center gap-3 tabular-nums">
              <span className="hidden sm:inline" style={{ color: variant.keyword }}>
                zenith-{variant.id}
              </span>
              <span>
                Ln {cursorPos.line}, Col {cursorPos.col}
              </span>
              <span>{lines.length}L</span>
            </div>
          </div>
        </div>

        {/* Right-Hand Complexity Telemetry, Big-O Growth Curve & Clickable Hotspots */}
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          {/* Time & Space Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-3.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">Time Big-O</span>
              <p
                data-testid="timesense-overall-time"
                className="mt-1 font-mono text-sm font-bold tracking-tight whitespace-nowrap text-[var(--ink-primary)] sm:text-[15px]"
              >
                {report.overallTime}
              </p>
              <span
                className="mt-1 inline-block font-mono text-[10.5px] font-semibold"
                style={{ color: activeCardColor }}
              >
                {curveMeta.verdict} · {curveMeta.safeInputBound}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-3.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">Space Big-O</span>
              <p
                data-testid="timesense-overall-space"
                className="mt-1 font-mono text-sm font-bold tracking-tight whitespace-nowrap text-[var(--ink-primary)] sm:text-[15px]"
              >
                {report.overallSpace}
              </p>
              <span className="mt-1 block truncate font-mono text-[10.5px] text-[var(--ink-muted)]">
                {report.detectedPatterns[0] ?? 'Constant memory'}
              </span>
            </div>
          </div>

          {/* Live Asymptotic Growth Curve Chart */}
          <div className="rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--ink-secondary)]">Asymptotic Growth</span>
              <span className="font-mono font-semibold" style={{ color: activeCardColor }}>
                {report.overallTime}
              </span>
            </div>

            <svg
              viewBox="0 0 216 98"
              role="img"
              aria-label={`Big-O growth curve highlighting ${report.overallTime}`}
              className="mt-2 h-24 w-full overflow-visible"
            >
              {/* Subtle axes */}
              <line
                x1="8"
                y1="88"
                x2="180"
                y2="88"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
              <line
                x1="8"
                y1="10"
                x2="8"
                y2="88"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="1"
              />

              {GROWTH_CURVES.map((curve) => {
                const isActive = curve.id === curveMeta.tier;
                return (
                  <path
                    key={curve.id}
                    d={curve.d}
                    fill="none"
                    stroke={isActive ? activeCardColor : 'currentColor'}
                    strokeOpacity={isActive ? 1 : 0.16}
                    strokeWidth={isActive ? 2.4 : 1.1}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Active curve label */}
              <text
                x="184"
                y={
                  (GROWTH_CURVES.find((c) => c.id === curveMeta.tier)?.endY ?? 44) + 3
                }
                fill={activeCardColor}
                fontSize="9"
                fontFamily="monospace"
                fontWeight="700"
              >
                {GROWTH_CURVES.find((c) => c.id === curveMeta.tier)?.label}
              </text>
            </svg>
          </div>

          {/* Clickable Line Hotspots (Zero Truncation) */}
          <div className="flex flex-1 flex-col rounded-xl border border-[var(--line-hairline)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--ink-secondary)]">
                Annotated Hotspots
              </span>
              <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                {hotspots.length} {hotspots.length === 1 ? 'line' : 'lines'}
              </span>
            </div>

            <div className="mt-2.5 flex max-h-[190px] flex-col gap-1.5 overflow-y-auto pr-0.5">
              {hotspots.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  All lines execute in constant O(1) time and space.
                </p>
              ) : (
                hotspots.map((h) => {
                  const badge = [h.timeHint, h.spaceHint].filter(Boolean).join(' · ');
                  const isSelected = cursorPos.line === h.lineNumber;
                  return (
                    <button
                      key={h.lineNumber}
                      type="button"
                      onClick={() => jumpToLine(h.lineNumber)}
                      className={`flex cursor-pointer items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? 'border-[var(--vermilion)] bg-[var(--vermilion-soft)]'
                          : 'border-[var(--line-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-mono text-[11px]">
                          <span className="text-[var(--ink-muted)] tabular-nums">
                            L{h.lineNumber}
                          </span>
                          <span
                            className="font-semibold"
                            style={{ color: SEVERITY_CARD_COLOR[h.severity] }}
                          >
                            {badge}
                          </span>
                        </div>
                        {h.reason && (
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                            {h.reason}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
