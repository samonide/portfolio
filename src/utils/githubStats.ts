import { useEffect, useState } from 'react';
import { PROFILE } from '../data/samonideData';

export interface LiveGitHubStats {
  publicRepos?: number;
  linesOfCode?: number;
  fetchedAt: number;
}

const CACHE_KEY = 'samonide_github_stats_v1';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const GITHUB_USER_URL = `https://api.github.com/users/${PROFILE.githubHandle}`;
const PROFILE_SVG_URL = `https://raw.githubusercontent.com/${PROFILE.githubHandle}/${PROFILE.githubHandle}/main/dark_mode.svg`;

/**
 * Formats a raw lines-of-code count into a compact label (e.g. 1848931 -> "1.84M+").
 * Floors to 2 decimal places so the trailing "+" is always conservative.
 */
export function formatLinesOfCode(loc: number): string {
  if (!Number.isFinite(loc) || loc <= 0) return '1.84M+';
  if (loc >= 1_000_000) {
    const truncated = Math.floor(loc / 10_000) / 100;
    return `${truncated.toFixed(2)}M+`;
  }
  if (loc >= 1_000) {
    const truncated = Math.floor(loc / 100) / 10;
    return `${truncated.toFixed(1)}K+`;
  }
  return `${Math.floor(loc)}`;
}

/**
 * Parses `repo_data` and `loc_data` from samonide/samonide's auto-generated profile SVG.
 */
export function parseProfileSvgStats(svgText: string): {
  repos?: number;
  linesOfCode?: number;
} {
  const extractInt = (id: string): number | undefined => {
    const match = svgText.match(new RegExp(`id=["']${id}["'][^>]*>\\s*([0-9,]+)\\s*<`));
    if (!match) return undefined;
    const parsed = Number.parseInt(match[1].replace(/,/g, ''), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  };

  return {
    repos: extractInt('repo_data'),
    linesOfCode: extractInt('loc_data'),
  };
}

export function applyGitHubMetrics(
  baseMetrics: typeof PROFILE.metrics,
  stats: LiveGitHubStats | null,
): typeof PROFILE.metrics {
  if (!stats) return baseMetrics;
  return baseMetrics.map((metric) => {
    if (metric.kanji === '書' && typeof stats.publicRepos === 'number' && stats.publicRepos > 0) {
      return { ...metric, value: String(stats.publicRepos) };
    }
    if (metric.kanji === '墨' && typeof stats.linesOfCode === 'number' && stats.linesOfCode > 0) {
      return { ...metric, value: formatLinesOfCode(stats.linesOfCode) };
    }
    return metric;
  });
}

function readCachedStats(): LiveGitHubStats | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveGitHubStats;
    if (typeof parsed.fetchedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedStats(stats: LiveGitHubStats): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

async function fetchLiveGitHubStats(signal: AbortSignal): Promise<LiveGitHubStats | null> {
  const [userResult, svgResult] = await Promise.allSettled([
    fetch(GITHUB_USER_URL, {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    }).then((res) => (res.ok ? (res.json() as Promise<{ public_repos?: number }>) : null)),
    fetch(PROFILE_SVG_URL, { signal }).then((res) => (res.ok ? res.text() : null)),
  ]);

  const userRepos =
    userResult.status === 'fulfilled' &&
    typeof userResult.value?.public_repos === 'number' &&
    userResult.value.public_repos > 0
      ? userResult.value.public_repos
      : undefined;

  const svgParsed =
    svgResult.status === 'fulfilled' && typeof svgResult.value === 'string'
      ? parseProfileSvgStats(svgResult.value)
      : {};

  const publicRepos = userRepos ?? svgParsed.repos;
  const linesOfCode = svgParsed.linesOfCode;

  if (publicRepos === undefined && linesOfCode === undefined) {
    return null;
  }

  return {
    publicRepos,
    linesOfCode,
    fetchedAt: Date.now(),
  };
}

/**
 * Dynamically refreshes GitHub repository count (via GitHub Users API) and
 * lines of code committed (via samonide/samonide's auto-updated profile SVG),
 * falling back cleanly to the baked-in values when offline or rate-limited.
 */
export function useGitHubMetrics(): typeof PROFILE.metrics {
  const [stats, setStats] = useState<LiveGitHubStats | null>(() => {
    if (typeof window === 'undefined') return null;
    return readCachedStats();
  });

  useEffect(() => {
    const cached = readCachedStats();
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      setStats(cached);
      return;
    }

    const controller = new AbortController();
    void fetchLiveGitHubStats(controller.signal).then((fresh) => {
      if (!fresh || controller.signal.aborted) return;
      setStats(fresh);
      writeCachedStats(fresh);
    });

    return () => controller.abort();
  }, []);

  return applyGitHubMetrics(PROFILE.metrics, stats);
}
