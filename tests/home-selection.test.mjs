import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { selectHomeProducts } from '../artifacts/gaminet-gamin/src/lib/home-selection.ts';

const catalog = JSON.parse(readFileSync(new URL('../artifacts/gaminet-gamin-vote/content/catalog.json', import.meta.url)));
const clothes = new Set(['tshirt', 'longsleeve', 'crewneck', 'hoodie']);

test('home always chooses clothing over accessories for the same drawing, in both sections', () => {
  const before = JSON.stringify(catalog.items);
  for (const random of [() => 0, () => 0.5, () => 0.999, Math.random]) {
    const { heroItems, collectionItems } = selectHomeProducts(catalog.items, random);
    assert.equal(heroItems.length, 4);
    assert.ok(heroItems.every((item) => clothes.has(item.garment.id)));
    assert.ok(collectionItems.length > 0);
    const selection = [...heroItems, ...collectionItems];
    assert.equal(new Set(selection.map((item) => item.designId)).size, selection.length);
    let reachedAccessory = false;
    for (const item of selection) {
      const isClothing = clothes.has(item.garment.id);
      if (!isClothing) reachedAccessory = true;
      else assert.equal(reachedAccessory, false, 'clothing appears before all accessories');
      const hasClothing = catalog.items.some((candidate) => candidate.active && candidate.specialCollectionId === 'nouveautes-v4' && candidate.designId === item.designId && clothes.has(candidate.garment.id));
      if (hasClothing) assert.ok(isClothing, item.title);
    }
    assert.ok(collectionItems.filter((item) => clothes.has(item.garment.id)).length > collectionItems.length / 2);
  }
  assert.equal(JSON.stringify(catalog.items), before);
});

test('home falls back to active products when no arrivals are available', () => {
  const base = catalog.items.find((item) => item.active);
  const items = ['sticker', 'tshirt', 'tote', 'hoodie'].map((kind, index) => ({
    ...base, id: kind, designId: `drawing-${index}`, specialCollectionId: null,
    garment: { ...base.garment, id: kind },
  }));
  const { heroItems } = selectHomeProducts([...items, { ...items[1], id: 'inactive', designId: 'inactive', active: false }], () => 0);
  assert.deepEqual(new Set(heroItems.slice(0, 2).map((item) => item.garment.id)), new Set(['tshirt', 'hoodie']));
  assert.equal(heroItems.length, 4);
  assert.ok(heroItems.every((item) => item.active));
  assert.deepEqual(selectHomeProducts([]), { heroItems: [], collectionItems: [] });
});
