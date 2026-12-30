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
  whatsapp: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.1c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.5.24.58.82 2 .89 2.14.07.15.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z"/></svg>`,
  instagram: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
  link: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`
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
  view: "home", // "home" | "videos" | "pictures"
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
  lightboxZoomed: false,

  cameraStream: null,
  facingMode: "user",

  lastBackPressAt: 0,
  suppressNextPop: false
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
  setTimeout(() => el.remove(), 2300);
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
  $("#topbarNav").hidden = isHome;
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

    const lb = $("#lightboxDialog");
    if (lb && lb.open) {
      lb.close();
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

    // If inside Videos or Pictures, Back returns cleanly to Front Page first
    if (state.view !== "home") {
      pauseActiveVideo();
      setView("home", false);
      window.history.pushState({ nmGuard: true }, "");
      return;
    }

    // On Front Page, require DOUBLE back gesture within 2.2s to leave the site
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

  $("#homePhotoCount").textContent = `${state.photos.length} Photos · Download & Share`;
  $("#homeVideoCount").textContent = `${state.videos.length} Performances · 144p–1440p`;

  if (state.videos.length > 0) {
    state.activeVideoId = state.videos[0].id;
  }

  renderVideoChips();
  renderVideos();
  applyPhotoFilters();
  handleDeepLink();
}

/* =========================================================
 * VIDEOS — IN-FRAME YOUTUBE DIAL (144p to 1440p)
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
    .map((c) => `<button class="chip ${c === state.videoCategory ? "active" : ""}" data-vcat="${c}">${c}</button>`)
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
        <button class="pl-row ${v.id === state.activeVideoId ? "active" : ""}" data-vid="${v.id}">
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
      <div class="yt-seek-wrap">
        <input id="ytSeek" class="yt-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Seek video" />
      </div>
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
      showToast("Video link add hone ke baad play hoga.");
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

  // Tap video area on mobile/desktop to show controls or toggle play
  vid.addEventListener("click", (e) => {
    e.stopPropagation();
    if (stage.classList.contains("settings-open")) {
      stage.classList.remove("settings-open");
      return;
    }
    togglePlay();
  });

  centerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });
  playBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });

  muteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    vid.muted = !vid.muted;
    muteBtn.innerHTML = vid.muted ? ICONS.mute : ICONS.volume;
    showControlsBriefly();
  });

  seek.addEventListener("input", () => {
    if (vid.duration) {
      vid.currentTime = (Number(seek.value) / 100) * vid.duration;
    }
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

    // If multi-res sources are mapped for this quality, switch smoothly at current time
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
 * PICTURES GALLERY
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
    label.textContent = `${list.length} Matching Pictures`;
    $("#faceBanner").classList.add("show");
    $("#faceBannerText").textContent = `${list.length} pictures aapke face se match hui`;
  } else {
    label.textContent = `${list.length} Pictures`;
    $("#faceBanner").classList.remove("show");
  }

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state">${state.faceMatches ? "Koi matching picture nahi mili. Dubara clear selfie le kar try karein." : "Koi picture nahi mili."}</div>`;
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
        ${match ? `<span class="match-tag">${match.confidence}% Match</span>` : ""}
      </button>
      <div class="photo-actions">
        <button class="p-dl" data-action="download" data-index="${i}" title="Download Original" type="button">
          ${ICONS.download}<span>Download</span>
        </button>
        <button class="p-share wa" data-action="wa" data-index="${i}" title="Share on WhatsApp" aria-label="WhatsApp" type="button">
          ${ICONS.whatsapp}
        </button>
        <button class="p-share ig" data-action="ig" data-index="${i}" title="Share on Instagram" aria-label="Instagram" type="button">
          ${ICONS.instagram}
        </button>
        <button class="p-share" data-action="copy" data-index="${i}" title="Copy Link" aria-label="Copy Link" type="button">
          ${ICONS.link}
        </button>
      </div>
    `;
    frag.appendChild(card);
  }

  grid.appendChild(frag);
  state.renderedCount = end;

  const remaining = state.filteredPhotos.length - state.renderedCount;
  $("#loadMoreSentinel").textContent = remaining > 0 ? "Neeche scroll karein aur pictures ke liye..." : "";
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
 * LIGHTBOX
 * ========================================================= */
function openLightbox(index) {
  if (index < 0 || index >= state.filteredPhotos.length) return;
  state.lightboxIndex = index;
  state.lightboxZoomed = false;
  updateLightboxContent();
  const dlg = $("#lightboxDialog");
  if (!dlg.open) {
    window.history.pushState({ nmLightbox: true }, "");
    dlg.showModal();
  }
}

function updateLightboxContent() {
  const p = state.filteredPhotos[state.lightboxIndex];
  if (!p) return;

  const img = $("#lbImage");
  img.classList.remove("zoomed");
  state.lightboxZoomed = false;
  img.src = p.thumb;

  if (p.originalUrl) {
    const hi = new Image();
    hi.onload = () => {
      if (state.filteredPhotos[state.lightboxIndex]?.id === p.id) {
        img.src = p.originalUrl;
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
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("No camera");
    }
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
      status.textContent = "Face index abhi ready nahi hai (pehle scripts/build_face_index.py run karein).";
      return;
    }

    await ensureFaceEngine((msg) => {
      status.textContent = msg;
    });
    status.textContent = "Aapki pictures dhundh rahe hain...";

    const descriptor = await detectSelfieDescriptor(mediaEl);
    if (!descriptor) {
      status.textContent = "Face clear nahi dikha. Thodi roshni me sidha dekh kar dubara try karein.";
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

function escapeAttr(str = "") {
  return escapeHtml(str);
}

/* =========================================================
 * EVENT WIRING
 * ========================================================= */
function bindEvents() {
  initTheme();
  initDoubleBackGuard();

  // Front page tiles & topbar nav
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

  // Video Share
  $("#videoShareWa")?.addEventListener("click", () => {
    const v = state.videos.find((x) => x.id === state.activeVideoId);
    if (v) shareWhatsApp(v.title, buildVideoShareUrl(v.id), showToast);
  });
  $("#videoShareCopy")?.addEventListener("click", () => {
    const v = state.videos.find((x) => x.id === state.activeVideoId);
    if (v) copyToClipboard(buildVideoShareUrl(v.id), showToast);
  });

  // Photo grid clicks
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
    const url = buildPhotoShareUrl(p.id);
    const act = actionBtn.dataset.action;
    if (act === "download") downloadOriginalPhoto(p, showToast);
    else if (act === "wa") shareWhatsApp("Annual Function 2026 Picture", url, showToast);
    else if (act === "ig") shareInstagram(p, url, showToast);
    else if (act === "copy") copyToClipboard(url, showToast);
  });

  $("#clearFaceFilter")?.addEventListener("click", () => {
    state.faceMatches = null;
    applyPhotoFilters();
  });

  // Camera Modal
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

  // Lightbox
  $("#lbClose")?.addEventListener("click", closeLightbox);
  $("#lbPrev")?.addEventListener("click", () => stepLightbox(-1));
  $("#lbNext")?.addEventListener("click", () => stepLightbox(1));
  $("#lbImage")?.addEventListener("click", () => {
    state.lightboxZoomed = !state.lightboxZoomed;
    $("#lbImage").classList.toggle("zoomed", state.lightboxZoomed);
  });
  $("#lbDownload")?.addEventListener("click", () => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) downloadOriginalPhoto(p, showToast);
  });
  $("#lbWa")?.addEventListener("click", () => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) shareWhatsApp("Annual Function 2026 Picture", buildPhotoShareUrl(p.id), showToast);
  });
  $("#lbIg")?.addEventListener("click", () => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) shareInstagram(p, buildPhotoShareUrl(p.id), showToast);
  });
  $("#lbCopy")?.addEventListener("click", () => {
    const p = state.filteredPhotos[state.lightboxIndex];
    if (p) copyToClipboard(buildPhotoShareUrl(p.id), showToast);
  });

  let touchStartX = 0;
  $("#lbStage")?.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  $("#lbStage")?.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(dx) > 55) stepLightbox(dx < 0 ? 1 : -1);
  }, { passive: true });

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
