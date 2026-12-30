/**
 * 100% Client-Side Face Matching ("Find My Photos")
 * Uses face-api.js loaded lazily ONLY when the user opens the camera modal.
 * Matches a selfie against precomputed 128-d descriptors in assets/data/face-index.json.
 * Zero server uploads — the selfie never leaves the student's device!
 */
import { SITE_CONFIG } from "./config.js";

const FACE_API_CDN = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/dist/face-api.js";
const MODEL_BASE_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model";

let faceApiLoaded = false;
let modelsLoaded = false;
let faceIndexCache = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load face matching engine."));
    document.head.appendChild(s);
  });
}

export async function ensureFaceEngine(onStatus) {
  if (!faceApiLoaded) {
    onStatus?.("Loading AI face scanner (one-time)...");
    await loadScript(FACE_API_CDN);
    faceApiLoaded = true;
  }
  if (!modelsLoaded) {
    onStatus?.("Loading compact face recognition models...");
    const fa = window.faceapi;
    await Promise.all([
      fa.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
      fa.nets.faceLandmark68Net.loadFromUri(MODEL_BASE_URL),
      fa.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL)
    ]);
    modelsLoaded = true;
  }
}

export async function loadFaceIndex() {
  if (faceIndexCache) return faceIndexCache;
  try {
    const res = await fetch(SITE_CONFIG.faceIndexJson, { cache: "no-cache" });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.items) || data.items.length === 0) return null;
    faceIndexCache = data;
    return data;
  } catch {
    return null;
  }
}

function euclideanDistance(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/**
 * Extract 128-d face descriptor from a <video>, <img>, or <canvas> element.
 */
export async function detectSelfieDescriptor(mediaEl) {
  const fa = window.faceapi;
  const opts = new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 });
  const detection = await fa
    .detectSingleFace(mediaEl, opts)
    .withFaceLandmarks()
    .withFaceDescriptor();
  if (!detection) return null;
  return Array.from(detection.descriptor);
}

/**
 * Compare selfie descriptor against face-index.json items.
 * Returns array of { photoId, distance, confidence } sorted best-first.
 */
export function matchAgainstIndex(selfieDescriptor, faceIndex, threshold = 0.56) {
  const bestByPhoto = new Map();

  for (const entry of faceIndex.items) {
    if (!entry.descriptors || !entry.descriptors.length) continue;
    let bestDist = Infinity;
    for (const desc of entry.descriptors) {
      const dist = euclideanDistance(selfieDescriptor, desc);
      if (dist < bestDist) bestDist = dist;
    }
    if (bestDist <= threshold) {
      const confidence = Math.max(1, Math.min(99, Math.round((1 - bestDist / 0.85) * 100)));
      const prev = bestByPhoto.get(entry.photoId);
      if (!prev || bestDist < prev.distance) {
        bestByPhoto.set(entry.photoId, { photoId: entry.photoId, distance: bestDist, confidence });
      }
    }
  }

  return Array.from(bestByPhoto.values()).sort((a, b) => a.distance - b.distance);
}
