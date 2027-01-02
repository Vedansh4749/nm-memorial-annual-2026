/**
 * Direct sharing & reliable cross-platform original photo downloads
 * (including iPhone / iPad Safari support via synchronous cached Web Share Sheet).
 */
import { SITE_CONFIG } from "./config.js";

export function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function buildPhotoShareUrl(photoId) {
  return `${SITE_CONFIG.shareBaseUrl}#photo=${encodeURIComponent(photoId)}`;
}

export function buildVideoShareUrl(videoId) {
  return `${SITE_CONFIG.shareBaseUrl}#video=${encodeURIComponent(videoId)}`;
}

export async function copyToClipboard(text, toastFn) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toastFn?.("Link copied!");
    return true;
  } catch {
    toastFn?.("Link copy nahi ho paya. Please manually copy karein.");
    return false;
  }
}

export function shareWhatsApp(title, url, toastFn) {
  const msg = `${title}\n${SITE_CONFIG.schoolName} — ${SITE_CONFIG.eventTitle}\n${url}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  toastFn?.("WhatsApp open ho raha hai...");
}

export async function shareInstagram(photo, url, toastFn) {
  const text = `${SITE_CONFIG.schoolName} — ${SITE_CONFIG.eventTitle}\n${url}`;

  if (navigator.share) {
    try {
      const imageUrl = photo.originalUrl || photo.thumb;
      let files;
      if (navigator.canShare && imageUrl && !imageUrl.startsWith("file:")) {
        try {
          const resp = await fetch(imageUrl, { mode: "cors" });
          if (resp.ok) {
            const blob = await resp.blob();
            const file = new File([blob], photo.filename || "nm-school-2026.jpg", {
              type: blob.type || "image/jpeg"
            });
            if (navigator.canShare({ files: [file] })) {
              files = [file];
            }
          }
        } catch {
          // fall back to URL share
        }
      }
      await navigator.share(
        files
          ? { title: photo.filename, text, files }
          : { title: photo.filename, text, url }
      );
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  await copyToClipboard(url, null);
  toastFn?.("Link copied! Instagram me paste kar dein.");
  window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
}

/**
 * Reliable download for iPhone/iPad (iOS Safari), Android, and Desktop.
 * On iOS, Safari blocks async <a download> after fetch() loses the user gesture.
 * So we:
 *  1) Fetch the original full-size JPG as a Blob & File
 *  2) Try navigator.share({ files: [file] }) (shows native "Save Image" to Photos)
 *  3) If Safari says NotAllowedError (gesture expired during large download),
 *     call `onIOSFallback({ file, blobUrl, targetUrl, filename })` which opens a
 *     one-tap Save Sheet where tapping "Save to Photos" runs synchronously with a fresh gesture!
 */
export async function downloadOriginalPhoto(photo, toastFn, onIOSFallback) {
  const targetUrl = photo.downloadUrl || photo.originalUrl || photo.thumb;
  const filename = photo.filename || `${photo.id}.jpg`;

  if (isIOSDevice()) {
    toastFn?.("Original photo ready ho rahi hai...");
    try {
      const resp = await fetch(targetUrl, { mode: "cors" });
      if (!resp.ok) throw new Error("fetch failed");
      const blob = await resp.blob();
      const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
      const blobUrl = URL.createObjectURL(blob);

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
          return;
        } catch (shareErr) {
          if (shareErr && shareErr.name === "AbortError") {
            setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
            return;
          }
          // Gesture expired (NotAllowedError) or share rejected -> show fresh-tap sheet!
          if (onIOSFallback) {
            onIOSFallback({ file, blobUrl, targetUrl, filename });
            return;
          }
        }
      }

      if (onIOSFallback) {
        onIOSFallback({ file, blobUrl, targetUrl, filename });
        return;
      }
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    } catch {
      if (onIOSFallback) {
        onIOSFallback({ file: null, blobUrl: null, targetUrl, filename });
      } else {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
        toastFn?.("Photo open ho gayi — dabaye rakhein aur 'Save to Photos' dabayein.");
      }
      return;
    }
  }

  // Android & Desktop: direct CORS blob download (saves cleanly to Downloads folder)
  toastFn?.(`Downloading ${filename}...`);
  try {
    const resp = await fetch(targetUrl, { mode: "cors" });
    if (resp.ok) {
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      toastFn?.("Saved to Downloads!");
      return;
    }
  } catch {
    // Fallback for non-CORS hosts
  }

  const a = document.createElement("a");
  a.href = targetUrl;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
