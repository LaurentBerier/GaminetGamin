#!/usr/bin/env node
// Export reviewed ImageGen mockups; artwork editing happens in ImageGen only.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const sourceRoot = process.argv[2];
if (!sourceRoot) throw new Error('Pass the folder containing the reviewed asset-plan.json.');
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(site, 'content/catalog.json');
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
const plan = JSON.parse(readFileSync(path.join(sourceRoot, 'asset-plan.json'), 'utf8'));
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const publicRoots = [path.join(site, 'public'), path.join(site, '../gaminet-gamin/public')];
const incomingIds = new Set(plan.jobs.map((job) => job.id));
if (incomingIds.size !== plan.jobs.length) throw new Error('Duplicate new item IDs.');
const retained = catalog.items.filter((item) => !incomingIds.has(item.id));
const occupied = new Set(retained.map((item) => `${item.designId}/${item.garment.id}/${item.color.id}`));
const jobs = plan.jobs.map((job) => {
  if (job.reviewStatus !== 'passed') throw new Error('Unreviewed image: ' + job.id);
  const raw = path.join(sourceRoot, 'mockups', job.id + '.png');
  const input = existsSync(raw) ? raw : job.generatedAsset;
  if (hash(input) !== job.outputSha256 || hash(job.artwork) !== job.artworkSha256) {
    throw new Error('Reviewed inputs changed: ' + job.id);
  }
  const original = retained.find((item) => item.designId === job.designId);
  const garment = retained.find((item) => item.garment.id === job.garmentId)?.garment;
  const color = retained.find((item) => item.color.id === job.colorId)?.color;
  if (!original || !garment || !color) throw new Error('Unknown catalog reference: ' + job.id);
  const key = `${job.designId}/${job.garmentId}/${job.colorId}`;
  if (occupied.has(key)) throw new Error('Duplicate product/colour: ' + key);
  occupied.add(key);
  return { job, raw, input, original, garment, color };
});

mkdirSync(path.join(sourceRoot, 'mockups'), { recursive: true });
mkdirSync(path.join(sourceRoot, 'web'), { recursive: true });
const items = jobs.map(({ job, raw, input, original, garment, color }) => {
  if (input !== raw) copyFileSync(input, raw);
  const filename = `${job.id}-${job.outputSha256.slice(0, 10)}.jpg`;
  const optimized = path.join(sourceRoot, 'web', filename);
  // Delivery-only resizing and JPEG encoding; the reviewed mockup remains intact.
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', '-Z', '1100', raw, '--out', optimized], { stdio: 'pipe' });
  for (const root of publicRoots) {
    mkdirSync(path.join(root, 'catalog'), { recursive: true });
    copyFileSync(optimized, path.join(root, 'catalog', filename));
  }
  return {
    ...structuredClone(original),
    id: job.id,
    active: true,
    garment,
    color,
    image: '/catalog/' + filename,
    render: { placement: 'left-chest' },
    source: {
      collection: 'petits-motifs-dec-2026',
      file: path.basename(raw),
      artworkFile: path.basename(job.artwork),
      checksum: job.outputSha256.slice(0, 16),
      artworkChecksum: job.artworkSha256.slice(0, 16),
      method: 'built-in-imagegen',
    },
  };
});
const extension = { mode: 'item-variants', items };
const extensionPath = path.join(site, 'content/collections/zzzzzz-petits-motifs-dec-2026.json');
writeFileSync(extensionPath, JSON.stringify(extension, null, 2) + '\n');
writeFileSync(catalogPath, JSON.stringify({ ...catalog, items: [...retained, ...items] }, null, 2) + '\n');
console.log(JSON.stringify({ addedVariants: items.length, newModels: new Set(items.map((item) => `${item.designId}/${item.garment.id}`)).size, extension: extensionPath }));
