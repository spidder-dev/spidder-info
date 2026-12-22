"use client";

import clsx from "clsx";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categories, categoryOf, recipes, type CategoryId } from "@/lib/cookbook";
import { PlannedRecipe, RecipeCard } from "./RecipeCard";
import type { Recipe } from "@/lib/cookbook";

/** Ready recipes as cards with their picture, then the ones still to come as compact lines. */
function Grid({ list, first = false }: { list: Recipe[]; first?: boolean }) {
  const ready = list.filter((r) => r.ready);
  const planned = list.filter((r) => !r.ready);
  return (
    <>
      {ready.length > 0 && (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ready.map((r, i) => (
            <li key={r.id}>
              <RecipeCard recipe={r} priority={first && i < 3} />
            </li>
          ))}
        </ul>
      )}
      {planned.length > 0 && (
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {planned.map((r) => (
            <li key={r.id}>
              <PlannedRecipe recipe={r} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Every recipe, by category, with a search box and a chip for each category. */
export function CookbookBrowser() {
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<CategoryId | null>(null);
  const box = useRef<HTMLInputElement>(null);

  // "/" jumps to the search box, as on most documentation sites.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      box.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = recipes.filter((r) => {
    if (only && r.category !== only) return false;
    const text = `${r.title} ${r.summary} ${categoryOf(r.category).title}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const filtering = words.length > 0 || only !== null;

  const chip = (active: boolean) =>
    clsx(
      "rounded-full border px-3 py-1.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-venom-bright",
      active ? "border-silk bg-silk text-ink-950" : "border-white/10 text-silk-2 hover:border-white/25 hover:text-silk",
    );

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-silk-3" />
          <input
            ref={box}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search recipes"
            aria-label="Search recipes"
            className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] pr-16 pl-9 text-[14px] text-silk placeholder:text-silk-3 focus:border-white/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                box.current?.focus();
              }}
              aria-label="Clear the search"
              className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-silk-3 hover:text-silk"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd aria-hidden className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md border border-white/10 px-1.5 font-mono text-[11px] text-silk-3">
              /
            </kbd>
          )}
        </div>
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={only === null} onClick={() => setOnly(null)} className={chip(only === null)}>
            All
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={only === c.id} onClick={() => setOnly(only === c.id ? null : c.id)} className={chip(only === c.id)}>
              {c.title}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {filtering ? `${matches.length} ${matches.length === 1 ? "recipe" : "recipes"}` : ""}
      </p>

      {filtering && <h2 className="sr-only">Matching recipes</h2>}
      {filtering ? (
        matches.length > 0 ? (
          <div className="mt-4">
            <Grid list={matches} />
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <p className="text-[15px] font-medium text-silk">No recipe matches &ldquo;{query}&rdquo;</p>
            <p className="mt-1.5 text-[14px] text-silk-3">
              Try another word, or{" "}
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOnly(null);
                }}
                className="text-silk underline decoration-white/25 underline-offset-4 hover:decoration-venom-bright"
              >
                show them all
              </button>
              .
            </p>
          </div>
        )
      ) : (
        categories.map((c, ci) => {
          const list = recipes.filter((r) => r.category === c.id);
          return (
            <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="mt-14 scroll-mt-28">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.06] pb-3">
                <div>
                  <h2 id={`${c.id}-title`} className="text-[19px] font-semibold tracking-tight text-silk">
                    {c.title}
                  </h2>
                  <p className="mt-1 text-[14px] text-silk-3">{c.blurb}</p>
                </div>
                <span className="shrink-0 font-mono text-[12px] text-silk-3">{list.length} recipes</span>
              </div>
              <Grid list={list} first={ci === 0} />
            </section>
          );
        })
      )}
    </div>
  );
}
