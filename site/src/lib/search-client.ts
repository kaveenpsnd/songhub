// Browser-side search, shared by the /search/ page and the full-screen search panel.
import { dataLang } from "./lang";

interface PagefindResult {
  data: () => Promise<{
    url: string;
    meta: Record<string, string | undefined>;
  }>;
}
interface Pagefind {
  init: () => Promise<void>;
  debouncedSearch: (q: string) => Promise<{ results: PagefindResult[] } | null>;
}

const PAGE = 20;
let pagefind: Promise<Pagefind> | undefined;

function load(): Promise<Pagefind> {
  // Built after Astro by `pagefind --site dist`, so the bundler must not resolve it.
  const url = "/pagefind/pagefind.js";
  pagefind ??= import(/* @vite-ignore */ url).then(async (pf: Pagefind) => {
    await pf.init();
    return pf;
  });
  return pagefind;
}

/** Starts loading the search index early, for example when the panel opens. */
export function preloadSearch(): void {
  load().catch(() => {
    // The next search reports the failure.
  });
}

function line(text: string, cls: string, lang?: string) {
  const span = document.createElement("span");
  span.className = cls;
  span.textContent = text;
  if (lang) span.lang = lang;
  return span;
}

export interface SearchElements {
  list: HTMLUListElement;
  status: HTMLElement;
  more: HTMLButtonElement;
  /** Keep ?q= in the address bar in step with the query (the search page only). */
  syncUrl?: boolean;
}

/** Wires a results list to a query; returns the function that runs a search. */
export function createSearch({ list, status, more, syncUrl = false }: SearchElements) {
  let results: PagefindResult[] = [];
  let shown = 0;

  async function renderMore() {
    const batch = await Promise.all(results.slice(shown, shown + PAGE).map((r) => r.data()));
    for (const item of batch) {
      const { meta } = item;
      const title = meta.title ?? "";
      const li = document.createElement("li");
      li.className = "border-b border-outline-variant last:border-b-0";
      const a = document.createElement("a");
      a.href = item.url;
      a.className =
        "transition-state -mx-4 flex min-h-11 flex-col justify-center rounded-md px-4 py-3 hover:bg-surface-container";
      a.append(line(title, "text-title-lg font-semibold text-on-surface", dataLang(title)));
      if (meta.title_en && meta.title_en !== title) {
        a.append(
          line(meta.title_en, "text-body-sm text-on-surface-variant", dataLang(meta.title_en)),
        );
      }
      const detail = meta.type === "artist" ? meta.roles : meta.singers;
      if (detail) {
        const names = detail.split(", ");
        const span = line("", "text-body-sm text-on-surface-variant");
        names.forEach((name, i) => {
          span.append(line(name, "", dataLang(name)));
          if (i < names.length - 1) span.append(", ");
        });
        a.append(span);
      }
      li.append(a);
      list.append(li);
    }
    shown += batch.length;
    more.hidden = shown >= results.length;
  }

  async function run(query: string) {
    const q = query.trim();
    if (syncUrl) {
      const url = new URL(location.href);
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      history.replaceState(null, "", url);
    }
    if (!q) {
      list.replaceChildren();
      status.textContent = "";
      more.hidden = true;
      return;
    }
    try {
      const pf = await load();
      const search = await pf.debouncedSearch(q);
      if (!search) return; // A newer query replaced this one.
      results = search.results;
      shown = 0;
      list.replaceChildren();
      status.textContent = results.length
        ? `${results.length} ${results.length === 1 ? "result" : "results"} found.`
        : `Nothing found for “${q}”. Try another spelling, or the singer's name.`;
      await renderMore();
    } catch {
      status.textContent = "Search could not load. Reload the page and try again.";
    }
  }

  more.addEventListener("click", renderMore);
  return run;
}
