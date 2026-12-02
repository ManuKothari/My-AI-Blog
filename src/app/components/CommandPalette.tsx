"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  buildCommands,
  isTypingTarget,
  moveSelection,
  rankCommands,
  shortcutLabel,
  type Command,
  type CommandGroup,
  type SearchIndexEntry,
} from "@/lib/command-palette";

let searchIndexPromise: Promise<SearchIndexEntry[]> | null = null;

/**
 * Fetches the static search index once per page load. A failed fetch clears
 * the cache so the next open retries instead of replaying the rejection.
 */
function loadSearchIndex(): Promise<SearchIndexEntry[]> {
  if (!searchIndexPromise) {
    const request = fetch("/api/search-index").then((response) => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      return response.json() as Promise<SearchIndexEntry[]>;
    });
    searchIndexPromise = request;
    request.catch(() => {
      if (searchIndexPromise === request) searchIndexPromise = null;
    });
  }
  return searchIndexPromise;
}

type IndexState = { posts: SearchIndexEntry[] | null; failed: boolean };

/** Loads the index the first time the palette opens; retries after a failure. */
function useSearchIndex(open: boolean): IndexState {
  const [state, setState] = useState<IndexState>({ posts: null, failed: false });
  const loaded = state.posts !== null;

  useEffect(() => {
    if (!open || loaded) return;
    let cancelled = false;
    loadSearchIndex().then(
      (posts) => {
        if (!cancelled) setState({ posts, failed: false });
      },
      () => {
        if (!cancelled) setState({ posts: null, failed: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [open, loaded]);

  return state;
}

const subscribe = () => () => {};
const noPlatform = () => "Ctrl K" as const;
const platformLabel = () => shortcutLabel(navigator.platform);

type PaletteContext = {
  push: (href: string) => void;
  toggleTheme: () => void;
  setStatus: (text: string) => void;
  close: () => void;
};

/** Executes one command; copy keeps the palette open to show its result. */
function runCommand(command: Command, ctx: PaletteContext): void {
  if (command.action === "toggle-theme") {
    ctx.toggleTheme();
    ctx.close();
    return;
  }
  if (command.action === "copy-link") {
    const copy = navigator.clipboard?.writeText(location.href);
    (copy ?? Promise.reject(new Error("clipboard unavailable"))).then(
      () => ctx.setStatus("Link copied"),
      () => ctx.setStatus("Couldn't copy link"),
    );
    return;
  }
  if (!command.href) return;
  ctx.close();
  if (command.external) {
    window.open(command.href, "_blank", "noopener");
  } else {
    ctx.push(command.href);
  }
}

/** Groups ranked commands by first appearance, preserving rank within a group. */
function groupResults(results: Command[]): { group: CommandGroup; items: Command[] }[] {
  const groups: { group: CommandGroup; items: Command[] }[] = [];
  for (const command of results) {
    const existing = groups.find((g) => g.group === command.group);
    if (existing) existing.items.push(command);
    else groups.push({ group: command.group, items: [command] });
  }
  return groups;
}

const optionId = (index: number) => `command-option-${index}`;

/** Cmd/Ctrl+K command palette: navigation, articles, and quick actions. */
export default function CommandPalette() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const label = useSyncExternalStore(subscribe, platformLabel, noPlatform);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const { posts, failed } = useSearchIndex(open);

  const commands = useMemo(
    () => buildCommands({ posts: posts ?? [] }),
    [posts],
  );
  const results = useMemo(() => rankCommands(query, commands), [query, commands]);
  const groups = useMemo(() => groupResults(results), [results]);
  // Grouping can reorder ranked results; keyboard order follows what is shown.
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const current = flat.length === 0 ? -1 : Math.min(active, flat.length - 1);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
    setStatus(null);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const isOpen = dialog.hasAttribute("open");
    if (open && !isOpen) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && isOpen) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (current >= 0) {
      document.getElementById(optionId(current))?.scrollIntoView?.({ block: "nearest" });
    }
  }, [current]);

  function execute(command: Command | undefined) {
    if (!command) return;
    runCommand(command, {
      push: router.push,
      toggleTheme: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      setStatus,
      close,
    });
  }

  function onInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive(moveSelection(current, event.key === "ArrowDown" ? 1 : -1, flat.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      execute(flat[current]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
            clipRule="evenodd"
          />
        </svg>
        <kbd className="hidden font-mono text-xs sm:inline">{label}</kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Command palette"
        onClose={close}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-0 mx-auto mt-[15vh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-xl border border-border bg-background p-0 text-foreground shadow-none backdrop:bg-black/50 motion-safe:animate-[palette-in_150ms_ease-out]"
      >
        {open && (
          <div>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="command-listbox"
              aria-activedescendant={current >= 0 ? optionId(current) : undefined}
              aria-label="Search commands and articles"
              autoComplete="off"
              spellCheck={false}
              value={query}
              placeholder="Type a command or search articles"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
                setStatus(null);
              }}
              onKeyDown={onInputKeyDown}
              className="w-full border-b border-border bg-transparent px-4 py-4 text-sm outline-none placeholder:text-subtle"
            />
            <div id="command-listbox" role="listbox" className="max-h-80 overflow-y-auto p-2">
              {flat.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-muted">
                  No results for &ldquo;{query}&rdquo;
                </p>
              )}
              {groups.map(({ group, items }) => (
                <div key={group} role="group" aria-labelledby={`command-group-${group}`}>
                  <p
                    id={`command-group-${group}`}
                    className="kicker px-3 pb-1 pt-2"
                  >
                    {group}
                  </p>
                  {items.map((command) => {
                    const index = flat.indexOf(command);
                    return (
                      <div
                        key={command.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={index === current}
                        onClick={() => execute(command)}
                        onMouseMove={() => setActive(index)}
                        className={`cursor-pointer rounded-lg px-3 py-2 ${
                          index === current ? "bg-surface" : ""
                        }`}
                      >
                        <p className="text-sm font-medium">{command.title}</p>
                        {command.subtitle && (
                          <p className="line-clamp-1 text-xs text-muted">{command.subtitle}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            {(failed || status) && (
              <div className="border-t border-border px-4 py-2 font-mono text-xs text-muted">
                {failed && <p>Article search unavailable</p>}
                {status && <p role="status">{status}</p>}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
