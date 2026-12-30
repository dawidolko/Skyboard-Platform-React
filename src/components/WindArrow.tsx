/*
 * An arrow that points the way the wind blows. METAR gives the direction the wind comes from,
 * so the arrow is turned by half a circle. Decorative: the number beside it carries the meaning.
 */
export function WindArrow({ from }: { from: number | null | undefined }) {
  if (from === null || from === undefined) return null;
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="wind-arrow">
      <path d="M8 1.5 12.5 14 8 11.2 3.5 14Z" transform={`rotate(${(from + 180) % 360} 8 8)`} />
    </svg>
  );
}
