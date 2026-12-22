/**
 * The first stop for a keyboard user: hidden until focused, then shown above the nav
 * so Enter can jump past it to the page's <main id="main">.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="absolute top-4 left-4 z-[100] rounded-lg bg-silk px-4 py-2.5 text-sm font-medium text-ink-950 shadow-xl sr-only focus:absolute focus:not-sr-only focus:px-4 focus:py-2.5"
    >
      Skip to content
    </a>
  );
}
