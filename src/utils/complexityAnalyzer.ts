export interface LineComplexityHint {
  lineNumber: number;
  timeHint: string | null;
  spaceHint: string | null;
  reason: string | null;
  severity: 'constant' | 'log' | 'linear' | 'nlogn' | 'quadratic' | 'cubic';
}

export interface ComplexityReport {
  overallTime: string;
  overallSpace: string;
  detectedPatterns: string[];
  lineHints: LineComplexityHint[];
}

export interface CodePreset {
  id: string;
  name: string;
  subtitle: string;
  code: string;
}

const TIME_RANK: Record<string, number> = {
  'O(1)': 0,
  'O(log n)': 1,
  'O(sqrt(n))': 2,
  'O(n)': 3,
  'O(V + E)': 3.5,
  'O(n log n)': 4,
  'O((V + E) log V)': 4.5,
  'O(n²)': 5,
  'O(n² log n)': 6,
  'O(n³)': 7,
  'O(V³)': 7,
};

const SPACE_RANK: Record<string, number> = {
  'O(1)': 0,
  'O(log n)': 1,
  'O(n)': 2,
  'O(V + E)': 2.5,
  'O(n²)': 3,
};

function severityForTime(label: string): LineComplexityHint['severity'] {
  if (label.includes('³')) return 'cubic';
  if (label.includes('²')) return 'quadratic';
  if (label.includes('log') && (label.includes('n ') || label.includes('V + E'))) return 'nlogn';
  if (label.includes('log') || label.includes('sqrt')) return 'log';
  if (label === 'O(1)') return 'constant';
  return 'linear';
}

function combineLoopStack(loopTypes: ('linear' | 'log' | 'sqrt')[]): string {
  if (loopTypes.length === 0) return 'O(1)';
  const linearCount = loopTypes.filter((t) => t === 'linear').length;
  const logCount = loopTypes.filter((t) => t === 'log').length;
  const sqrtCount = loopTypes.filter((t) => t === 'sqrt').length;

  if (linearCount >= 3) return 'O(n³)';
  if (linearCount === 2 && logCount >= 1) return 'O(n² log n)';
  if (linearCount === 2) return 'O(n²)';
  if (linearCount === 1 && logCount >= 1) return 'O(n log n)';
  if (linearCount === 1 && sqrtCount >= 1) return 'O(n sqrt(n))';
  if (linearCount === 1) return 'O(n)';
  if (sqrtCount >= 1) return 'O(sqrt(n))';
  return 'O(log n)';
}

function multiplyLoopWithOp(loopTypes: ('linear' | 'log' | 'sqrt')[], op: 'nlogn' | 'log'): string {
  const linearCount = loopTypes.filter((t) => t === 'linear').length;
  if (op === 'nlogn') {
    if (linearCount >= 1) return 'O(n² log n)';
    return 'O(n log n)';
  }
  if (linearCount >= 2) return 'O(n² log n)';
  if (linearCount === 1) return 'O(n log n)';
  return 'O(log n)';
}

export function analyzeCppComplexity(source: string): ComplexityReport {
  const lines = source.split('\n');
  const detectedPatterns = new Set<string>();
  const lineHints: LineComplexityHint[] = [];

  let overallTime = 'O(1)';
  let overallSpace = 'O(1)';

  const bumpTime = (candidate: string) => {
    const cur = TIME_RANK[overallTime] ?? 3;
    const next = TIME_RANK[candidate] ?? 3;
    if (next > cur) overallTime = candidate;
  };

  const bumpSpace = (candidate: string) => {
    const cur = SPACE_RANK[overallSpace] ?? 0;
    const next = SPACE_RANK[candidate] ?? 0;
    if (next > cur) overallSpace = candidate;
  };

  // Track active loop stack keyed by brace depth
  const activeLoops: { depth: number; kind: 'linear' | 'log' | 'sqrt' }[] = [];
  let braceDepth = 0;

  const isGraphContext = /\badj\b|\bdist\b|\bpriority_queue\b/.test(source);
  const isFloydContext =
    /for\s*\([^)]*\bk\b/.test(source) &&
    /for\s*\([^)]*\bi\b/.test(source) &&
    /for\s*\([^)]*\bj\b/.test(source) &&
    /dist\s*\[/.test(source);

  if (isFloydContext) {
    detectedPatterns.add('Floyd-Warshall APSP');
  }

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    const code = raw.replace(/\/\/.*$/, '').trim();
    let timeHint: string | null = null;
    let spaceHint: string | null = null;
    let reason: string | null = null;

    // Pop loops whose scope ended before this line
    const leadingCloses = (code.match(/^\}+/)?.[0].length ?? 0);
    if (leadingCloses > 0) {
      braceDepth = Math.max(0, braceDepth - leadingCloses);
      while (activeLoops.length > 0 && activeLoops[activeLoops.length - 1].depth >= braceDepth) {
        activeLoops.pop();
      }
    }

    // Space detection
    if (/vector\s*<\s*vector\s*</.test(code) || /\b(dp|dist|grid)\s*\[[^\]]+\]\s*\[[^\]]+\]/.test(code)) {
      if (/\badj\b/.test(code)) {
        spaceHint = 'O(V + E)';
        reason = 'Adjacency list allocation';
        detectedPatterns.add('Graph Adjacency List');
        bumpSpace('O(V + E)');
      } else {
        spaceHint = 'O(n²)';
        reason = '2D matrix / DP table';
        detectedPatterns.add('2D DP / Matrix');
        bumpSpace('O(n²)');
      }
    } else if (
      /\b(vector|unordered_map|unordered_set|map|set|priority_queue|deque|queue|stack)\s*</.test(code)
    ) {
      spaceHint = 'O(n)';
      reason = 'STL dynamic container';
      if (code.includes('priority_queue')) {
        detectedPatterns.add('Binary Heap / Priority Queue');
      } else if (code.includes('unordered_map') || code.includes('unordered_set')) {
        detectedPatterns.add('Hash Table');
      } else if (/\b(map|set)\s*</.test(code)) {
        detectedPatterns.add('Balanced BST (Red-Black Tree)');
      }
      bumpSpace('O(n)');
    }

    // Loop detection
    const isFor = /^\s*for\s*\(/.test(code);
    const isWhile = /^\s*while\s*\(/.test(code);
    let pushedLoop = false;

    if (isFor || isWhile) {
      let kind: 'linear' | 'log' | 'sqrt' = 'linear';
      if (
        /\*\=\s*2|\/\=\s*2|>>=\s*1|<<=\s*1|\(l\s*\+\s*r\)\s*\/\s*2|low\s*<=\s*high|l\s*<=\s*r/.test(
          code,
        )
      ) {
        kind = 'log';
        detectedPatterns.add('Logarithmic Loop / Binary Search');
      } else if (/i\s*&\s*\(\s*i\s*-\s*1\s*\)|i\s*\+=\s*i\s*&\s*-i|i\s*-=\s*i\s*&\s*-i/.test(code)) {
        kind = 'log';
        detectedPatterns.add('Fenwick Tree / Bitwise');
      } else if (/i\s*\*\s*i\s*<=/.test(code)) {
        kind = 'sqrt';
        detectedPatterns.add('Square-Root Bound');
      }

      // Check for Dijkstra while(!pq.empty())
      if (isWhile && /pq\.empty\(\)/.test(code) && isGraphContext) {
        timeHint = 'O((V + E) log V)';
        reason = 'Dijkstra priority queue traversal';
        detectedPatterns.add('Dijkstra Shortest Path');
        bumpTime('O((V + E) log V)');
      } else {
        activeLoops.push({ depth: braceDepth, kind });
        pushedLoop = true;
        const loopResult = combineLoopStack(activeLoops.map((l) => l.kind));
        timeHint = isFloydContext && activeLoops.length >= 3 ? 'O(V³)' : loopResult;
        reason =
          kind === 'log'
            ? 'Halving / doubling iteration'
            : kind === 'sqrt'
              ? 'Divisor / sqrt bound'
              : activeLoops.length > 1
                ? `Nested loop depth ${activeLoops.length}`
                : 'Linear traversal';
        bumpTime(timeHint);
      }
    }

    // STL & algorithmic operations inside or outside loops
    if (/\b(std::)?sort\s*\(/.test(code) || /\bstable_sort\s*\(/.test(code)) {
      const combined = multiplyLoopWithOp(activeLoops.map((l) => l.kind), 'nlogn');
      timeHint = combined;
      reason = 'std::sort (Introsort)';
      detectedPatterns.add('std::sort');
      bumpTime(combined);
    } else if (/\b(lower_bound|upper_bound|binary_search)\s*\(/.test(code)) {
      const combined = multiplyLoopWithOp(activeLoops.map((l) => l.kind), 'log');
      timeHint = combined;
      reason = 'STL binary search';
      detectedPatterns.add('STL Binary Search');
      bumpTime(combined);
    } else if (/\b(pq\.push|pq\.pop|pq\.emplace)\s*\(/.test(code)) {
      if (!timeHint) {
        timeHint = 'O(log V)';
        reason = 'Heap sift operation';
      }
    } else if (/i\s*&\s*\(\s*i\s*-\s*1\s*\)|i\s*\+=\s*i\s*&\s*-i|i\s*-=\s*i\s*&\s*-i/.test(code)) {
      timeHint = 'O(log n)';
      reason = 'Fenwick / bitwise trick';
      detectedPatterns.add('Fenwick Tree / Bitwise');
      bumpTime('O(log n)');
    }

    // Update brace depth for rest of line
    const remainingCode = code.slice(leadingCloses);
    const opens = (remainingCode.match(/\{/g) ?? []).length;
    const closes = (remainingCode.match(/\}/g) ?? []).length;
    braceDepth = Math.max(0, braceDepth + opens - closes);

    // If a single-line loop had no braces, pop immediately after this line
    if (pushedLoop && opens === 0 && !raw.trimEnd().endsWith(')')) {
      activeLoops.pop();
    } else if (closes > 0) {
      while (activeLoops.length > 0 && activeLoops[activeLoops.length - 1].depth >= braceDepth) {
        activeLoops.pop();
      }
    }

    lineHints.push({
      lineNumber: idx + 1,
      timeHint,
      spaceHint,
      reason,
      severity: timeHint ? severityForTime(timeHint) : 'constant',
    });
  }

  return {
    overallTime,
    overallSpace,
    detectedPatterns: Array.from(detectedPatterns),
    lineHints,
  };
}

export const TIMESENSE_PRESETS: CodePreset[] = [
  {
    id: 'dijkstra',
    name: 'Dijkstra Shortest Path',
    subtitle: 'O((V + E) log V) · Priority Queue',
    code: `void dijkstra(int src, int n, vector<vector<pair<int,int>>>& adj) {
    vector<long long> dist(n, 1e18);
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});

    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
}`,
  },
  {
    id: 'nested-sort',
    name: 'Nested Sort + Search',
    subtitle: 'O(n² log n) · Loop + STL Sort',
    code: `int countMatchingRows(vector<vector<int>>& grid, int target) {
    int matches = 0;
    for (int i = 0; i < (int)grid.size(); i++) {
        std::sort(grid[i].begin(), grid[i].end());
        if (binary_search(grid[i].begin(), grid[i].end(), target)) {
            matches++;
        }
    }
    return matches;
}`,
  },
  {
    id: 'floyd',
    name: 'Floyd-Warshall APSP',
    subtitle: 'O(V³) · Triple Loop + 2D Matrix',
    code: `void floydWarshall(int n, vector<vector<int>>& dist) {
    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (dist[i][k] + dist[k][j] < dist[i][j]) {
                    dist[i][j] = dist[i][k] + dist[k][j];
                }
            }
        }
    }
}`,
  },
  {
    id: 'fenwick',
    name: 'Fenwick Binary Index',
    subtitle: 'O(log n) · Bitwise Tree Update',
    code: `struct Fenwick {
    vector<long long> bit;
    void add(int i, long long delta) {
        for (; i < (int)bit.size(); i += i & -i) {
            bit[i] += delta;
        }
    }
};`,
  },
];
