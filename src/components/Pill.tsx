/*
 * Flight category pill (VFR, MVFR, IFR, LIFR). The text carries the meaning; colour only
 * supports it.
 */
export function Pill({ category }: { category: string | null | undefined }) {
  if (!category) return <span className="muted">—</span>;
  return <span className={`pill pill-${category.toLowerCase()}`}>{category}</span>;
}
