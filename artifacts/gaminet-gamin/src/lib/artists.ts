import type { ArtistProfile } from "../types/artist";
import type { Product } from "../types/product";
import {
  groupProducts,
  type CatalogItem,
  type ProductGroup,
} from "../../../gaminet-gamin-vote/app/components/catalog/grouping.ts";

export interface ArtistEntry extends ArtistProfile {
  products: Product[];
  /** Complete collection: all garments and all active colour variants of each drawing. */
  collection: ProductGroup[];
}

/** A compact preview must never limit the artist's actual collection. */
export function getArtistPreviews(collection: readonly ProductGroup[]): ProductGroup[] {
  const drawings = new Set<string>();
  return collection.filter((product) => {
    if (drawings.size >= 4 || drawings.has(product.designId)) return false;
    drawings.add(product.designId);
    return true;
  });
}

export function buildArtistEntries(
  profiles: readonly ArtistProfile[],
  products: readonly Product[],
  catalogItems: readonly CatalogItem[],
): ArtistEntry[] {
  const artists = new Map<string, ArtistEntry>(
    profiles.map((profile) => [profile.id, { ...profile, products: [], collection: [] }]),
  );

  for (const product of products) {
    const artist = product.artiste;
    const existing = artists.get(artist.id);
    if (existing) {
      // Keep the public profile authoritative while filling older missing details.
      existing.age ??= artist.age;
      existing.bio ??= artist.bio;
      existing.products.push(product);
    } else if (artist.age !== undefined) {
      artists.set(artist.id, { ...artist, products: [product], collection: [] });
    }
  }

  const collection = groupProducts(catalogItems);
  for (const artist of artists.values()) {
    const drawings = new Set(artist.designIds ?? []);
    // Attribution follows the drawing, including every garment and colour variant.
    artist.collection = collection.filter((product) => drawings.has(product.designId));
  }

  return [...artists.values()];
}
