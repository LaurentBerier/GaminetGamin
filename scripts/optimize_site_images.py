#!/usr/bin/env python3
"""Create responsive delivery copies. Never overwrite the approved source images.

Run with Python 3 and Pillow (the same dependency as the catalog exporters).
"""
import hashlib
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
MAIN = ROOT / "artifacts/gaminet-gamin"
VOTE = ROOT / "artifacts/gaminet-gamin-vote"
PUBLIC = MAIN / "public"
OUTPUTS = [PUBLIC, VOTE / "public"]
WIDTHS = [160, 320, 640, 960, 1280]
VERSION = "v1"
MANIFEST = VOTE / "content/image-manifest.json"
IMAGE_PATH = re.compile(r"/[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g)")


def sources():
    paths = set()
    documents = [VOTE / "content/catalog.json", *sorted((MAIN / "src/data").glob("*.json"))]
    documents += [p for base in [MAIN / "src", VOTE / "app/components"] for p in base.rglob("*.tsx")]
    for document in documents:
        paths.update(IMAGE_PATH.findall(document.read_text()))
    return sorted(path for path in paths if (PUBLIC / path.lstrip("/")).is_file())


def optimize(source):
    path = PUBLIC / source.lstrip("/")
    original = path.read_bytes()
    digest = hashlib.sha256(original).hexdigest()[:16]
    with Image.open(path) as opened:
        image = ImageOps.exif_transpose(opened)
        # Keep the existing colour profile and alpha; only resize and encode.
        image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
        width, height = image.size
        limit = 640 if source.startswith(("/artistes/", "/designs/", "/brand/")) else 1280
        maximum = min(width, limit)
        widths = sorted({size for size in WIDTHS if size < maximum} | {maximum})
        sizes = {}
        for size in widths:
            relative = Path("media") / VERSION / f"{digest}-{size}.webp"
            destination = PUBLIC / relative
            if not destination.exists():
                destination.parent.mkdir(parents=True, exist_ok=True)
                resized = image.resize((size, max(1, round(height * size / width))), Image.Resampling.LANCZOS)
                options = {"quality": 84, "method": 6, "icc_profile": opened.info.get("icc_profile", b"")}
                if source.startswith("/brand/"):
                    options["lossless"] = True
                resized.save(destination, "WEBP", **options)
            data = destination.read_bytes()
            for public in OUTPUTS[1:]:
                target = public / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.exists() or target.read_bytes() != data:
                    target.write_bytes(data)
            sizes[size] = len(data)
    return source, [digest, width, height, maximum], {"original": len(original), "variants": sizes}


def main():
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(optimize, sources()))
    manifest = {source: entry for source, entry, _ in results}
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n")
    report = {source: stats for source, _, stats in results}
    report_path = ROOT / "tmp/site-image-optimization.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"images": len(results), "originalBytes": sum(s["original"] for _, _, s in results),
                      "largestWebpBytes": sum(s["variants"][max(s["variants"])] for _, _, s in results),
                      "report": str(report_path)}))


if __name__ == "__main__":
    main()
