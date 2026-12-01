import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { responsiveImage } from '../artifacts/gaminet-gamin-vote/app/components/responsive-images.ts';

const root = new URL('../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const manifest = readJson('artifacts/gaminet-gamin-vote/content/image-manifest.json');
const catalog = readJson('artifacts/gaminet-gamin-vote/content/catalog.json');
const publicRoots = ['artifacts/gaminet-gamin/public', 'artifacts/gaminet-gamin-vote/public'];

export function checkImageAssets() {
  for (const item of catalog.items.filter((item) => item.active)) {
    assert.ok(manifest[item.image], `Generate responsive images for ${item.image}`);
  }
  let count = 0;
  for (const [src, [digest]] of Object.entries(manifest)) {
    const source = readFileSync(new URL(publicRoots[0] + src, root));
    assert.equal(createHash('sha256').update(source).digest('hex').slice(0, 16), digest, `Regenerate stale image: ${src}`);
    const props = responsiveImage(src, '100vw');
    for (const candidate of props.srcSet.split(', ')) {
      const [url] = candidate.split(' ');
      const main = readFileSync(new URL(publicRoots[0] + url, root));
      const vote = readFileSync(new URL(publicRoots[1] + url, root));
      assert.equal(main.subarray(0, 4).toString(), 'RIFF', `Invalid WebP: ${url}`);
      assert.equal(main.subarray(8, 12).toString(), 'WEBP', `Invalid WebP: ${url}`);
      assert.ok(main.equals(vote), `Public image copies differ: ${url}`);
      count++;
    }
  }
  return { sources: Object.keys(manifest).length, variants: count };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log('Responsive images verified:', checkImageAssets());
}
