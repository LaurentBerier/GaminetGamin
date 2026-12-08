#!/usr/bin/env python3
"""Export reviewed V4 mockups and stickers without replacing existing vote IDs.

Only resize and encode finished images. The transparent artwork, original scans,
and generation prompts remain in Designs/Batch5_V4_output.
"""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

from PIL import Image
from collection_extensions import merge_extension
from sync_v3 import COLORS, PRODUCTS, digest, export_web, slug

SITE = Path(__file__).resolve().parents[1]
CONFIG = json.loads((SITE / "content/v4-designs.json").read_text())
PRODUCTS = {**PRODUCTS, "sticker": ("sticker", "Autocollant", "Sticker", 4.99)}
COLORS = {**COLORS,
          "green-accent": ("#29542c", "Blanc / vert forêt", "White / forest green"),
          "teal-accent": ("#10a6a2", "Blanc / turquoise", "White / teal")}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--designs-root", type=Path)
    args = parser.parse_args()
    root = args.designs_root or next((parent / "Designs" for parent in SITE.parents
                                     if (parent / "Designs" / CONFIG["sourceFolder"]).is_dir()), None)
    if not root:
        parser.error("Pass --designs-root with the Designs folder")
    source = root / CONFIG["sourceFolder"]
    public_roots = [SITE / "public", SITE.parent / "gaminet-gamin/public"]
    catalog_path = SITE / "content/catalog.json"
    catalog = json.loads(catalog_path.read_text())
    collections = {
        "nouveautes-v4": (4, "Nouveautés V4", "New in V4",
                          "Sept nouveaux dessins sur des chandails, sacs en toile et tasses.",
                          "Seven new drawings on shirts, tote bags, and mugs."),
        "autocollants": (6, "Autocollants (Stickers)", "Stickers",
                        "Six personnages à coller partout, avec une bordure blanche découpée autour du dessin.",
                        "Six characters to stick anywhere, with a white border cut around each drawing."),
    }
    items = {key: [] for key in collections}
    jobs = []
    # Validate all inputs before writing the catalog or any exports.
    for design in CONFIG["designs"]:
        stem = design["stem"]
        art = root / design["artwork"] if design.get("artwork") else source / "colored" / f"{stem}-v4.png"
        with Image.open(art) as image:
            if image.mode != "RGBA" or image.getchannel("A").getextrema() != (0, 255):
                raise ValueError(f"Expected transparent artwork: {art}")
        for product in design["products"]:
            kind = next(key for key in sorted(PRODUCTS, key=len, reverse=True) if product.startswith(key + "-"))
            color = product[len(kind) + 1:]
            if color not in COLORS:
                raise ValueError(f"Unknown color: {color}")
            # Versioned corrections keep approved originals intact on re-export.
            override = design.get("mockups", {}).get(product)
            mockup = root / override if override else source / "mockups" / f"{stem}-{product}-v4.png"
            with Image.open(mockup) as image:
                image.verify()
            jobs.append((design, art, product, kind, color, mockup))

    manifest = []
    exported_art = set()
    for design, art, product, kind, color, mockup in jobs:
        design_slug = slug(design["designId"])
        art_name = f"{design_slug}-{digest(art)[:10]}.webp"
        if art_name not in exported_art:
            for public in public_roots:
                if not (public / "designs" / art_name).exists():
                    export_web(art, public / "designs" / art_name, 1400, True)
            exported_art.add(art_name)
        item_id = f"{design_slug}-{product}"
        web_name = f"{item_id}-{digest(mockup)[:10]}.webp"
        for public in public_roots:
            if not (public / "catalog" / web_name).exists():
                export_web(mockup, public / "catalog" / web_name, 1100)
        collection = "autocollants" if kind == "sticker" else "nouveautes-v4"
        garment_id, fr, en, price = PRODUCTS[kind]
        color_hex, color_fr, color_en = COLORS[color]
        if kind == "sticker":
            color_fr, color_en = "Bordure blanche", "White border"
        elif kind == "tote" and color == "grey":
            color_fr, color_en = "Gris", "Grey"
        items[collection].append({
            "id": item_id, "designId": design["designId"], "title": design["title"],
            "sectionId": collection,
            "garment": {"id": garment_id, "label": {"fr": fr, "en": en}, "price": price},
            "color": {"id": "white-border" if kind == "sticker" else color, "hex": color_hex, "label": {"fr": color_fr, "en": color_en}},
            "themeId": design["theme"], "specialCollectionId": collection,
            "collectionRole": None, "image": f"/catalog/{web_name}",
            "artworkImage": f"/designs/{art_name}", "active": True,
            "source": {"collection": "v4", "file": mockup.name,
                       "checksum": digest(mockup), "artworkChecksum": digest(art)},
        })
        manifest.append({"id": item_id, "design_id": design["designId"], "title": design["title"],
                         "artwork": str(art.relative_to(root)), "mockup": mockup.name,
                         "collection": collection, "price_cad_proposal": price})

    for collection, (order, fr, en, description_fr, description_en) in collections.items():
        extension = {
            "collectionId": collection,
            "sections": [{"id": collection, "order": order, "label": {"fr": fr, "en": en},
                          "description": {"fr": description_fr, "en": description_en}}],
            "specialCollections": [{"id": collection, "label": {"fr": fr, "en": en},
                                    "kind": {"fr": "Nouvelle collection", "en": "New collection"},
                                    "description": {"fr": description_fr, "en": description_en}}],
            "items": items[collection],
        }
        catalog = merge_extension(catalog, extension)
        path = SITE / "content/collections" / ("v4.json" if collection == "nouveautes-v4" else "stickers.json")
        path.write_text(json.dumps(extension, ensure_ascii=False, indent=2) + "\n")
    ids = [item["id"] for item in catalog["items"]]
    if len(ids) != len(set(ids)):
        raise ValueError("Catalog vote IDs must remain unique")
    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")
    with (source / "manifest.csv").open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=manifest[0].keys())
        writer.writeheader()
        writer.writerows(manifest)
    print(f"Added {len(jobs)} variants across V4 and stickers; catalog contains {len(ids)} records.")


if __name__ == "__main__":
    main()
