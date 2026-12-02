import { SERIES_DEFINITIONS, seriesHref } from "@/lib/series";
import { siteConfig } from "@/lib/site";
import { TOPIC_HUBS, tagHref } from "@/lib/topics";

export type CommandGroup = "Navigation" | "Articles" | "Actions";

export type Command = {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle?: string;
  keywords?: string[];
  href?: string;
  external?: boolean;
  action?: "toggle-theme" | "copy-link";
  date?: string;
};

/** One entry of the static `/api/search-index` payload. */
export type SearchIndexEntry = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  date?: string;
};

/** Result order for ties, and for the empty-query view. */
const GROUP_ORDER: Record<CommandGroup, number> = {
  Navigation: 0,
  Articles: 1,
  Actions: 2,
};

const EMPTY_QUERY_ARTICLE_LIMIT = 5;

/** Lowercases and strips diacritics so "Résumé" matches "resume". */
function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Assembles the full command list: navigation, articles, then actions. */
export function buildCommands({
  posts,
}: {
  posts: SearchIndexEntry[];
}): Command[] {
  const pages: Command[] = [
    { href: "/", label: "Home" },
    ...siteConfig.nav,
    ...siteConfig.secondaryNav,
  ].map(({ href, label }) => ({
    id: `nav:${href}`,
    group: "Navigation",
    title: label,
    href,
  }));

  const series: Command[] = SERIES_DEFINITIONS.map((s) => ({
    id: `series:${s.slug}`,
    group: "Navigation",
    title: s.name,
    subtitle: "Series",
    keywords: ["series", "guide", s.topicTag],
    href: seriesHref(s.slug),
  }));

  const topics: Command[] = TOPIC_HUBS.map((hub) => ({
    id: `topic:${hub.tag}`,
    group: "Navigation",
    title: hub.title,
    subtitle: "Topic hub",
    keywords: ["topic", hub.tag],
    href: tagHref(hub.tag),
  }));

  const navigation = [...pages, ...series, ...topics];

  const articles: Command[] = posts.map((post) => ({
    id: `post:${post.slug}`,
    group: "Articles",
    title: post.title,
    subtitle: post.description,
    keywords: post.tags,
    href: `/blog/${post.slug}`,
    ...(post.date ? { date: post.date } : {}),
  }));

  const actions: Command[] = [
    {
      id: "action:toggle-theme",
      group: "Actions",
      title: "Toggle theme",
      subtitle: "Switch between light and dark",
      keywords: ["dark", "light", "appearance"],
      action: "toggle-theme",
    },
    {
      id: "action:copy-link",
      group: "Actions",
      title: "Copy link to this page",
      keywords: ["url", "share"],
      action: "copy-link",
    },
    {
      id: "action:rss",
      group: "Actions",
      title: "RSS feed",
      keywords: ["subscribe", "follow", "atom"],
      href: siteConfig.rss,
      external: true,
    },
    {
      id: "action:github",
      group: "Actions",
      title: "GitHub",
      keywords: ["code", "profile", "source"],
      href: siteConfig.socials.github,
      external: true,
    },
    {
      id: "action:linkedin",
      group: "Actions",
      title: "LinkedIn",
      keywords: ["profile", "connect"],
      href: siteConfig.socials.linkedin,
      external: true,
    },
    {
      id: "action:email",
      group: "Actions",
      title: "Email",
      subtitle: siteConfig.email,
      keywords: ["contact", "write"],
      href: `mailto:${siteConfig.email}`,
      external: true,
    },
  ];

  return [...navigation, ...articles, ...actions];
}

type Indexed = {
  command: Command;
  title: string;
  words: string[];
  keywords: string;
  subtitle: string;
};

function index(command: Command): Indexed {
  const title = normalize(command.title);
  return {
    command,
    title,
    words: title.split(/[^a-z0-9]+/).filter(Boolean),
    keywords: normalize((command.keywords ?? []).join(" ")),
    subtitle: normalize(command.subtitle ?? ""),
  };
}

/** Score of one term against one command; 0 means no match. */
function scoreTerm(entry: Indexed, term: string): number {
  if (entry.title.startsWith(term)) return 100;
  if (entry.words.some((word) => word.startsWith(term))) return 80;
  if (entry.title.includes(term)) return 60;
  if (entry.keywords.includes(term)) return 40;
  if (entry.subtitle.includes(term)) return 20;
  return 0;
}

function compareTies(a: Command, b: Command): number {
  return (
    GROUP_ORDER[a.group] - GROUP_ORDER[b.group] ||
    (b.date ?? "").localeCompare(a.date ?? "") ||
    a.title.localeCompare(b.title)
  );
}

/**
 * Filters and orders commands for a query. Every whitespace-separated term
 * must match; per-term scores are summed. An empty query yields navigation,
 * then actions, then the newest articles.
 */
export function rankCommands(query: string, commands: Command[]): Command[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);

  if (terms.length === 0) {
    const ofGroup = (group: CommandGroup) =>
      commands.filter((c) => c.group === group);
    const newest = ofGroup("Articles")
      .sort(compareTies)
      .slice(0, EMPTY_QUERY_ARTICLE_LIMIT);
    return [...ofGroup("Navigation"), ...ofGroup("Actions"), ...newest];
  }

  const scored: { command: Command; score: number }[] = [];
  for (const command of commands) {
    const entry = index(command);
    let total = 0;
    for (const term of terms) {
      const score = scoreTerm(entry, term);
      if (score === 0) {
        total = 0;
        break;
      }
      total += score;
    }
    if (total > 0) scored.push({ command, score: total });
  }

  return scored
    .sort((a, b) => b.score - a.score || compareTies(a.command, b.command))
    .map((s) => s.command);
}

/** Moves the highlighted index with wraparound; -1 when there is nothing to select. */
export function moveSelection(
  current: number,
  delta: number,
  length: number,
): number {
  if (length <= 0) return -1;
  return (((current + delta) % length) + length) % length;
}

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "radio",
  "submit",
  "reset",
  "range",
  "color",
  "file",
  "image",
]);

/** True when a keystroke aimed at this element belongs to the user's typing. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has(target.type);
  }
  // jsdom does not implement `isContentEditable`, so the attribute is checked too.
  const attr = target.getAttribute("contenteditable");
  return target.isContentEditable || attr === "" || attr === "true";
}

/** Shortcut hint for the trigger button; Apple platforms use the command key. */
export function shortcutLabel(platform: string): "⌘K" | "Ctrl K" {
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘K" : "Ctrl K";
}
