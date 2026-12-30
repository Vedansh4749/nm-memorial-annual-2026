/**
 * Direct sharing helpers for WhatsApp, Instagram, Web Share API, and Copy Link.
 */
import { SITE_CONFIG } from "./config.js";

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
    toastFn?.("Link copied to clipboard!");
    return true;
  } catch {
    toastFn?.("Could not copy link. Please copy manually.");
    return false;
  }
}

export function shareWhatsApp(title, url, toastFn) {
  const msg = `${title}\n${SITE_CONFIG.schoolName} — ${SITE_CONFIG.eventTitle}\n${url}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
  toastFn?.("Opening WhatsApp share...");
}

/**
 * Instagram does not provide a direct web URL intent for prefilled photo posting,
 * so on mobile we use native Web Share API (with actual image file when possible)
 * so Instagram appears straight in the share sheet, and on desktop we copy the link
 * and open Instagram cleanly as a fallback.
 */
export async function shareInstagram(photo, url, toastFn) {
  const text = `${SITE_CONFIG.schoolName} — ${SITE_CONFIG.eventTitle} (${photo.filename})\n${url}`;

  if (navigator.share) {
    try {
      const imageUrl = photo.originalUrl || photo.thumb;
      let files = undefined;
      if (navigator.canShare && imageUrl && !imageUrl.startsWith("file:")) {
        try {
          const resp = await fetch(imageUrl, { mode: "cors" });
          if (resp.ok) {
            const blob = await resp.blob();
            const file = new File([blob], photo.filename || "nm-school-2026.jpg", { type: blob.type || "image/jpeg" });
            if (navigator.canShare({ files: [file] })) {
              files = [file];
            }
          }
        } catch {
          // Cross-origin or offline — fall back to sharing URL/text
        }
      }
      await navigator.share(files ? { title: photo.filename, text, files } : { title: photo.filename, text, url });
      toastFn?.("Shared!");
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  await copyToClipboard(url, null);
  toastFn?.("Link copied! Paste it in Instagram Story/DM.");
  window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
}

export async function downloadOriginalPhoto(photo, toastFn) {
  const targetUrl = photo.downloadUrl || photo.originalUrl || photo.thumb;
  const filename = photo.filename || `${photo.id}.jpg`;

  if (!photo.downloadUrl && !photo.originalUrl) {
    toastFn?.("Downloading preview thumbnail (link Google Drive for full-size original).");
  } else {
    toastFn?.(`Downloading ${filename}...`);
  }

  // Try CORS blob download first so cross-origin raw URLs save directly instead of opening a tab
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
      return;
    }
  } catch {
    // Fall back to direct anchor link (e.g. Google Drive or non-CORS host)
  }

  // Fallback for non-CORS external hosts
  const a = document.createElement("a");
  a.href = targetUrl;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
