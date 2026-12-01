import manifest from '../../content/image-manifest.json' with { type: 'json' };

// [content hash, original width, original height, largest generated width]
const images: Record<string, (string | number)[]> = manifest;
const widths = [160, 320, 640, 960, 1280];

/** Delivery-only derivatives; unknown/new images safely use their original URL. */
export function responsiveImage(src: string | undefined, sizes: string, maximum = 1280) {
  if (!src) return { src };
  const entry = images[src];
  if (!entry) return { src };
  const [hash, width, height, largest] = entry as [string, number, number, number];
  const available = [...widths.filter((size) => size < largest), largest];
  // Include the next available size when the caller's cap falls between files.
  const cap = available.find((size) => size >= maximum) ?? largest;
  const candidates = available.filter((size) => size <= cap);
  const url = (size: number) => `/media/v1/${hash}-${size}.webp`;
  return {
    src: url(candidates.find((size) => size >= Math.min(640, cap)) ?? cap),
    srcSet: candidates.map((size) => `${url(size)} ${size}w`).join(', '),
    sizes,
    width,
    height,
  };
}

export const catalogImageSizes = '(min-width: 1280px) 292px, (min-width: 1024px) calc((100vw - 96px) / 4), (min-width: 640px) calc((100vw - 80px) / 3), calc((100vw - 48px) / 2)';
export const productImageSizes = '(min-width: 1280px) 630px, (min-width: 1024px) 52vw, calc(100vw - 32px)';
