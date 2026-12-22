import clsx from "clsx";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { recipeHref, type ReadyRecipe } from "@/lib/cookbook";

const step = "flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] transition-colors";

/**
 * The bar under the site's header on a recipe page: back up to the cookbook or this recipe's
 * section, and on to the recipe before or after. It stays in view as the page scrolls, so
 * moving on never means scrolling back to the top or down past the tests.
 */
export function RecipeNav({
  category,
  prev,
  next,
  position,
  total,
}: {
  category: { id: string; title: string };
  prev?: ReadyRecipe;
  next?: ReadyRecipe;
  /** This recipe's place among the ready ones, from 1. */
  position: number;
  total: number;
}) {
  return (
    <div className="sticky top-[76px] z-30 -mx-5 border-y border-white/[0.07] bg-ink-950/90 px-5 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-xl lg:border lg:px-3">
      <div className="flex h-12 items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px] text-silk-3">
          <Link href="/cookbook" className={clsx(step, "-ml-2 shrink-0 hover:bg-white/5 hover:text-silk")}>
            <ArrowLeft aria-hidden className="size-3.5" />
            Cookbook
          </Link>
          <ChevronRight aria-hidden className="hidden size-3.5 shrink-0 sm:block" />
          <Link href={`/cookbook#${category.id}`} className="hidden truncate hover:text-silk sm:block">
            {category.title}
          </Link>
        </nav>

        <nav aria-label="Recipes" className="flex shrink-0 items-center gap-1">
          {prev ? (
            <Link
              href={recipeHref(prev.id)}
              aria-label={`Previous recipe: ${prev.title}`}
              title={prev.title}
              className={clsx(step, "text-silk-2 hover:bg-white/5 hover:text-silk")}
            >
              <ChevronLeft aria-hidden className="size-4" />
              <span className="hidden sm:inline">Previous</span>
            </Link>
          ) : (
            <span aria-hidden className={clsx(step, "text-silk-3/40")}>
              <ChevronLeft className="size-4" />
              <span className="hidden sm:inline">Previous</span>
            </span>
          )}
          <span className="px-1 font-mono text-[12px] text-silk-3 tabular-nums">
            {position} <span className="sr-only">of</span>
            <span aria-hidden>/</span> {total}
          </span>
          {next ? (
            <Link
              href={recipeHref(next.id)}
              aria-label={`Next recipe: ${next.title}`}
              title={next.title}
              className={clsx(step, "text-venom-bright hover:bg-venom/10")}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <span aria-hidden className={clsx(step, "text-silk-3/40")}>
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="size-4" />
            </span>
          )}
        </nav>
      </div>
    </div>
  );
}
