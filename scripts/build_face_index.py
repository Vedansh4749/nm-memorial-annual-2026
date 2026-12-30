"""
Build assets/data/face-index.json strictly READ-ONLY from the photos folder.
Allows the website's bottom-right Camera ("Find Me") button to match a student's
selfie against all 942 photos 100% locally in the browser in milliseconds!

Requirements (install once):
    pip install face_recognition pillow numpy

Usage:
    python scripts/build_face_index.py
"""
import json
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PHOTOS_JSON = PROJECT_ROOT / "assets" / "data" / "photos.json"
OUT_JSON = PROJECT_ROOT / "assets" / "data" / "face-index.json"
DEFAULT_THUMBS_DIR = PROJECT_ROOT / "assets" / "thumbs"


def main():
    try:
        import face_recognition
    except ImportError:
        print("ERROR: face_recognition not installed.")
        print("Install it with:  pip install face_recognition pillow numpy")
        sys.exit(1)

    if not PHOTOS_JSON.exists():
        print(f"ERROR: {PHOTOS_JSON} not found. Run scripts/generate_assets.ps1 first.")
        sys.exit(1)

    photos = json.loads(PHOTOS_JSON.read_text(encoding="utf-8-sig"))
    items = []
    total = len(photos)
    total_faces = 0

    for i, p in enumerate(photos, 1):
        img_path = PROJECT_ROOT / p["thumb"]
        if not img_path.exists():
            continue

        try:
            image = face_recognition.load_image_file(str(img_path))
            locations = face_recognition.face_locations(image, model="hog")
            if locations:
                encodings = face_recognition.face_encodings(image, locations)
                # Round floats to 4 decimals to keep JSON compact (~1-2 MB total!)
                compact = [[round(float(x), 4) for x in enc] for enc in encodings]
                items.append({
                    "photoId": p["id"],
                    "filename": p["filename"],
                    "descriptors": compact
                })
                total_faces += len(compact)
        except Exception as exc:
            print(f"  Skipped {p['filename']}: {exc}")

        if i % 25 == 0 or i == total:
            print(f"Scanned {i}/{total} photos ({total_faces} faces indexed)")

    payload = {
        "version": 1,
        "count": len(items),
        "totalFaces": total_faces,
        "items": items
    }
    OUT_JSON.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    size_mb = OUT_JSON.stat().st_size / (1024 * 1024)
    print(f"DONE! Saved {OUT_JSON} ({size_mb:.2f} MB, {total_faces} faces across {len(items)} photos)")


if __name__ == "__main__":
    main()
