# Collection content workflow

The voting site is driven by `catalog.json`. Every apparel option is one record with a stable ID, a section, theme, garment type, color, optional special collection, image, and source reference.

## Refresh the current collection

After adding or rebuilding mockups in `Designs/Batch3_output`, run:

```bash
python3 scripts/sync_catalog.py
```

The script discovers `Designs/Batch3_output` in a parent workspace. In another
checkout, set `GAMINET_BATCH3_ROOT` to that folder before running the command.

This reads the three apparel manifests, optimizes every active mockup for the web, rebuilds centered headwear mockups from their transparent artwork, applies any artwork overrides, and rebuilds `content/catalog.json`. The site does not need component changes when a garment, color, theme, special collection, or section gains another record.

Prices are centralized in `scripts/sync_catalog.py` under `PRICES`. Change a
garment price there and run the same sync to refresh every matching card.

## Add a new color or apparel option

1. Add the mockup and its row to the appropriate Batch 3 manifest.
2. If the color is new, add its name and hex value to `COLORS` in `scripts/sync_catalog.py`.
3. Run the sync command.

## Add a new section

Add the section definition to `SECTION_DEFINITIONS`, map the incoming product to that section in the sync script, then run the sync command. Section navigation and voting totals are created from the catalog automatically.

## Add themes or special collections

Add the display metadata to `THEME_DEFINITIONS` or `SPECIAL_COLLECTION_DEFINITIONS`, then map design IDs with `THEME_DESIGN_IDS`, `SPECIAL_COLLECTION_BY_DESIGN`, and `COLLECTION_ROLE_BY_DESIGN`. Run the sync command to refresh the storefront and its ranking filters.

Artwork replacements live in `content/artwork-overrides` and are mapped through `ARTWORK_OVERRIDES`. Headwear sizing and centered placement are controlled by `HEADWEAR_PRINT_MAXIMUMS` and `HEADWEAR_PRINT_CENTERS`.

Do not rename existing item IDs after voting begins: ballot history uses those stable IDs.


## V3 collection (November 2026)

The 20 latest drawings and 26 product proposals are declared in `v3-designs.json`.
Their reviewed transparent masters and product mockups live in
`Designs/Batch4_V3_output` beside the source drawings. Originals remain in
`Designs/SRC/V3`.

Run `python3 scripts/sync_v3.py` to export the reviewed images and refresh V3.
Use `--source-root /absolute/path/to/Batch4_V3_output` from another checkout.
The exporter validates every input before updating the catalog, keeps stable
`v3-…` vote IDs, and saves its portable extension in `collections/v3.json`.
Re-running the older Batch 3 sync automatically reapplies saved extensions.
Tote and mug prices are collection proposals; the website presents them as such.

The main shop and standalone voting site keep their existing items and campaign
settings when the V3 extension is merged. Do not replace one site's older catalog
with the other site's catalog: their prior collections differ.

## Grouped products and colour choices

The storefront groups active records by `designId` and `garment.id`. Each group
has a shareable product page with a colour selector. Vote IDs remain per colour,
so existing ballots and colour preferences survive regrouping. Related products
show the same illustration on other garments first, then other drawings in the
same theme. Product links use `?product=…&color=…`; old `?item=…` links still work.

Reviewed second-colour mockups, their approved-master checksums, and reusable
templates are recorded in `Designs/ColorChoices_output`. From this main checkout,
run `python3 scripts/sync_color_choices.py --source-root /absolute/path/to/ColorChoices_output
--voting-site /absolute/path/to/the/voting/site` on one line. The export validates
the complete review manifests before copying optimized images to both sites.
It preserves each campaign and asserts at least two colours per product.

The portable `collections/zz-color-choices.json` extension is applied after V3
when rebuilding either catalog. Do not replace ballot IDs or campaign settings.

### Additional small left-chest mockups — December 2026

Eight ImageGen mockups add four garment options, each in two colours: Lapinou
T-shirts (navy/sage), Montru crewnecks (cobalt/heather grey), Broco-Bili long-sleeve
shirts (navy/sunflower yellow), and Pomi Pom hoodies (black/bright teal).
All use `render.placement: left-chest`, so they appear in the existing
“Petits motifs côté cœur” filter. Drawing IDs, artist associations and older
products remain unchanged. Crewnecks and long-sleeve shirts share the public
“Manches longues” browsing category.

The reviewed PNGs, exact prompts, input references and SHA-256 checksums are in
`Designs/PetitsMotifs_Dec2026_output/asset-plan.json` and its `mockups/` folder.
Run `node scripts/sync_heart_mockups.mjs /absolute/path/to/PetitsMotifs_Dec2026_output`
to export the reviewed images as optimized JPEGs to both local public folders.
The saved `collections/zzzzzz-petits-motifs-dec-2026.json` extension is reapplied
by future catalog syncs. Generation uses the built-in image tool; this script
only exports already reviewed assets and retains the full PNG originals.

## Responsive image delivery

After adding or replacing website images, run `python3 scripts/optimize_site_images.py`
from the repository root (requires Pillow). It creates WebP sizes from 160 to
1280 pixels in both apps' `public/media/v1/` folders and generates
`content/image-manifest.json`. Approved source files stay intact; product zoom
loads the original only when opened. Transparency and image composition are
preserved. Logos use lossless WebP.

`responsiveImage()` supplies `srcset`, display sizes and intrinsic dimensions for
catalog cards, product pages, portraits, logos and decorative drawings. URLs
include a source content hash and use immutable caching. If encoding settings
change, increment the media directory version in the generator and helper.
Commit the manifest and generated files together. The main build verifies the
source hashes and both public copies, catching stale or missing images before
deployment. Page components load on demand so other routes are not downloaded
on the first visit.

## Preference results

Each saved product choice identifies an illustration (`designId`), colour
(`color.id`) and garment (`garment.id`). `lib/vote-results.mjs` derives rankings
from existing ballots without modifying their storage. A ballot contributes
once per distinct illustration, colour and garment; liking two colours of the
same illustration does not count as two illustration supporters. Exact product
combination counts remain available separately.

Results show illustrations first, colours second, and garments third. Selecting
an illustration limits its colour and garment breakdown to choices with that
illustration. Its denominator is the number of people who liked that drawing.
Global rankings use all campaign participants; group views use only that group.
Multiple preferences are allowed, so percentages may sum to more than 100%.
The CSV export includes the three global rankings and each illustration's
colour/garment breakdown. Existing results authentication stays in place.
