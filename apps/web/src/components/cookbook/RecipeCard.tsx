import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { categoryOf, recipeHref, type Recipe } from "@/lib/cookbook";

/** A recipe on the cookbook's front page: its picture, title and summary. One not written yet is shown, muted, as coming soon. */
export function RecipeCard({ recipe, priority = false }: { recipe: Recipe; priority?: boolean }) {
  const number = String(recipe.number).padStart(2, "0");
  const body = (
    <>
      <div className="relative aspect-[16/10] overflow-hidden border-b border-white/[0.07]">
        {recipe.ready ? (
          <Image
            src={`/live/cookbook/${recipe.id}/thumbnail.png`}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-[radial-gradient(rgb(var(--fg-rgb)/0.07)_1px,transparent_1px)] [background-size:14px_14px]">
            <span className="font-mono text-[44px] font-semibold tracking-tight text-white/[0.09]">{number}</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className={clsx("text-[15px] font-semibold tracking-tight", recipe.ready ? "text-silk" : "text-silk-2")}>{recipe.title}</h3>
          {recipe.ready ? (
            <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-silk-3 transition-colors group-hover:text-venom-bright" />
          ) : (
            <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10.5px] font-medium text-silk-3">Coming soon</span>
          )}
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-pretty text-silk-3">{recipe.summary}</p>
        <p className="mt-auto flex items-center gap-2 pt-4 text-[12px] text-silk-3">
          <span className="font-mono">{number}</span>
          <span aria-hidden>·</span>
          <span>{categoryOf(recipe.category).title}</span>
          <span aria-hidden>·</span>
          <span>{recipe.level}</span>
        </p>
      </div>
    </>
  );

  const frame = "group flex h-full flex-col overflow-hidden rounded-2xl border bg-ink-900";
  return recipe.ready ? (
    <Link
      href={recipeHref(recipe.id)}
      className={clsx(
        frame,
        "border-white/[0.08] shadow-[0_24px_60px_-40px_rgba(0,0,0,0.8)] transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/20 light:shadow-[0_20px_50px_-40px_rgba(0,0,0,0.3)]",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={clsx(frame, "border-dashed border-white/[0.08] bg-transparent")}>{body}</div>
  );
}

/** A recipe not written yet: one muted line, so the ready ones stand out. */
export function PlannedRecipe({ recipe }: { recipe: Recipe }) {
  return (
    <div className="flex h-full items-start gap-3 rounded-xl border border-dashed border-white/[0.09] px-4 py-3">
      <span className="mt-px font-mono text-[12px] text-silk-3">{String(recipe.number).padStart(2, "0")}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[14px] font-medium text-silk-2">{recipe.title}</h3>
          <span className="shrink-0 text-[11px] text-silk-3">Coming soon</span>
        </div>
        <p className="mt-0.5 text-[13px] leading-relaxed text-pretty text-silk-3">{recipe.summary}</p>
      </div>
    </div>
  );
}
