export type ProjectCategory = 'All' | 'Neovim & CLI' | '3D & Web' | 'Color & UI';

export interface ProjectItem {
  id: string;
  indexKanji: string;
  title: string;
  repoName: string;
  tagline: string;
  description: string;
  category: Exclude<ProjectCategory, 'All'>;
  language: string;
  year: string;
  stars: number;
  featured: boolean;
  bentoSpan: 'hero' | 'wide' | 'standard';
  imagePath?: string;
  imageAlt?: string;
  visualKind: 'photo' | 'zenith' | 'runner';
  githubUrl: string;
  liveUrl?: string;
  architectureSummary: string;
  highlights: string[];
  snippetLabel: string;
  snippetCode: string;
  stack: string[];
}

export interface ZenithVariant {
  id: string;
  name: string;
  mood: string;
  isLight?: boolean;
  bg: string;
  surface: string;
  border: string;
  fg: string;
  muted: string;
  keyword: string;
  func: string;
  string: string;
  number: string;
  accent: string;
}

export interface KanjiLink {
  kanji: string;
  label: string;
  handle: string;
  href: string;
  copyValue?: string;
  external: boolean;
}

export interface CraftPillar {
  kanji: string;
  index: string;
  title: string;
  summary: string;
  details: string[];
  snippetLabel: string;
  snippetCode: string;
}

export interface ArchiveRepo {
  name: string;
  description: string;
  language: string;
  stars: number;
  updated: string;
  url: string;
  homepage?: string;
}

export const PROFILE = {
  brand: 'SAMONIDE',
  fullName: 'Sajid Montachir',
  mottoJp: '闇に沈む',
  mottoCalligraphy: '墨韻 · 闇に沈む',
  mottoEn: 'Sinking into the darkness',
  location: 'Bangladesh',
  domain: 'samonide.com',
  email: 'samonide@fmb.im',
  githubHandle: 'samonide',
  discordHandle: 'samonide',
  metrics: [
    { kanji: '書', value: '31', label: 'Public repositories on GitHub' },
    { kanji: '墨', value: '1.84M+', label: 'Lines of code committed' },
    { kanji: '技', value: '25+', label: 'Languages in runner.nvim' },
    { kanji: '彩', value: '8', label: 'Published Zenith color variants' },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'runner-nvim',
    indexKanji: '一',
    title: 'Runner.nvim',
    repoName: 'runner.nvim',
    tagline: 'Universal intelligent code runner across 25+ languages for Neovim.',
    description:
      'Built for rapid competitive programming and prototyping. Automatically detects file types, manages non-stacking floating or split terminals, handles input.txt/output.txt redirection, and executes multi-case test suites.',
    category: 'Neovim & CLI',
    language: 'Lua',
    year: '2026',
    stars: 3,
    featured: true,
    bentoSpan: 'standard',
    visualKind: 'runner',
    githubUrl: 'https://github.com/samonide/runner.nvim',
    architectureSummary:
      'Separates language execution recipes, compiler optimization profiles, and single-instance terminal lifecycle management so re-running code cleanly closes prior buffers without terminal clutter.',
    highlights: [
      'Supports 25+ languages including C, C++, Rust, Go, Python, TypeScript, Lua, Zig, Haskell, and OCaml.',
      'Prompts to compile missing binaries, captures stdout/stderr diagnostics, and runs tests/ directories automatically.',
      'Supports instant competitive programming I/O redirection with input.txt and output.txt.',
    ],
    snippetLabel: 'Competitive workflow keys',
    snippetCode: `<leader>cr   -- compile with optimization flags & run
<leader>ci   -- execute with input.txt redirection
<leader>ctt  -- run all test cases inside tests/`,
    stack: ['Lua', 'Neovim API', 'GCC / Clang', 'Floating Terminal', 'Test Harness'],
  },
  {
    id: 'timesense',
    indexKanji: '二',
    title: 'Timesense.nvim',
    repoName: 'timesense.nvim',
    tagline: 'Inline Big-O time & space complexity hints inside Neovim for C and C++.',
    description:
      'A zero-dependency Lua plugin for Neovim that statically analyzes loops, nested containers, 50+ C++ STL calls, and classic competitive programming algorithms to display live inline complexity annotations.',
    category: 'Neovim & CLI',
    language: 'Lua',
    year: '2026',
    stars: 1,
    featured: true,
    bentoSpan: 'standard',
    imagePath: '/images/timesense.jpg',
    imageAlt: 'Carved black suzuri inkstone and smoked optical crystal prism refracting a vermilion beam onto handmade washi paper',
    visualKind: 'photo',
    githubUrl: 'https://github.com/samonide/timesense.nvim',
    architectureSummary:
      'Zero external binaries required. Walks source lines natively in Lua to detect nested loop depth, logarithmic/sqrt bounds, STL complexity signatures, DP tables, and graph structures while tracking coding time by language.',
    highlights: [
      'Inline virtual text annotations on loops and function calls plus an overall file complexity header.',
      'Recognizes 50+ STL operations alongside DFS/BFS, Dijkstra, Floyd-Warshall, DSU, Segment Trees, KMP, and Sieve.',
      'Includes built-in per-language coding statistics and instant :Timesense toggle workflows.',
    ],
    snippetLabel: 'lazy.nvim setup',
    snippetCode: `{
  "samonide/timesense.nvim",
  cmd = "Timesense",
  ft = { "cpp", "c" },
  config = function()
    require("timesense").setup()
  end,
}`,
    stack: ['Lua', 'Neovim 0.11+', 'Static Analysis', 'C++ STL', 'Zero Dependencies'],
  },
  {
    id: 'vyn',
    indexKanji: '三',
    title: 'Vyn CLI',
    repoName: 'vyn',
    tagline: 'Video conversion simplified — dual remux/encode engine over FFmpeg.',
    description:
      'A fast, scriptable command-line media pipeline wrapping FFmpeg with Broadcast, Cinema, Web, Mobile, and Archive presets, hardware GPU acceleration, directory batching, audio extraction, and plugins.',
    category: 'Neovim & CLI',
    language: 'Bash / Shell',
    year: '2026',
    stars: 0,
    featured: true,
    bentoSpan: 'standard',
    imagePath: '/images/vyn-cli.jpg',
    imageAlt: 'Matte black cinema anamorphic lens rings and precision optical aperture blades on slate',
    visualKind: 'photo',
    githubUrl: 'https://github.com/samonide/vyn',
    architectureSummary:
      'Modular shell architecture separating lossless container remuxing from quality-tuned transcoding, auto-detecting NVENC, VAAPI, and QuickSync hardware encoders.',
    highlights: [
      'Dual modes: instant lossless Remux container swapping or preset-driven Encode transcoding.',
      'Hardware GPU acceleration via NVENC, VAAPI, and Intel QuickSync with batch directory execution.',
      'Built-in audio extraction (MP3, FLAC, AAC, Opus), filter chains, and extensible plugin hooks.',
    ],
    snippetLabel: 'One-command install',
    snippetCode: `sh -c "$(curl -fsSL https://raw.githubusercontent.com/samonide/vyn/main/install-vyn.sh)"`,
    stack: ['Bash', 'FFmpeg', 'NVENC / VAAPI', 'CLI Tooling', 'Plugin System'],
  },
  {
    id: 'zenith',
    indexKanji: '四',
    title: 'Zenith Colorscheme',
    repoName: 'zenith-vsc',
    tagline: 'Eight calibrated pastel & obsidian themes published for VS Code and editors.',
    description:
      'A multi-variant color system engineered for low eye strain across long coding sessions — spanning Dusk, Dawn, Aurora, Rosé, Ocean, Forest, Midnight, and monochrome Zen — live on the VS Code Marketplace.',
    category: 'Color & UI',
    language: 'JSON / CSS',
    year: '2026',
    stars: 1,
    featured: true,
    bentoSpan: 'standard',
    visualKind: 'zenith',
    githubUrl: 'https://github.com/samonide/zenith-vsc',
    liveUrl: 'https://samonide.github.io/zenith/',
    architectureSummary:
      'Unified semantic token architecture distributed across VS Code Marketplace (TheSamonide.zenith-theme) and an interactive web showcase for inspecting syntax contrast across all 8 palettes.',
    highlights: [
      'Published directly on the Visual Studio Code Marketplace under TheSamonide.zenith-theme.',
      'Eight curated moods covering dark obsidian (Midnight), balanced flagship pastels (Dusk), warm neutral (Rosé), and crisp daylight (Dawn).',
      'Designed around clear syntactic hierarchy without harsh neon saturation.',
    ],
    snippetLabel: 'VS Code Quick Open',
    snippetCode: `ext install TheSamonide.zenith-theme`,
    stack: ['VS Code Theme', 'Color Science', '8 Variants', 'Marketplace'],
  },
  {
    id: 'gitterra',
    indexKanji: '五',
    title: 'GitTerra',
    repoName: 'GitTerra',
    tagline: 'Turn any public GitHub repository into a rotatable 3D isometric brutalist city diorama.',
    description:
      'A 100% client-side architectural code visualizer built with React, TypeScript, and Three.js. Top-level folders become raised city districts separated by avenues, files become procedural language-typed towers, and co-edited modules link via elevated transit arcs.',
    category: '3D & Web',
    language: 'TypeScript',
    year: '2026',
    stars: 0,
    featured: true,
    bentoSpan: 'standard',
    imagePath: '/images/gitterra.jpg',
    imageAlt: 'GitTerra 3D isometric brutalist city diorama in Obsidian mode with glowing co-edit transit arcs',
    visualKind: 'photo',
    githubUrl: 'https://github.com/samonide/GitTerra',
    liveUrl: 'https://samonide.github.io/GitTerra/',
    architectureSummary:
      'Single-call GitHub tree ingestion paired with a deterministic squarified treemap layout, procedural Three.js building typologies per language, commit timeline scrubbing, and 4K Swiss drafting poster export.',
    highlights: [
      'Four instant visual modes — Obsidian, Gallery, Blueprint, and Swiss Risograph — with adaptive frosted-glass HUD.',
      'Maps TypeScript, Rust/C++, CSS, Python/Go, and docs into distinct procedural architectural forms.',
      'Includes co-edit catenary transit arcs, commit history scrubber, and 3840×2160 4K poster export.',
    ],
    snippetLabel: 'Run locally',
    snippetCode: `git clone https://github.com/samonide/GitTerra.git
cd GitTerra && npm install && npm run dev`,
    stack: ['Three.js', 'React 19', 'TypeScript', 'GitHub API', 'Tailwind CSS'],
  },
  {
    id: 'noksha',
    indexKanji: '六',
    title: 'Noksha',
    repoName: 'Noksha',
    tagline: 'Living 3D transport & traffic simulation of Bangladesh with Dhaka MRT, rail, and rivers.',
    description:
      'An interactive 60fps 3D digital twin built with deck.gl and MapLibre GL, simulating Dhaka MRT Line 6, nationwide Bangladesh Railway corridors, inland river launches, 24-hour rush-hour traffic physics, and OSRM trip comparisons.',
    category: '3D & Web',
    language: 'TypeScript',
    year: '2026',
    stars: 0,
    featured: true,
    bentoSpan: 'standard',
    imagePath: '/images/noksha.jpg',
    imageAlt: 'Noksha 3D transport simulation of Dhaka in Obsidian Night showing MRT Line 6 and extruded buildings',
    visualKind: 'photo',
    githubUrl: 'https://github.com/samonide/Noksha',
    liveUrl: 'https://samonide.github.io/Noksha/',
    architectureSummary:
      'Combines real-world OpenFreeMap/OSM geometry with scheduled MRT & intercity railway timetable engines, modeled 24-hour BST congestion curves, chase-cam train telemetry, and 4K framed poster capture.',
    highlights: [
      'Simulates Dhaka MRT Line 6, 2033 full metro master plan, intercity trains, and nationwide highways & river launches.',
      '24-hour BST traffic physics scrubber with rush-hour bottleneck modeling and OSRM road vs. MRT trip simulator.',
      'Obsidian, Daylight, and Tactical Blueprint modes with monsoon rain atmosphere and 4K PNG snapshot export.',
    ],
    snippetLabel: 'Run locally',
    snippetCode: `git clone https://github.com/samonide/Noksha.git
cd Noksha && npm install && npm run dev`,
    stack: ['deck.gl', 'MapLibre GL', 'React 19', 'TypeScript', 'OSRM'],
  },
];

export const ZENITH_VARIANTS: ZenithVariant[] = [
  {
    id: 'dusk',
    name: 'Dusk',
    mood: 'Flagship balanced soft pastels',
    bg: '#16161E',
    surface: '#1E1E2A',
    border: '#2D2D3D',
    fg: '#DCE0F0',
    muted: '#7B809A',
    keyword: '#BBA6F7',
    func: '#89B4FA',
    string: '#A6E3A1',
    number: '#FAB387',
    accent: '#BBA6F7',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    mood: 'Pure deep darkness & crisp contrast',
    bg: '#08080B',
    surface: '#111116',
    border: '#22222C',
    fg: '#ECECF4',
    muted: '#6E7185',
    keyword: '#C4B5FD',
    func: '#7DD3FC',
    string: '#86EFAC',
    number: '#FDBA74',
    accent: '#F472B6',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    mood: 'Ethereal teals, pinks & lavender',
    bg: '#111820',
    surface: '#18222D',
    border: '#263445',
    fg: '#E2EFF7',
    muted: '#748CA3',
    keyword: '#F0A6CA',
    func: '#64DFDF',
    string: '#80ED99',
    number: '#FFD166',
    accent: '#64DFDF',
  },
  {
    id: 'rose',
    name: 'Rosé',
    mood: 'Warm rose-tinted dark slate',
    bg: '#191518',
    surface: '#231D22',
    border: '#352C33',
    fg: '#EFE6EA',
    muted: '#8F7B84',
    keyword: '#E89AB0',
    func: '#C4A7E7',
    string: '#B5D6B2',
    number: '#F6C177',
    accent: '#E89AB0',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    mood: 'Deep serene blues & aqua focus',
    bg: '#0D151E',
    surface: '#13202E',
    border: '#1F3449',
    fg: '#DCECF7',
    muted: '#6D88A1',
    keyword: '#7CC6FE',
    func: '#5CE1E6',
    string: '#9AE6B4',
    number: '#FBD38D',
    accent: '#5CE1E6',
  },
  {
    id: 'forest',
    name: 'Forest',
    mood: 'Natural grounded moss & sage',
    bg: '#121814',
    surface: '#1A221D',
    border: '#2A362E',
    fg: '#E3ECE5',
    muted: '#7C9182',
    keyword: '#A7D49B',
    func: '#88C9A1',
    string: '#D8E2A8',
    number: '#E6B89C',
    accent: '#A7D49B',
  },
  {
    id: 'zen',
    name: 'Zen',
    mood: 'Ultra-minimal ink monochrome',
    bg: '#0E0E0E',
    surface: '#171717',
    border: '#292929',
    fg: '#E8E8E4',
    muted: '#7A7A75',
    keyword: '#FFFFFF',
    func: '#D4D4CE',
    string: '#B5B5AE',
    number: '#E13B2D',
    accent: '#E13B2D',
  },
  {
    id: 'dawn',
    name: 'Dawn',
    mood: 'Daylight paper with crisp indigo',
    isLight: true,
    bg: '#F7F6F2',
    surface: '#ECEAE2',
    border: '#D8D5C9',
    fg: '#1D1E26',
    muted: '#66687A',
    keyword: '#6D4AFF',
    func: '#1D5FD6',
    string: '#1E7E4C',
    number: '#C95A1B',
    accent: '#1D5FD6',
  },
];

export const CRAFT_PILLARS: CraftPillar[] = [
  {
    kanji: '一',
    index: '01',
    title: 'Linux & Tiling Compositors',
    summary:
      'Daily-driving Arch Linux under Niri and Hyprland. Every visual token across shell, terminal, and editor reacts dynamically to Caelestia wallpaper color extraction.',
    details: ['Arch Linux', 'Niri & Hyprland WM', 'Caelestia Dynamic Theming', 'Transparent Terminals'],
    snippetLabel: '~/.config/niri/config.kdl',
    snippetCode: `layout {
  gaps 10
  center-focused-column "never"
  focus-ring { width 1.5; active-color "#2dd4b5"; }
}
binds {
  Mod+Return { spawn "kitty"; }
  Mod+Space  { spawn "caelestia" "launcher"; }
  Mod+H      { focus-column-left; }
  Mod+L      { focus-column-right; }
}`,
  },
  {
    kanji: '二',
    index: '02',
    title: 'Neovim & Editor Ergonomics',
    summary:
      'Hand-built plain lazy.nvim architecture with 51 pinned plugins — zero third-party distros. Engineered for C++ speed with void-register deletes, instant test runners, and inline Big-O telemetry.',
    details: ['Neovim 0.11+ & Lua', 'timesense.nvim & runner.nvim', 'Treesitter & Shared Mason LSP', 'Space Leader & Flash Jump'],
    snippetLabel: '~/.config/nvim/lua/core/keymaps.lua',
    snippetCode: `-- Keep system clipboard pristine on delete/change
vim.keymap.set({ "n", "v" }, "d", '"_d', { desc = "Void delete" })
vim.keymap.set("n", "<leader>cr", "<cmd>RunnerCompileRun<cr>")
vim.keymap.set("n", "<leader>ci", "<cmd>RunnerInputFile<cr>")
vim.keymap.set("n", "<leader>ts", "<cmd>TimesenseToggle<cr>")`,
  },
  {
    kanji: '三',
    index: '03',
    title: 'Systems, C++ & Local-First Tools',
    summary:
      'Preference for software that runs natively on your machine with zero bloat, zero trackers, and sharp latency budgets — from C++ ciphers and FFmpeg pipelines to local Whisper subtitling.',
    details: ['C++ / C / Python / TypeScript', 'Currently exploring Rust & Go', 'FFmpeg & Hardware Encoders', 'Embedded Arduino C++'],
    snippetLabel: 'vyn · GPU transcode recipe',
    snippetCode: `# Zero-reencode container swap vs. hardware VAAPI encode
vyn remux capture.mkv --to mp4
vyn encode raw.mov --preset cinema --hw vaapi --audio opus
g++ -std=c++23 -O2 -Wall -Wextra solution.cpp -o main && ./main < input.txt`,
  },
  {
    kanji: '四',
    index: '04',
    title: 'Mechanical Speed & Problem Solving',
    summary:
      'Touch-typing obsessive on Monkeytype and occasional algorithmic problem solver — turning keyboard muscle memory and low-latency habits into cleaner everyday tools.',
    details: ['Touch Typing & Vim Motions', 'Data Structures & C++', 'Bengali & English (Mandarin next)', 'Monkeytype & Keyboard Champ'],
    snippetLabel: 'cp_template.hpp · fast I/O',
    snippetCode: `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  // Segment tree, Dijkstra, DSU — zero friction under the clock
}`,
  },
];

export const ARCHIVE_REPOS: ArchiveRepo[] = [
  {
    name: 'GitTerra',
    description: 'Turn any public GitHub repository into a rotatable 3D isometric brutalist city diorama',
    language: 'TypeScript',
    stars: 0,
    updated: '2026-12-13',
    url: 'https://github.com/samonide/GitTerra',
    homepage: 'https://samonide.github.io/GitTerra/',
  },
  {
    name: 'Noksha',
    description: 'Living 3D transport & traffic simulation of Bangladesh with Dhaka MRT, rail & river launches',
    language: 'TypeScript',
    stars: 0,
    updated: '2026-12-13',
    url: 'https://github.com/samonide/Noksha',
    homepage: 'https://samonide.github.io/Noksha/',
  },
  {
    name: 'Subs',
    description: 'Offline-first subtitle generation, timing editor & burned-in MP4 exporter',
    language: 'TypeScript',
    stars: 1,
    updated: '2026-10-04',
    url: 'https://github.com/samonide/Subs',
  },
  {
    name: 'runner.nvim',
    description: 'Universal intelligent code runner for Neovim across 25+ languages',
    language: 'Lua',
    stars: 3,
    updated: '2026-01-20',
    url: 'https://github.com/samonide/runner.nvim',
  },
  {
    name: 'timesense.nvim',
    description: 'Inline Big-O time & space complexity insights for Neovim',
    language: 'Lua',
    stars: 1,
    updated: '2026-04-06',
    url: 'https://github.com/samonide/timesense.nvim',
  },
  {
    name: 'zenith-vsc',
    description: 'VS Code Marketplace theme collection for the Zenith colorscheme',
    language: 'JSON',
    stars: 1,
    updated: '2026-02-10',
    url: 'https://github.com/samonide/zenith-vsc',
    homepage: 'https://marketplace.visualstudio.com/items?itemName=TheSamonide.zenith-theme',
  },
  {
    name: 'zenith',
    description: 'Eight soothing pastel & dark variants with live interactive web preview',
    language: 'HTML',
    stars: 0,
    updated: '2026-02-01',
    url: 'https://github.com/samonide/zenith',
    homepage: 'https://samonide.github.io/zenith/',
  },
  {
    name: 'nvim',
    description: 'Plain lazy.nvim config tailored for C++ competitive programming & Caelestia',
    language: 'Lua',
    stars: 0,
    updated: '2026-12-07',
    url: 'https://github.com/samonide/nvim',
  },
  {
    name: 'vyn',
    description: 'Fast FFmpeg CLI video converter with GPU acceleration & plugins',
    language: 'Shell',
    stars: 0,
    updated: '2026-01-10',
    url: 'https://github.com/samonide/vyn',
  },
  {
    name: 'cftrack',
    description: 'Real-time Codeforces Junior Training Sheet progress tracker (657 problems)',
    language: 'JavaScript',
    stars: 0,
    updated: '2026-01-23',
    url: 'https://github.com/samonide/cftrack',
    homepage: 'https://samonide.github.io/cftrack/',
  },
  {
    name: 'CustomEncryptor',
    description: 'Multi-round substitution-permutation text & image encryptor in C++ and Qt',
    language: 'C++',
    stars: 0,
    updated: '2025-11-07',
    url: 'https://github.com/samonide/CustomEncryptor',
  },
  {
    name: 'dotfiles',
    description: 'Arch Linux desktop dotfiles for Niri, Hyprland, and shell tooling',
    language: 'Shell',
    stars: 1,
    updated: '2026-05-23',
    url: 'https://github.com/samonide',
  },
  {
    name: 'epl_prediction',
    description: 'Premier League football analytics & ML prediction engine with xG modeling',
    language: 'Python',
    stars: 0,
    updated: '2025-08-13',
    url: 'https://github.com/samonide/epl_prediction',
  },
  {
    name: 'dry-wet-waste-segregator',
    description: 'Arduino microcontroller firmware for automated dry/wet waste separation',
    language: 'C++',
    stars: 0,
    updated: '2025-12-19',
    url: 'https://github.com/samonide/dry-wet-waste-segregator',
  },
];

export const KANJI_LINKS: KanjiLink[] = [
  {
    kanji: '一',
    label: 'GitHub',
    handle: 'github.com/samonide',
    href: 'https://github.com/samonide',
    external: true,
  },
  {
    kanji: '二',
    label: 'LinkedIn',
    handle: 'in/emamulmontachir',
    href: 'https://linkedin.com/in/emamulmontachir',
    external: true,
  },
  {
    kanji: '三',
    label: 'Discord',
    handle: '@samonide',
    href: 'https://discordapp.com/users/samonide',
    copyValue: 'samonide',
    external: true,
  },
  {
    kanji: '四',
    label: 'Email',
    handle: 'samonide@fmb.im',
    href: 'mailto:samonide@fmb.im',
    copyValue: 'samonide@fmb.im',
    external: false,
  },
  {
    kanji: '五',
    label: 'Monkeytype',
    handle: 'profile/samonide',
    href: 'https://monkeytype.com/profile/samonide',
    external: true,
  },
  {
    kanji: '六',
    label: 'Codeforces',
    handle: 'profile/samonide',
    href: 'https://codeforces.com/profile/samonide',
    external: true,
  },
];

export const TYPING_PASSAGES: { id: string; title: string; text: string }[] = [
  {
    id: 'neovim',
    title: 'Neovim & C++ Workflow',
    text: 'Deletes go straight to the void register while yanks stay cleanly in the system clipboard. One space leader compiles optimized C++ binaries, pipes input files, and verifies every edge case in milliseconds.',
  },
  {
    id: 'systems',
    title: 'Local-First Craft',
    text: 'Software should respect your machine and your focus. Offline speech pipelines, zero-dependency Lua analyzers, and deterministic hardware encoders turn sluggish cloud habits into instant tactile instruments.',
  },
  {
    id: 'algorithms',
    title: 'Competitive Discipline',
    text: 'Priority queues relax weighted edges in logarithmic time while segment trees answer range queries across half a million nodes without dropping a frame. Every invariant matters when the clock counts down.',
  },
];
