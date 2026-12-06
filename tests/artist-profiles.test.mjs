import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildArtistEntries, getArtistPreviews } from '../artifacts/gaminet-gamin/src/lib/artists.ts';
import { artistCollectionUrl, groupProducts, productsForArtist, productUrl } from '../artifacts/gaminet-gamin-vote/app/components/catalog/grouping.ts';

const catalog = JSON.parse(readFileSync(new URL('../artifacts/gaminet-gamin-vote/content/catalog.json', import.meta.url)));
const base = catalog.items.find((item) => item.active);
const bio = { fr: 'Description confirmée', en: 'Confirmed description', es: 'Descripción confirmada' };

test('artist browsing includes every attributed variant across product categories without modifying the catalog', () => {
  const profiles = JSON.parse(readFileSync(new URL('../artifacts/gaminet-gamin/src/data/artistes.json', import.meta.url)));
  const groups = groupProducts(catalog.items);
  const original = JSON.stringify(groups);
  for (const artist of profiles) {
    const visible = productsForArtist(groups, profiles, artist.id);
    const expected = catalog.items.filter((item) => item.active && artist.designIds.includes(item.designId));
    assert.deepEqual(new Set(visible.flatMap((product) => product.variants.map((item) => item.id))), new Set(expected.map((item) => item.id)));
    assert.equal(new Set(visible.map((product) => product.designId)).size, artist.designIds.length);
  }
  const adele = productsForArtist(groups, profiles, 'adele');
  assert.equal(adele.filter((product) => product.garmentId === 'sticker').length, 4);
  assert.ok(adele.some((product) => product.garmentId === 'tote'));
  assert.ok(adele.some((product) => product.garmentId === 'mug'));
  assert.equal(productsForArtist(groups, profiles, '').length, groups.length);
  assert.deepEqual(productsForArtist(groups, profiles, 'unknown-artist'), []);
  assert.equal(JSON.stringify(groups), original);
});

test('profile and product links retain the artist across languages and color variants', () => {
  const product = groupProducts(catalog.items).find((entry) => entry.designId === 'V4_IMG_7310' && entry.garmentId === 'tshirt');
  for (const route of ['/fr/boutique', '/en/shop', '/es/tienda']) {
    const collection = new URL(artistCollectionUrl(route, 'adele'), 'https://example.test');
    assert.equal(collection.pathname, route);
    assert.equal(collection.searchParams.get('artist'), 'adele');
    for (const variant of product.variants) {
      const detail = new URL(productUrl(route, product, variant, 'adele'), 'https://example.test');
      assert.equal(detail.searchParams.get('artist'), 'adele');
      assert.equal(detail.searchParams.get('product'), product.id);
      assert.equal(detail.searchParams.get('color'), variant.color.id);
    }
  }
  assert.equal(new URL(productUrl('/fr/boutique', product), 'https://example.test').searchParams.has('artist'), false);
});

test('artist attribution requires an explicit drawing ID, not a name in the title', () => {
  const items = [
    { ...base, id: 'megane-blue', designId: 'drawing-a', title: 'Clovis aux Ailes Folles', color: { ...base.color, id: 'blue' } },
    { ...base, id: 'megane-pink', designId: 'drawing-a', color: { ...base.color, id: 'pink' } },
    { ...base, id: 'unassigned', designId: 'drawing-b', title: 'Mégane' },
    { ...base, id: 'retired', designId: 'drawing-c', active: false },
  ];
  const [megane, clovis] = buildArtistEntries([
    { id: 'megane', nom: 'Mégane', designIds: ['drawing-a', 'drawing-c'] },
    { id: 'clovis', nom: 'Clovis', designIds: [] },
  ], [], items);

  assert.equal(megane.collection.length, 1);
  assert.deepEqual(megane.collection[0].variants.map((item) => item.id), ['megane-blue', 'megane-pink']);
  assert.equal(clovis.collection.length, 0);
  const url = new URL(productUrl('/fr/boutique', megane.collection[0]), 'https://example.test');
  assert.equal(url.searchParams.get('product'), megane.collection[0].id);
  assert.equal(url.searchParams.get('color'), 'blue');
});

test('public names and biographies take precedence and profiles need neither age nor products', () => {
  const [megane, clovis, legacy] = buildArtistEntries([
    { id: 'megane', nom: 'Nuage Créatif', bio, photo: '/artistes/megane.png' },
    { id: 'clovis', nom: 'Clovis', photo: '/artistes/clovis.png' },
  ], [
    { id: 'shirt-a', artiste: { id: 'megane', nom: 'Old label', age: 9, bio: { ...bio, fr: 'Old bio' } } },
    { id: 'shirt-b', artiste: { id: 'legacy', nom: 'Legacy artist', age: 8, bio } },
  ], []);

  assert.equal(megane.nom, 'Nuage Créatif');
  assert.deepEqual(megane.bio, bio);
  assert.equal(megane.products[0].id, 'shirt-a');
  assert.equal(clovis.age, undefined);
  assert.equal(clovis.products.length, 0);
  assert.equal(legacy.products[0].id, 'shirt-b');
});

test('compact previews preserve all garment and colour attributions in the current collection', () => {
  const profiles = JSON.parse(readFileSync(new URL('../artifacts/gaminet-gamin/src/data/artistes.json', import.meta.url)));
  const artists = buildArtistEntries(profiles, [], catalog.items);
  const owners = new Map();

  for (const artist of artists) {
    const expected = catalog.items.filter((item) => item.active && artist.designIds.includes(item.designId));
    const variants = artist.collection.flatMap((product) => product.variants);
    const beforePreview = variants.map((item) => item.id);
    assert.deepEqual(new Set(beforePreview), new Set(expected.map((item) => item.id)));
    assert.equal(beforePreview.length, new Set(beforePreview).size);

    for (const item of variants) {
      assert.equal(owners.has(item.id), false, `${item.id} belongs to more than one artist`);
      owners.set(item.id, artist.id);
    }

    const previews = getArtistPreviews(artist.collection);
    assert.equal(previews.length, Math.min(4, new Set(expected.map((item) => item.designId)).size));
    assert.equal(new Set(previews.map((product) => product.designId)).size, previews.length);
    assert.deepEqual(artist.collection.flatMap((product) => product.variants.map((item) => item.id)), beforePreview);
    for (const preview of previews) {
      const productVariants = expected.filter((item) => item.designId === preview.designId && item.garment.id === preview.garmentId);
      assert.deepEqual(new Set(preview.variants.map((item) => item.id)), new Set(productVariants.map((item) => item.id)));
    }
  }
});
