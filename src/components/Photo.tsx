/*
 * Responsive photograph: AVIF and WebP with a JPEG fallback in three widths, explicit
 * dimensions so the layout never shifts, and either high priority (the hero) or lazy loading.
 */
interface PhotoProps {
  name: string;
  alt?: string;
  priority?: boolean;
  sizes?: string;
}

const WIDTHS = [640, 1024, 1600];

function sourceSet(name: string, ext: string): string {
  return WIDTHS.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ');
}

export function Photo({ name, alt = '', priority = false, sizes = '100vw' }: PhotoProps) {
  return (
    <picture>
      <source type="image/avif" srcSet={sourceSet(name, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={sourceSet(name, 'webp')} sizes={sizes} />
      <img
        src={`/img/${name}-1024.jpg`}
        srcSet={sourceSet(name, 'jpg')}
        sizes={sizes}
        width={1600}
        height={1067}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
      />
    </picture>
  );
}
