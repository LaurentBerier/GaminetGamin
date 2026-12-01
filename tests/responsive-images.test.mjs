import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, statSync } from 'node:fs';
import { responsiveImage } from '../artifacts/gaminet-gamin-vote/app/components/responsive-images.ts';
import { checkImageAssets } from '../scripts/check_image_assets.mjs';

test('every catalog image has fresh, matching WebP variants in both applications', () => {
  const result = checkImageAssets();
  assert.ok(result.sources >= 403);
  assert.ok(result.variants > result.sources);
});

test('artist thumbnails load small files while retaining their framing and originals', () => {
  const profiles = JSON.parse(readFileSync(new URL('../artifacts/gaminet-gamin/src/data/artistes.json', import.meta.url)));
  for (const profile of profiles) {
    const props = responsiveImage(profile.photo, `${64 * profile.photoCadrage.zoom}px`, 640);
    assert.ok(props.srcSet.includes('320w'));
    const thumbnail = props.srcSet.split(', ').find((candidate) => candidate.endsWith('320w')).split(' ')[0];
    const base = new URL('../artifacts/gaminet-gamin/public/', import.meta.url);
    const original = statSync(new URL(profile.photo.slice(1), base)).size;
    const smaller = statSync(new URL(thumbnail.slice(1), base)).size;
    assert.ok(smaller < original / 20, `${profile.id}: avatar should be at least 95% smaller`);
    assert.ok(props.width > 0 && props.height > 0);
  }
});

test('unknown images remain usable and thumbnail candidates never point to missing widths', () => {
  assert.deepEqual(responsiveImage('/new-upload.png', '64px'), { src: '/new-upload.png' });
  assert.deepEqual(responsiveImage(undefined, '64px'), { src: undefined });
  const props = responsiveImage('/artistes/megane.png', '48px', 160);
  assert.equal(props.srcSet.split(', ').length, 1);
  assert.ok(props.srcSet.endsWith('160w'));
});
