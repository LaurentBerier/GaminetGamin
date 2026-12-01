import type { LocalizedText } from "./product";

/** Public profile only. Parent accounts and children's private names stay server-side. */
export interface ArtistProfile {
  id: string;
  /** Public artist name, chosen by the parent; never derived from a private name. */
  nom: string;
  age?: number;
  bio?: LocalizedText;
  photo?: string;
  photoCadrage?: { zoom: number; origine: string };
  /** Attributed drawing IDs. All garments and colours inherit the same artist. */
  designIds?: string[];
}
