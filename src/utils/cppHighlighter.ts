export type CppTokenKind =
  | 'plain'
  | 'keyword'
  | 'type'
  | 'func'
  | 'number'
  | 'string'
  | 'comment';

export interface CppToken {
  text: string;
  kind: CppTokenKind;
}

const CPP_KEYWORDS = new Set([
  'alignas',
  'alignof',
  'auto',
  'bool',
  'break',
  'case',
  'catch',
  'char',
  'class',
  'const',
  'constexpr',
  'continue',
  'default',
  'delete',
  'do',
  'double',
  'else',
  'enum',
  'explicit',
  'extern',
  'false',
  'float',
  'for',
  'if',
  'inline',
  'int',
  'long',
  'namespace',
  'new',
  'nullptr',
  'operator',
  'private',
  'protected',
  'public',
  'return',
  'short',
  'signed',
  'sizeof',
  'static',
  'struct',
  'switch',
  'template',
  'this',
  'throw',
  'true',
  'try',
  'typedef',
  'typename',
  'unsigned',
  'using',
  'virtual',
  'void',
  'while',
]);

const CPP_TYPES = new Set([
  'array',
  'bitset',
  'deque',
  'greater',
  'less',
  'list',
  'map',
  'multimap',
  'multiset',
  'pair',
  'priority_queue',
  'queue',
  'set',
  'size_t',
  'stack',
  'std',
  'string',
  'tuple',
  'uint64_t',
  'int64_t',
  'unordered_map',
  'unordered_set',
  'vector',
]);

/**
 * Character-preserving single-line C++ tokenizer designed for pixel-aligned
 * syntax overlays inside an editable Neovim-style textarea buffer.
 */
export function tokenizeCppLine(line: string): CppToken[] {
  const tokens: CppToken[] = [];
  let i = 0;
  const len = line.length;

  const push = (text: string, kind: CppTokenKind) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind) {
      prev.text += text;
    } else {
      tokens.push({ text, kind });
    }
  };

  while (i < len) {
    const ch = line[i];

    // Single-line comment
    if (ch === '/' && line[i + 1] === '/') {
      push(line.slice(i), 'comment');
      break;
    }

    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (line[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      push(line.slice(i, j), 'string');
      i = j;
      continue;
    }

    // Numeric literal (supports scientific notation like 1e18 and hex 0xff)
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[0-9a-fA-FxXeE._+-]/.test(line[j])) {
        if ((line[j] === '+' || line[j] === '-') && !/[eE]/.test(line[j - 1])) break;
        j += 1;
      }
      push(line.slice(i, j), 'number');
      i = j;
      continue;
    }

    // Identifier / keyword / STL type / function call
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i + 1;
      while (j < len && /[a-zA-Z0-9_]/.test(line[j])) {
        j += 1;
      }
      const word = line.slice(i, j);
      let k = j;
      while (k < len && line[k] === ' ') k += 1;
      const followedByParen = line[k] === '(';

      if (CPP_KEYWORDS.has(word)) {
        push(word, 'keyword');
      } else if (CPP_TYPES.has(word)) {
        push(word, 'type');
      } else if (followedByParen) {
        push(word, 'func');
      } else {
        push(word, 'plain');
      }
      i = j;
      continue;
    }

    push(ch, 'plain');
    i += 1;
  }

  return tokens;
}

export type ComplexityTierId = 'constant' | 'log' | 'linear' | 'nlogn' | 'quadratic' | 'cubic';

export interface ComplexityCurveMeta {
  tier: ComplexityTierId;
  verdict: string;
  safeInputBound: string;
}

export function resolveComplexityCurveMeta(overallTime: string): ComplexityCurveMeta {
  if (overallTime.includes('³')) {
    return { tier: 'cubic', verdict: 'Steep', safeInputBound: 'n ≤ 400' };
  }
  if (overallTime.includes('²')) {
    return { tier: 'quadratic', verdict: 'Heavy', safeInputBound: 'n ≤ 5×10³' };
  }
  if (overallTime.includes('log') && (overallTime.includes('n ') || overallTime.includes('V + E'))) {
    return { tier: 'nlogn', verdict: 'Balanced', safeInputBound: 'n ≤ 2×10⁵' };
  }
  if (overallTime.includes('log') || overallTime.includes('sqrt')) {
    return { tier: 'log', verdict: 'Fast', safeInputBound: 'n ≤ 10¹⁸' };
  }
  if (overallTime === 'O(1)') {
    return { tier: 'constant', verdict: 'Optimal', safeInputBound: 'Any n' };
  }
  return { tier: 'linear', verdict: 'Linear', safeInputBound: 'n ≤ 10⁷' };
}

/**
 * Computes 1-indexed cursor line and column from a textarea selectionStart offset.
 */
export function getCursorLineCol(source: string, offset: number): { line: number; col: number } {
  const clamped = Math.max(0, Math.min(offset, source.length));
  const prefix = source.slice(0, clamped);
  const parts = prefix.split('\n');
  return {
    line: parts.length,
    col: parts[parts.length - 1].length + 1,
  };
}
