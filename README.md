# N.M. Memorial H.S. School — Annual Function 2026

Official responsive photo & video gallery built for **N.M. Memorial H.S. School — Annual Function 2026**.

> **Zero original files were modified or moved.** Everything in `C:\Users\khali\Documents\nm school final` was read strictly in read-only mode.

## Features Included

- **YouTube-style Videos Tab**: Theater mode, Up Next playlist sidebar, category filters, search, playback speed, Picture-in-Picture, **resolution/quality selector** (Auto / 2160p / 1080p / 720p / 480p / 360p), WhatsApp & Copy Link sharing.
- **Fast Photos Gallery**: 942 lightweight low-quality thumbnails (~480px) lazy-loaded in smooth batches (60 FPS on phones & PCs).
- **Original Quality Lightbox**: Tap any photo to open the full-screen viewer with zoom, swipe navigation (mobile), arrow keys (PC), and automatic original-quality swap once hosted URLs are linked.
- **Direct Download & Share on Every Photo**:
  - **Download** original photo button directly under every card & inside the lightbox.
  - **WhatsApp** direct share button.
  - **Instagram** share button (native mobile Share Sheet with image file when supported, copy-link + Instagram fallback on desktop).
  - **Copy Link** deep link (`#photo=p-0001`).
- **Find My Photos (Camera Face Match)**: Floating **camera button** at the bottom-right of the Photos tab. Students snap a selfie (or upload one) and match against the event photos **100% locally in their browser** (selfie never leaves their phone!).
- **Dark / Light Theme**, smooth GPU animations, `prefers-reduced-motion` support, works cleanly on mobile & desktop.

## Why Original Videos & Photos Aren't Directly Inside GitHub

Your media folder contains:
- `FINAL DANCE`: **22 MP4 videos (~37.0 GB)**
- `NM FINAL.mp4`: **1 full film (~17.75 GB)**
- `P`: **942 JPG photos (~7.85 GB)**

GitHub limits individual files to **100 MB** and GitHub Pages sites to **1 GB**. So the smart, **100% free** setup is:
1. **GitHub Pages** hosts this website + the tiny thumbnails (`assets/thumbs/`).
2. **YouTube (Unlisted)** hosts the 23 videos — gives automatic **360p / 480p / 720p / 1080p / 4K** streaming with zero buffering and zero cost.
3. **Google Drive (Free 15 GB)** hosts the `P` folder for full-size original photo downloads.

## How to Run Locally Right Now

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start_preview.ps1
```
Then open **http://localhost:8080**.

## How to Connect YouTube Videos & Google Drive Photos

1. **Videos**: Upload each video as **Unlisted** on YouTube, then paste its ID (e.g. `dQw4w9WgXcQ`) into `youtubeId` in `assets/data/videos.json`.
   - Optionally add `driveUrl` if you want a direct full-file download button.
   - Or add `sources: [{ "label": "1080p", "url": "..." }, { "label": "720p", "url": "..." }]` for self-hosted multi-res MP4s.
2. **Photos**: Upload `C:\Users\khali\Documents\nm school final\P` to Google Drive, share the folder as *"Anyone with the link can view"*, and fill `originalUrl` and `downloadUrl` in `assets/data/photos.json`.
3. **Face Match Index** (optional, one-time):
   ```powershell
   pip install face_recognition pillow numpy
   python scripts/build_face_index.py
   ```
   This creates `assets/data/face-index.json` so the camera button finds matching photos instantly!

## How to Push to GitHub Pages

```powershell
git init
git add .
git commit -m "N.M. Memorial H.S. School Annual Function 2026 gallery"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/nm-memorial-annual-2026.git
git push -u origin main
```
Then in GitHub repo → **Settings → Pages → Deploy from branch (`main`, `/ (root)`)**.

> Note: Inside `FINAL DANCE`, both `12 circus.mp4` and `12 ye bhai jara dekh kar chalo cicus.mp4` are `886.1 MB` — double-check if one is a duplicate before uploading to YouTube.
