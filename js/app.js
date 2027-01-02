import { SITE_CONFIG } from "./config.js";
import {
  buildPhotoShareUrl,
  buildVideoShareUrl,
  copyToClipboard,
  shareWhatsApp,
  shareInstagram,
  downloadOriginalPhoto
} from "./share.js";
import {
  ensureFaceEngine,
  loadFaceIndex,
  detectSelfieDescriptor,
  matchAgainstIndex
} from "./face-match.js";

const ICONS = {
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.12-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
  volume: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  mute: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  fullscreen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`,
  download: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  share: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`
};

const QUALITY_LEVELS = [
  { id: "auto", label: "Auto", tag: "Best" },
  { id: "1440", label: "1440p", tag: "2K" },
  { id: "1080", label: "1080p", tag: "HD" },
  { id: "720", label: "720p", tag: "HD" },
  { id: "480", label: "480p", tag: "" },
  { id: "360", label: "360p", tag: "" },
  { id: "240", label: "240p", tag: "" },
  { id: "144", label: "144p", tag: "Low" }
];

const state = {
  view: "home",
  search: "",
  videoCategory: "All",
  videos: [],
  activeVideoId: null,
  selectedQuality: "auto",

  photos: [],
  filteredPhotos: [],
  renderedCount: 0,
  faceMatches: null,

  lightboxIndex: -1,
  activeSharePhoto: null,
  iosCachedSave: null, // { file, blobUrl, targetUrl, filename }

  cameraStream: null,
  facingMode: "user",

  scrollYBeforeModal: 0,
  lastBackPressAt: 0,
  suppressNextPop: false
};

// Lightbox image-only zoom/pan state (never zooms the background!)
const zoom = {
  scale: 1,
  tx: 0,
  ty: 0,
  pinchStartDist: 0,
  pinchStartScale: 1,
  panStartX: 0,
  panStartY: 0,
  panOriginX: 0,
  panOriginY: 0,
  swipeStartX: 0,
  swipeStartY: 0,
  isPanning: false,
  isSwiping: false,
  lastTapAt: 0
};

let loadObserver = null;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function showToast(message) {
  const container = $("#toastContainer");
  if (!container) return;
  container.innerHTML = "";
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function lockBodyScroll() {
  if (document.body.classList.contains("modal-open")) return;
  state.scrollYBeforeModal = window.scrollY || 0;
  document.body.style.top = `-${state.scrollYBeforeModal}px`;
  document.body.classList.add("modal-open");
}

function unlockBodyScroll() {
  if (!document.body.classList.contains("modal-open")) return;
  document.body.classList.remove("modal-open");
  document.body.style.top = "";
  window.scrollTo(0, state.scrollYBeforeModal);
}

/* =========================================================
 * NAVIGATION & DOUBLE-BACK EXIT GUARD
 * ========================================================= */
function setView(viewName, pushHistory = true) {
  state.view = viewName;

  $$(".view").forEach((el) => {
    el.classList.toggle("active", el.id === `view-${viewName}`);
  });

  const isHome = viewName === "home";
  $("#topbarNavDesktop").hidden = isHome;
  $("#topbarNavMobile").hidden = isHome;
  $("#searchWrap").hidden = isHome;

  $$(".mini-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.go === viewName);
  });

  const fab = $("#cameraFab");
  if (fab) fab.classList.toggle("visible", viewName === "pictures");

  if (viewName === "pictures" && state.renderedCount === 0 && state.filteredPhotos.length > 0) {
    renderNextPhotoBatch();
  }

  if (pushHistory && !isHome) {
    window.history.pushState({ nmView: viewName }, "");
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

function initDoubleBackGuard() {
  if (!window.history.state || !window.history.state.nmGuard) {
    window.history.replaceState({ nmBase: true }, "");
    window.history.pushState({ nmGuard: true }, "");
  }

  window.addEventListener("popstate", () => {
    if (state.suppressNextPop) {
      state.suppressNextPop = false;
      return;
    }

    const shareDlg = $("#shareSheet");
    if (shareDlg && shareDlg.open) {
      shareDlg.close();
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    const iosDlg = $("#iosSaveDialog");
    if (iosDlg && iosDlg.open) {
      iosDlg.close();
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    const lb = $("#lightboxDialog");
    if (lb && lb.open) {
      lb.close();
      unlockBodyScroll();
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    const fm = $("#faceModal");
    if (fm && fm.open) {
      stopCamera();
      fm.close();
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    if (state.view !== "home") {
      pauseActiveVideo();
      setView("home", false);
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    const now = Date.now();
    if (now - state.lastBackPressAt < 2200) {
      state.suppressNextPop = true;
      window.history.back();
      return;
    }

    state.lastBackPressAt = now;
    window.history.pushState({ nmGuard: true }, "");
    showToast("Bahar jaane ke liye dubara Back dabayein");
  });
}

/* =========================================================
 * THEME (Light & Dark)
 * ========================================================= */
function initTheme() {
  const saved = localStorage.getItem("nm2026_theme") || "light";
  document.documentElement.dataset.theme = saved;
  updateThemeMeta();
  $("#themeToggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("nm2026_theme", next);
    updateThemeMeta();
  });
}

function updateThemeMeta() {
  const btn = $("#themeToggle");
  const isLight = document.documentElement.dataset.theme === "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isLight ? "#f8fafc" : "#0b0f17");
  if (!btn) return;
  btn.innerHTML = isLight
    ? `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
    : `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
}

/* =========================================================
 * DATA LOADING
 * ========================================================= */
async function loadData() {
  try {
    const [vRes, pRes] = await Promise.all([
      fetch(SITE_CONFIG.videosJson, { cache: "no-cache" }),
      fetch(SITE_CONFIG.photosJson, { cache: "no-cache" })
    ]);
    if (vRes.ok) state.videos = await vRes.json();
    if (pRes.ok) state.photos = await pRes.json();
  } catch (err) {
    console.warn("Could not load manifests:", err);
  }

  const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  if (isLocalhost) {
    state.photos = state.photos.map((p) => {
      if (!p.originalUrl && p.filename) {
        const localUrl = `/local-media/P/${encodeURIComponent(p.filename)}`;
        return { ...p, originalUrl: localUrl, downloadUrl: localUrl };
      }
      return p;
    });
    state.videos = state.videos.map((v) => {
      if (!v.youtubeId && (!v.sources || v.sources.length === 0) && v.filename) {
        const localVidUrl = v.featured
          ? `/local-media/${encodeURIComponent(v.filename)}`
          : `/local-media/FINAL%20DANCE/${encodeURIComponent(v.filename)}`;
        return { ...v, driveUrl: localVidUrl, sources: [{ label: "Auto", url: localVidUrl }] };
      }
      return v;
    });
  }

  $("#homePhotoCount").textContent = `${state.photos.length} Photos · Original Quality`;
  $("#homeVideoCount").textContent = `${state.videos.length} Stage Performances`;

  if (state.videos.length > 0) {
    state.activeVideoId = state.videos[0].id;
  }

  renderVideoChips();
  renderVideos();
  applyPhotoFilters();
  handleDeepLink();
}

/* =========================================================
 * VIDEOS
 * ========================================================= */
function pauseActiveVideo() {
  const vid = $("#activeHtmlVideo");
  if (vid && !vid.paused) vid.pause();
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getFilteredVideos() {
  const q = state.search.trim().toLowerCase();
  return state.videos.filter((v) => {
    const matchCat = state.videoCategory === "All" || v.category === state.videoCategory;
    const matchQ = !q || v.title.toLowerCase().includes(q) || v.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });
}

function renderVideoChips() {
  const cats = ["All", ...new Set(state.videos.map((v) => v.category))];
  const wrap = $("#videoChips");
  if (!wrap) return;
  wrap.innerHTML = cats
    .map((c) => `<button class="chip ${c === state.videoCategory ? "active" : ""}" data-vcat="${c}" type="button">${c}</button>`)
    .join("");
  wrap.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.videoCategory = btn.dataset.vcat;
      renderVideoChips();
      renderVideos();
    });
  });
}

function renderVideos() {
  const filtered = getFilteredVideos();
  const current = state.videos.find((v) => v.id === state.activeVideoId) || filtered[0] || state.videos[0];
  if (current) {
    state.activeVideoId = current.id;
    renderActivePlayer(current);
  }

  const pl = $("#playlistList");
  if (!pl) return;
  if (!filtered.length) {
    pl.innerHTML = `<div class="empty-state">Koi video nahi mila.</div>`;
    return;
  }

  pl.innerHTML = filtered
    .map((v, i) => {
      const thumbHtml = v.youtubeId
        ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(v.youtubeId)}/mqdefault.jpg" alt="" loading="lazy">`
        : `<span>${v.featured ? "FULL" : String(i + 1).padStart(2, "0")}</span>`;
      return `
        <button class="pl-row ${v.id === state.activeVideoId ? "active" : ""}" data-vid="${v.id}" type="button">
          <div class="pl-thumb">${thumbHtml}</div>
          <div>
            <div class="pl-title">${escapeHtml(v.title)}</div>
            <div class="pl-sub">${escapeHtml(v.category)}</div>
          </div>
        </button>`;
    })
    .join("");

  pl.querySelectorAll(".pl-row").forEach((btn) => {
    btn.addEventListener("click", () => selectVideo(btn.dataset.vid, true));
  });
}

function selectVideo(videoId, scrollToPlayer = false) {
  state.activeVideoId = videoId;
  renderVideos();
  if (scrollToPlayer) {
    $(".player-box")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function renderActivePlayer(video) {
  const stage = $("#videoStage");
  const dlBtn = $("#videoDownloadBtn");
  $("#videoMainTitle").textContent = video.title;
  $("#videoCatBadge").textContent = video.category;

  if (video.driveUrl) {
    dlBtn.href = video.driveUrl;
    dlBtn.style.display = "inline-flex";
  } else {
    dlBtn.style.display = "none";
  }

  if (video.youtubeId) {
    const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtubeId)}?rel=0&modestbranding=1`;
    stage.className = "video-stage";
    stage.innerHTML = `<iframe src="${src}" title="${escapeAttr(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
    return;
  }

  const srcUrl = video.sources?.[0]?.url || "";
  const activeLabel = QUALITY_LEVELS.find((q) => q.id === state.selectedQuality)?.label || "Auto";

  stage.className = "video-stage paused";
  stage.innerHTML = `
    <video id="activeHtmlVideo" playsinline preload="metadata" ${srcUrl ? `src="${escapeAttr(srcUrl)}"` : ""}></video>
    <button id="ytCenterBtn" class="yt-center-btn" type="button" aria-label="Play or Pause">${ICONS.play}</button>

    <div id="ytQualityDial" class="yt-quality-dial" role="menu" aria-label="Video Quality">
      <div class="yt-dial-title">Quality</div>
      ${QUALITY_LEVELS.map((q) => `
        <button class="yt-q-opt ${q.id === state.selectedQuality ? "active" : ""}" data-q="${q.id}" type="button">
          <span>${q.label}</span>
          ${q.tag ? `<span class="yt-q-tag">${q.tag}</span>` : ""}
        </button>
      `).join("")}
    </div>

    <div class="yt-controls">
      <input id="ytSeek" class="yt-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek video" />
      <div class="yt-bar-row">
        <div class="yt-left">
          <button id="ytPlayBtn" class="yt-icon-btn" type="button" aria-label="Play/Pause">${ICONS.play}</button>
          <button id="ytMuteBtn" class="yt-icon-btn" type="button" aria-label="Mute/Unmute">${ICONS.volume}</button>
          <span id="ytTime" class="yt-time">0:00 / 0:00</span>
        </div>
        <div class="yt-right">
          <button id="ytGearBtn" class="yt-gear-btn" type="button" aria-label="Video quality">
            ${ICONS.gear}
            <span id="ytGearLabel">${activeLabel}</span>
          </button>
          <button id="ytFsBtn" class="yt-icon-btn" type="button" aria-label="Fullscreen">${ICONS.fullscreen}</button>
        </div>
      </div>
    </div>
  `;

  wireInFramePlayer(stage, video);
}

function wireInFramePlayer(stage, video) {
  const vid = $("#activeHtmlVideo");
  const playBtn = $("#ytPlayBtn");
  const centerBtn = $("#ytCenterBtn");
  const muteBtn = $("#ytMuteBtn");
  const seek = $("#ytSeek");
  const timeEl = $("#ytTime");
  const gearBtn = $("#ytGearBtn");
  const gearLabel = $("#ytGearLabel");
  const fsBtn = $("#ytFsBtn");
  let hideTimer = null;

  const showControlsBriefly = () => {
    stage.classList.add("controls-open");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!vid.paused && !stage.classList.contains("settings-open")) {
        stage.classList.remove("controls-open");
      }
    }, 2600);
  };

  const togglePlay = () => {
    if (!vid.src) {
      showToast("Video jald upload hoga!");
      return;
    }
    if (vid.paused) vid.play().catch(() => {});
    else vid.pause();
    showControlsBriefly();
  };

  const syncPlayState = () => {
    const paused = vid.paused;
    stage.classList.toggle("paused", paused);
    playBtn.innerHTML = paused ? ICONS.play : ICONS.pause;
    centerBtn.innerHTML = paused ? ICONS.play : ICONS.pause;
  };

  vid.addEventListener("play", syncPlayState);
  vid.addEventListener("pause", syncPlayState);
  vid.addEventListener("loadedmetadata", () => {
    timeEl.textContent = `0:00 / ${formatTime(vid.duration)}`;
  });
  vid.addEventListener("timeupdate", () => {
    if (vid.duration) {
      seek.value = String((vid.currentTime / vid.duration) * 100);
      timeEl.textContent = `${formatTime(vid.currentTime)} / ${formatTime(vid.duration)}`;
    }
  });

  vid.addEventListener("click", (e) => {
    e.stopPropagation();
    if (stage.classList.contains("settings-open")) {
      stage.classList.remove("settings-open");
      return;
    }
    togglePlay();
  });
  centerBtn.addEventListener("click", (e) => { e.stopPropagation(); togglePlay(); });
  playBtn.addEventListener("click", (e) => { e.stopPropagation(); togglePlay(); });
  muteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    vid.muted = !vid.muted;
    muteBtn.innerHTML = vid.muted ? ICONS.mute : ICONS.volume;
    showControlsBriefly();
  });
  seek.addEventListener("input", () => {
    if (vid.duration) vid.currentTime = (Number(seek.value) / 100) * vid.duration;
    showControlsBriefly();
  });
  gearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    stage.classList.toggle("settings-open");
    showControlsBriefly();
  });

  $("#ytQualityDial").addEventListener("click", (e) => {
    const opt = e.target.closest(".yt-q-opt");
    if (!opt) return;
    e.stopPropagation();
    const qId = opt.dataset.q;
    state.selectedQuality = qId;
    const qObj = QUALITY_LEVELS.find((x) => x.id === qId);
    gearLabel.textContent = qObj ? qObj.label : qId;
    $$("#ytQualityDial .yt-q-opt").forEach((b) => b.classList.toggle("active", b.dataset.q === qId));
    stage.classList.remove("settings-open");

    const matched = video.sources?.find((s) => s.label.toLowerCase().includes(qId));
    if (matched && matched.url !== vid.src) {
      const t = vid.currentTime;
      const wasPlaying = !vid.paused;
      vid.src = matched.url;
      vid.currentTime = t;
      if (wasPlaying) vid.play().catch(() => {});
    }
    showToast(`Quality: ${qObj ? qObj.label : qId}`);
  });

  fsBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
    }
  });
}

/* =========================================================
 * PICTURES GALLERY (Clean 2-Button Cards)
 * ========================================================= */
function applyPhotoFilters() {
  const q = state.search.trim().toLowerCase();
  let list = state.photos.filter((p) => {
    if (!q) return true;
    return p.filename.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });

  if (state.faceMatches) {
    list = list
      .filter((p) => state.faceMatches.has(p.id))
      .sort((a, b) => state.faceMatches.get(a.id).distance - state.faceMatches.get(b.id).distance);
  }

  state.filteredPhotos = list;
  state.renderedCount = 0;

  const grid = $("#photoGrid");
  grid.innerHTML = "";

  const label = $("#photoCountLabel");
  if (state.faceMatches) {
    label.textContent = `${list.length} Matches`;
    $("#faceBanner").classList.add("show");
    $("#faceBannerText").textContent = `${list.length} pictures match hui`;
  } else {
    label.textContent = `${list.length} Pictures`;
    $("#faceBanner").classList.remove("show");
  }

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state">${state.faceMatches ? "Koi matching picture nahi mili." : "Koi picture nahi mili."}</div>`;
    $("#loadMoreSentinel").textContent = "";
    return;
  }

  renderNextPhotoBatch();
  setupLoadMoreObserver();
}

function renderNextPhotoBatch() {
  const grid = $("#photoGrid");
  const start = state.renderedCount;
  const end = Math.min(start + SITE_CONFIG.photosPerBatch, state.filteredPhotos.length);
  if (start >= end) {
    $("#loadMoreSentinel").textContent = "";
    return;
  }

  const frag = document.createDocumentFragment();
  for (let i = start; i < end; i++) {
    const p = state.filteredPhotos[i];
    const match = state.faceMatches?.get(p.id);
    const card = document.createElement("article");
    card.className = "photo-card";
    card.innerHTML = `
      <button class="photo-thumb-btn" data-index="${i}" aria-label="Open picture" type="button">
        <img src="${escapeAttr(p.thumb)}" alt="Annual Function Picture" loading="lazy" decoding="async" width="${p.thumbWidth || 480}" height="${p.thumbHeight || 320}">
        ${match ? `<span class="match-tag">${match.confidence}%</span>` : ""}
      </button>
      <div class="photo-actions">
        <button class="p-dl" data-action="download" data-index="${i}" title="Download Original" type="button">
          ${ICONS.download}<span>Download</span>
        </button>
        <button class="p-share-trigger" data-action="share" data-index="${i}" title="Share Picture" aria-label="Share" type="button">
          ${ICONS.share}
        </button>
      </div>
    `;
    frag.appendChild(card);
  }

  grid.appendChild(frag);
  state.renderedCount = end;

  const remaining = state.filteredPhotos.length - state.renderedCount;
  $("#loadMoreSentinel").textContent = remaining > 0 ? "Neeche scroll karein..." : "";
}

function setupLoadMoreObserver() {
  if (loadObserver) loadObserver.disconnect();
  const sentinel = $("#loadMoreSentinel");
  if (!sentinel) return;
  loadObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting) && state.view === "pictures") {
        renderNextPhotoBatch();
      }
    },
    { rootMargin: "600px" }
  );
  loadObserver.observe(sentinel);
}

/* =========================================================
 * SHARE SHEET & IPHONE SAVE SHEET
 * ========================================================= */
function openShareSheet(photo) {
  if (!photo) return;
  state.activeSharePhoto = photo;
  const dlg = $("#shareSheet");
  if (!dlg.open) dlg.showModal();
}

function openIOSSaveSheet(payload) {
  state.iosCachedSave = payload;
  const preview = $("#iosSavePreview");
  const openLink = $("#iosOpenOriginal");
  const saveBtn = $("#iosSaveBtn");

  preview.src = payload.blobUrl || payload.targetUrl;
  openLink.href = payload.targetUrl;
  saveBtn.style.display = payload.file && navigator.canShare && navigator.canShare({ files: [payload.file] }) ? "inline-flex" : "none";

  const dlg = $("#iosSaveDialog");
  if (!dlg.open) dlg.showModal();
}

function closeIOSSaveSheet() {
  const dlg = $("#iosSaveDialog");
  if (dlg.open) dlg.close();
  if (state.iosCachedSave?.blobUrl) {
    const oldUrl = state.iosCachedSave.blobUrl;
    setTimeout(() => URL.revokeObjectURL(oldUrl), 30000);
  }
  state.iosCachedSave = null;
}

async function triggerDownload(photo, btnEl) {
  if (!photo) return;
  if (btnEl) btnEl.disabled = true;
  try {
    await downloadOriginalPhoto(photo, showToast, openIOSSaveSheet);
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

/* =========================================================
 * LIGHTBOX WITH IMAGE-ONLY PINCH-ZOOM, PAN, DOUBLE-TAP & SWIPE
 * ========================================================= */
function applyZoomTransform(animate = false) {
  const img = $("#lbImage");
  if (!img) return;
  img.style.transition = animate ? "transform 0.22s cubic-bezier(0.22,1,0.36,1)" : "none";
  img.style.transform = `translate3d(${zoom.tx}px, ${zoom.ty}px, 0) scale(${zoom.scale})`;
  const resetBtn = $("#lbZoomReset");
  if (resetBtn) resetBtn.hidden = zoom.scale <= 1.04;
}

function clampPan() {
  const stage = $("#lbStage");
  const img = $("#lbImage");
  if (!stage || !img) return;
  const maxX = Math.max(0, (img.clientWidth * zoom.scale - stage.clientWidth) / 2 + 40);
  const maxY = Math.max(0, (img.clientHeight * zoom.scale - stage.clientHeight) / 2 + 40);
  zoom.tx = Math.max(-maxX, Math.min(maxX, zoom.tx));
  zoom.ty = Math.max(-maxY, Math.min(maxY, zoom.ty));
}

function resetZoom(animate = true) {
  zoom.scale = 1;
  zoom.tx = 0;
  zoom.ty = 0;
  applyZoomTransform(animate);
}

function openLightbox(index) {
  if (index < 0 || index >= state.filteredPhotos.length) return;
  state.lightboxIndex = index;
  resetZoom(false);
  updateLightboxContent();
  lockBodyScroll();
  const dlg = $("#lightboxDialog");
  if (!dlg.open) {
    window.history.pushState({ nmLightbox: true }, "");
    dlg.showModal();
  }
  const hint = $("#lbHint");
  if (hint) {
    hint.classList.remove("hidden");
    setTimeout(() => hint.classList.add("hidden"), 2400);
  }
}

function updateLightboxContent() {
  const p = state.filteredPhotos[state.lightboxIndex];
  if (!p) return;

  resetZoom(false);
  const img = $("#lbImage");
  const badge = $("#lbQualityBadge");
  img.src = p.thumb;
  badge.textContent = p.originalUrl ? "Loading HD..." : "Preview";
  badge.classList.remove("hd");

  if (p.originalUrl) {
    const reqId = p.id;
    const hi = new Image();
    hi.onload = () => {
      if (state.filteredPhotos[state.lightboxIndex]?.id === reqId) {
        img.src = p.originalUrl;
        badge.textContent = "Original HD";
        badge.classList.add("hd");
      }
    };
    hi.onerror = () => {
      if (state.filteredPhotos[state.lightboxIndex]?.id === reqId) {
        badge.textContent = "Preview";
      }
    };
    hi.src = p.originalUrl;
  }

  $("#lbCounter").textContent = `${state.lightboxIndex + 1} / ${state.filteredPhotos.length}`;
}

function closeLightbox() {
  const dlg = $("#lightboxDialog");
  if (dlg.open) {
    dlg.close();
    unlockBodyScroll();
    if (window.history.state?.nmLightbox) {
      state.suppressNextPop = true;
      window.history.back();
    }
  }
}

function stepLightbox(delta) {
  const len = state.filteredPhotos.length;
  if (!len) return;
  state.lightboxIndex = (state.lightboxIndex + delta + len) % len;
  updateLightboxContent();
}

function getTouchDistance(t1, t2) {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

function initLightboxGestures() {
  const dlg = $("#lightboxDialog");
  const stage = $("#lbStage");
  if (!dlg || !stage) return;

  // Block Safari's proprietary viewport pinch-zoom inside the lightbox
  ["gesturestart", "gesturechange", "gestureend"].forEach((evtName) => {
    dlg.addEventListener(evtName, (e) => {
      e.preventDefault();
    }, { passive: false });
  });

  stage.addEventListener("touchstart", (e) => {
    if (e.target.closest("button")) return;
    if (e.touches.length === 2) {
      zoom.pinchStartDist = getTouchDistance(e.touches[0], e.touches[1]);
      zoom.pinchStartScale = zoom.scale;
      zoom.isPanning = false;
      zoom.isSwiping = false;
      e.preventDefault();
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      if (zoom.scale > 1.05) {
        zoom.isPanning = true;
        zoom.isSwiping = false;
        zoom.panStartX = t.clientX;
        zoom.panStartY = t.clientY;
        zoom.panOriginX = zoom.tx;
        zoom.panOriginY = zoom.ty;
      } else {
        zoom.isSwiping = true;
        zoom.isPanning = false;
        zoom.swipeStartX = t.clientX;
        zoom.swipeStartY = t.clientY;
      }
    }
  }, { passive: false });

  stage.addEventListener("touchmove", (e) => {
    // Always prevent background viewport pinch-zoom or scroll inside stage!
    if (e.touches.length >= 2) {
      e.preventDefault();
      if (zoom.pinchStartDist > 0) {
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const nextScale = zoom.pinchStartScale * (dist / zoom.pinchStartDist);
        zoom.scale = Math.max(1, Math.min(4, nextScale));
        if (zoom.scale <= 1.02) {
          zoom.tx = 0;
          zoom.ty = 0;
        } else {
          clampPan();
        }
        applyZoomTransform(false);
      }
      return;
    }

    if (e.touches.length === 1 && zoom.isPanning && zoom.scale > 1.05) {
      e.preventDefault();
      const t = e.touches[0];
      zoom.tx = zoom.panOriginX + (t.clientX - zoom.panStartX);
      zoom.ty = zoom.panOriginY + (t.clientY - zoom.panStartY);
      clampPan();
      applyZoomTransform(false);
    } else if (e.touches.length === 1 && zoom.isSwiping) {
      // Prevent rubber-band scroll behind lightbox while swiping horizontally
      const t = e.touches[0];
      if (Math.abs(t.clientX - zoom.swipeStartX) > 10) {
        e.preventDefault();
      }
    }
  }, { passive: false });

  stage.addEventListener("touchend", (e) => {
    if (e.touches.length < 2) {
      zoom.pinchStartDist = 0;
      if (zoom.scale < 1.06) resetZoom(true);
    }

    if (e.touches.length === 0 && zoom.isSwiping) {
      zoom.isSwiping = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - zoom.swipeStartX;
      const dy = t.clientY - zoom.swipeStartY;

      // Horizontal swipe -> next/prev photo
      if (Math.abs(dx) > 55 && Math.abs(dy) < 80 && zoom.scale <= 1.05) {
        stepLightbox(dx < 0 ? 1 : -1);
        return;
      }

      // Quick tap -> double-tap to zoom ONLY the photo
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        const now = Date.now();
        if (now - zoom.lastTapAt < 280) {
          zoom.lastTapAt = 0;
          if (zoom.scale > 1.1) resetZoom(true);
          else {
            zoom.scale = 2.4;
            zoom.tx = 0;
            zoom.ty = 0;
            applyZoomTransform(true);
          }
        } else {
          zoom.lastTapAt = now;
        }
      }
    }
    if (e.touches.length === 0) zoom.isPanning = false;
  }, { passive: true });

  // Desktop double-click zoom
  $("#lbImage")?.addEventListener("dblclick", () => {
    if (zoom.scale > 1.1) resetZoom(true);
    else {
      zoom.scale = 2.3;
      zoom.tx = 0;
      zoom.ty = 0;
      applyZoomTransform(true);
    }
  });
}

/* =========================================================
 * CAMERA FACE MATCH
 * ========================================================= */
function openFaceModal() {
  const dlg = $("#faceModal");
  if (!dlg.open) {
    window.history.pushState({ nmCamera: true }, "");
    dlg.showModal();
  }
  startCamera();
}

function closeFaceModal() {
  stopCamera();
  const dlg = $("#faceModal");
  if (dlg.open) {
    dlg.close();
    if (window.history.state?.nmCamera) {
      state.suppressNextPop = true;
      window.history.back();
    }
  }
}

async function startCamera() {
  const video = $("#cameraVideo");
  const placeholder = $("#cameraPlaceholder");
  const snapCanvas = $("#snapCanvas");
  snapCanvas.style.display = "none";
  video.style.display = "block";
  video.classList.toggle("mirrored", state.facingMode === "user");

  stopCamera();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("No camera");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: state.facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    state.cameraStream = stream;
    video.srcObject = stream;
    placeholder.style.display = "none";
    $("#fmStatus").textContent = "Circle me face rakhein aur Take Photo dabayein.";
  } catch {
    video.style.display = "none";
    placeholder.style.display = "flex";
    $("#fmStatus").textContent = "Neeche 'Choose Photo' se apni selfie select karein.";
  }
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((t) => t.stop());
    state.cameraStream = null;
  }
}

async function runFaceMatchFromElement(mediaEl) {
  const status = $("#fmStatus");
  try {
    const faceIndex = await loadFaceIndex();
    if (!faceIndex) {
      status.textContent = "Face index abhi ready nahi hai.";
      return;
    }
    await ensureFaceEngine((msg) => { status.textContent = msg; });
    status.textContent = "Aapki pictures dhundh rahe hain...";
    const descriptor = await detectSelfieDescriptor(mediaEl);
    if (!descriptor) {
      status.textContent = "Face clear nahi dikha. Thodi roshni me dubara try karein.";
      return;
    }
    const matches = matchAgainstIndex(descriptor, faceIndex, 0.56);
    const map = new Map();
    matches.forEach((m) => map.set(m.photoId, m));
    state.faceMatches = map;

    setView("pictures");
    applyPhotoFilters();
    closeFaceModal();
    showToast(`${matches.length} pictures mili!`);
  } catch {
    status.textContent = "Internet check karke dubara try karein.";
  }
}

async function handleCaptureClick() {
  const video = $("#cameraVideo");
  const snapCanvas = $("#snapCanvas");
  if (!state.cameraStream || !video.videoWidth) {
    showToast("Pehle camera on karein ya Choose Photo se photo lein.");
    return;
  }
  snapCanvas.width = video.videoWidth;
  snapCanvas.height = video.videoHeight;
  const ctx = snapCanvas.getContext("2d");
  if (state.facingMode === "user") {
    ctx.translate(snapCanvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0);
  snapCanvas.style.display = "block";
  video.style.display = "none";
  await runFaceMatchFromElement(snapCanvas);
}

/* =========================================================
 * DEEP LINKS
 * ========================================================= */
function handleDeepLink() {
  const hash = window.location.hash;
  if (!hash) return;
  const params = new URLSearchParams(hash.slice(1));
  const photoId = params.get("photo");
  const videoId = params.get("video");
  if (photoId) {
    setView("pictures");
    const idx = state.filteredPhotos.findIndex((p) => p.id === photoId);
    if (idx >= 0) openLightbox(idx);
  } else if (videoId) {
    setView("videos");
    if (state.videos.some((v) => v.id === videoId)) selectVideo(videoId, true);
  }
}

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function escapeAttr(str = "") { return escapeHtml(str); }

/* =========================================================
 * EVENT WIRING
 * ========================================================= */
function bindEvents() {
  initTheme();
  initDoubleBackGuard();
  initLightboxGestures();

  // Front page tiles & navigation
  $("#goPicturesTile")?.addEventListener("click", () => setView("pictures"));
  $("#goVideosTile")?.addEventListener("click", () => setView("videos"));
  $("#brandHomeBtn")?.addEventListener("click", () => {
    pauseActiveVideo();
    setView("home");
  });
  $$(".mini-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.go !== "videos") pauseActiveVideo();
      setView(btn.dataset.go);
    });
  });

  // Search sync
  let searchTimer;
  const onSearchInput = (val) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = val;
      if ($("#globalSearch") && $("#globalSearch").value !== val) $("#globalSearch").value = val;
      if ($("#mobileSearch") && $("#mobileSearch").value !== val) $("#mobileSearch").value = val;
      renderVideos();
      applyPhotoFilters();
    }, 150);
  };
  $("#globalSearch")?.addEventListener("input", (e) => onSearchInput(e.target.value));
  $("#mobileSearch")?.addEventListener("input", (e) => onSearchInput(e.target.value));

  // Video share
  $("#videoShareWa")?.addEventListener("click", () => {
    const v = state.videos.find((x) => x.id === state.activeVideoId);
    if (v) shareWhatsApp(v.title, buildVideoShareUrl(v.id), showToast);
  });
  $("#videoShareCopy")?.addEventListener("click", () => {
    const v = state.videos.find((x) => x.id === state.activeVideoId);
    if (v) copyToClipboard(buildVideoShareUrl(v.id), showToast);
  });

  // Photo grid delegation
  $("#photoGrid")?.addEventListener("click", (e) => {
    const thumbBtn = e.target.closest(".photo-thumb-btn");
    if (thumbBtn) {
      openLightbox(Number(thumbBtn.dataset.index));
      return;
    }
    const actionBtn = e.target.closest("[data-action]");
    if (!actionBtn) return;
    const p = state.filteredPhotos[Number(actionBtn.dataset.index)];
    if (!p) return;
    if (actionBtn.dataset.action === "download") triggerDownload(p, actionBtn);
    else if (actionBtn.dataset.action === "share") openShareSheet(p);
  });

  // Share Sheet actions
  $("#closeShareSheet")?.addEventListener("click", () => $("#shareSheet").close());
  $("#shareSheet")?.addEventListener("click", (e) => {
    if (e.target === $("#shareSheet")) $("#shareSheet").close();
  });
  $("#sheetWa")?.addEventListener("click", () => {
    const p = state.activeSharePhoto;
    if (p) shareWhatsApp("Annual Function 2026 Picture", buildPhotoShareUrl(p.id), showToast);
    $("#shareSheet").close();
  });
  $("#sheetIg")?.addEventListener("click", () => {
    const p = state.activeSharePhoto;
    if (p) shareInstagram(p, buildPhotoShareUrl(p.id), showToast);
    $("#shareSheet").close();
  });
  $("#sheetCopy")?.addEventListener("click", () => {
    const p = state.activeSharePhoto;
    if (p) copyToClipboard(buildPhotoShareUrl(p.id), showToast);
    $("#shareSheet").close();
  });

  // iPhone Save Sheet actions (fresh synchronous gesture!)
  $("#closeIosSave")?.addEventListener("click", closeIOSSaveSheet);
  $("#iosSaveDialog")?.addEventListener("click", (e) => {
    if (e.target === $("#iosSaveDialog")) closeIOSSaveSheet();
  });
  $("#iosSaveBtn")?.addEventListener("click", async () => {
    const cached = state.iosCachedSave;
    if (!cached?.file || !navigator.share) return;
    try {
      await navigator.share({ files: [cached.file], title: cached.filename });
      closeIOSSaveSheet();
    } catch (err) {
      if (err && err.name !== "AbortError") {
        showToast("Photo par ungli dabaye rakhein aur 'Add to Photos' dabayein.");
      }
    }
  });

  $("#clearFaceFilter")?.addEventListener("click", () => {
    state.faceMatches = null;
    applyPhotoFilters();
  });

  // Camera modal
  $("#cameraFab")?.addEventListener("click", openFaceModal);
  $("#closeFaceModal")?.addEventListener("click", closeFaceModal);
  $("#captureSelfieBtn")?.addEventListener("click", handleCaptureClick);
  $("#flipCameraBtn")?.addEventListener("click", () => {
    state.facingMode = state.facingMode === "user" ? "environment" : "user";
    startCamera();
  });
  $("#selfieUploadInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = async () => {
      const snapCanvas = $("#snapCanvas");
      snapCanvas.width = img.naturalWidth;
      snapCanvas.height = img.naturalHeight;
      snapCanvas.getContext("2d").drawImage(img, 0, 0);
      snapCanvas.style.display = "block";
      $("#cameraVideo").style.display = "none";
      $("#cameraPlaceholder").style.display = "none";
      await runFaceMatchFromElement(snapCanvas);
    };
    img.src = URL.createObjectURL(file);
  });

  // Lightbox buttons
  $("#lbClose")?.addEventListener("click", closeLightbox);
  $("#lbPrev")?.addEventListener("click", () => stepLightbox(-1));
  $("#lbNext")?.addEventListener("click", () => stepLightbox(1));
  $("#lbZoomReset")?.addEventListener("click", () => resetZoom(true));
  $("#lbDownload")?.addEventListener("click", (e) => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) triggerDownload(p, e.currentTarget);
  });
  $("#lbShareOpen")?.addEventListener("click", () => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) openShareSheet(p);
  });

  window.addEventListener("keydown", (e) => {
    const dlg = $("#lightboxDialog");
    if (dlg.open) {
      if (e.key === "ArrowLeft") stepLightbox(-1);
      else if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "Escape") closeLightbox();
    }
  });
}

bindEvents();
loadData();
