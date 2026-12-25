/** Colour wash that bleeds from the top of the content panel behind a page header. */
export function HeroGlow() {
  return (
    <div
      aria-hidden="true"
      className="glow glow-fade pointer-events-none absolute inset-x-0 top-0 lg:-left-66 -z-10 h-[440px]"
    />
  );
}
