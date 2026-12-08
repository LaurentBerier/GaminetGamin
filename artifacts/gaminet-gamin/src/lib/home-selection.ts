import { groupProducts, type CatalogItem } from "../../../gaminet-gamin-vote/app/components/catalog/grouping.ts";

const clothing = new Set(["tshirt", "longsleeve", "crewneck", "hoodie", "t-shirt", "long-sleeve-shirt", "crewneck-sweatshirt"]);
const headwear = new Set(["cap", "casquette", "bucket-hat", "beanie"]);

function displayPriority(garmentId: string) {
  return clothing.has(garmentId) ? 0 : headwear.has(garmentId) ? 1 : 2;
}

export function selectHomeProducts(items: readonly CatalogItem[], random = Math.random) {
  const active = items.filter((item) => item.active);
  const arrivals = active.filter((item) => item.specialCollectionId === "nouveautes-v4" || item.specialCollectionId === "autocollants");
  const products = groupProducts(arrivals.length ? arrivals : active);
  for (let index = products.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [products[index], products[swapIndex]] = [products[swapIndex], products[index]];
  }
  // Choose clothing before deduplicating: a sticker must not displace its shirt.
  products.sort((left, right) => displayPriority(left.garmentId) - displayPriority(right.garmentId));
  const seenDesigns = new Set<string>();
  const selection = products.filter((product) => {
    if (seenDesigns.has(product.designId)) return false;
    seenDesigns.add(product.designId);
    return true;
  }).map((product) => product.variants[0]);
  return { heroItems: selection.slice(0, 4), collectionItems: selection.slice(4, 10) };
}
