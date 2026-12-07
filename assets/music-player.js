/* Pemutar musik melayang: lagu otomatis, piringan berputar di pojok kanan atas.
   Daftar lagu ada di assets/music/tracks.json (src & cover relatif ke folder music/). */
(function () {
  "use strict";
  var scriptSrc = (document.currentScript && document.currentScript.src) || location.href;
  var BASE = window.__MP_BASE || scriptSrc.replace(/[^\/]*$/, "");
  var MUSIC = BASE + "music/";
  var FALLBACK = [{ title: "About You", artist: "The 1975", src: "about-you.mp3", cover: "about-you.jpg" }];
  var tracks = FALLBACK, cur = 0, shuffle = false, shown = 0, PAGE = 60, filtered = [];
  var audio = new Audio(); audio.preload = "auto";
  var unlocked = false, userPaused = false, missing = false;

  var css = [
    ".mp-root,.mp-root *{box-sizing:border-box}",
    ".mp-root{--mp-bg:#0c0d0e;--mp-fg:#f4f5f6;--mp-mute:rgba(244,245,246,.62);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--mp-fg)}",
    ".mp-disc{position:fixed;z-index:2147483000;top:calc(env(safe-area-inset-top,0px) + 74px);right:max(14px,env(safe-area-inset-right,0px));width:54px;height:54px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.85);background:#000 center/cover no-repeat;box-shadow:0 0 16px 5px rgba(59,130,246,.7),0 0 38px 12px rgba(34,211,238,.38);cursor:pointer;animation:mp-spin 8s linear infinite,mp-glow 2.4s ease-in-out infinite}",
        ".mp-disc::after{content:'';position:absolute;left:50%;top:50%;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:#0c0d0e;border:2px solid rgba(255,255,255,.85)}",
    ".mp-disc:focus-visible,.mp-btn:focus-visible,.mp-item:focus-visible,.mp-search:focus-visible{outline:2px solid #22d3ee;outline-offset:2px}",
    "@keyframes mp-spin{to{transform:rotate(360deg)}}",
    "@keyframes mp-glow{0%,100%{box-shadow:0 0 14px 4px rgba(59,130,246,.55),0 0 32px 10px rgba(34,211,238,.28)}50%{box-shadow:0 0 22px 8px rgba(59,130,246,.9),0 0 52px 18px rgba(34,211,238,.5)}}",
    ".mp-card{position:fixed;z-index:2147483001;left:50%;top:calc(env(safe-area-inset-top,0px) + 138px);width:min(calc(100vw - 32px),392px);max-height:calc(100dvh - 152px - env(safe-area-inset-top,0px));overflow:hidden;border-radius:30px;background:var(--mp-bg);box-shadow:0 18px 50px rgba(0,0,0,.6);transform:translate(-50%,-24px) scale(.96);opacity:0;pointer-events:none;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s}",
    ".mp-card.mp-open{transform:translate(-50%,0) scale(1);opacity:1;pointer-events:auto}",
    ".mp-bgimg{position:absolute;inset:-30px;background:center/cover no-repeat;filter:grayscale(1) blur(14px) brightness(.55);transform:scale(1.15)}",
    ".mp-inner{position:relative;padding:18px 20px 16px;display:flex;flex-direction:column;gap:14px;max-height:calc(100dvh - 152px - env(safe-area-inset-top,0px));overflow-y:auto}",
    ".mp-src{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mp-mute)}",
    ".mp-src svg{width:18px;height:18px;flex:none}",
    ".mp-x{margin-left:auto}",
    ".mp-title{font-size:25px;font-weight:700;line-height:1.15;margin:0;overflow-wrap:anywhere}",
    ".mp-artist{font-size:15px;color:var(--mp-mute);margin:3px 0 0;font-weight:600}",
    ".mp-note{font-size:12px;color:#fca5a5;margin:0}",
    ".mp-bar{display:flex;flex-direction:column;gap:4px}",
    ".mp-range{width:100%;height:22px;margin:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer;--p:0%}",
    ".mp-range::-webkit-slider-runnable-track{height:8px;border-radius:8px;background:linear-gradient(to right,#f4f5f6 var(--p),rgba(255,255,255,.28) var(--p))}",
    ".mp-range::-moz-range-track{height:8px;border-radius:8px;background:rgba(255,255,255,.28)}",
    ".mp-range::-moz-range-progress{height:8px;border-radius:8px;background:#f4f5f6}",
    ".mp-range::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#f4f5f6;border:0;box-shadow:0 1px 6px rgba(0,0,0,.5)}",
    ".mp-range::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#f4f5f6;border:0}",
    ".mp-time{display:flex;justify-content:space-between;font-size:13px;color:var(--mp-mute);font-variant-numeric:tabular-nums}",
    ".mp-ctrl{display:flex;align-items:center;justify-content:space-between;padding:0 6px}",
    ".mp-btn{width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:var(--mp-fg);display:grid;place-items:center;cursor:pointer;padding:0}",
    ".mp-btn svg{width:26px;height:26px;fill:currentColor}",
    ".mp-btn.mp-sm svg{width:22px;height:22px}",
    ".mp-btn[aria-pressed=true]{color:#22d3ee}",
    ".mp-btn.mp-main{background:#f4f5f6;color:#0c0d0e;width:52px;height:52px}",
    ".mp-btn:hover{background:rgba(255,255,255,.12)}.mp-btn.mp-main:hover{background:#fff}",
    ".mp-list{display:none;flex-direction:column;gap:8px;min-height:0;border-top:1px solid rgba(255,255,255,.14);padding-top:12px}",
    ".mp-list.mp-show{display:flex}",
    ".mp-search{width:100%;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:var(--mp-fg);padding:0 12px;font:inherit;font-size:14px}",
    ".mp-items{overflow-y:auto;max-height:min(38dvh,300px);margin:0;padding:0;list-style:none;overscroll-behavior:contain}",
    ".mp-item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:transparent;color:var(--mp-fg);padding:8px;border-radius:12px;cursor:pointer;font:inherit}",
    ".mp-item:hover{background:rgba(255,255,255,.1)}.mp-item[aria-current=true]{background:rgba(34,211,238,.16)}",
    ".mp-item img{width:40px;height:40px;border-radius:8px;object-fit:cover;flex:none;background:#222}",
    ".mp-item span{display:block;min-width:0}.mp-item b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-item i{display:block;font-style:normal;font-size:12px;color:var(--mp-mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".mp-count{font-size:12px;color:var(--mp-mute)}",
    "@media (prefers-reduced-motion:reduce){.mp-card{transition:none}}"
  ].join("\n");

  var I = {
    note: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/></svg>',
    shuf: '<svg viewBox="0 0 24 24"><path d="M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2.05 2.05L4 18.6 5.4 20l12.55-12.55L20 9.5V4zm.35 10.8-1.4 1.4 2.1 2.1L14.5 20H20v-5.5l-2.05 2.05z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6zM16 6v12h2V6z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6zm8-14v14h4V5z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M3 6h13v2H3zm0 5h13v2H3zm0 5h9v2H3zm14-5.5V19a3 3 0 1 0 2 2.8V9l3-1V5.5z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z"/></svg>'
  };

  function fmt(s) { if (!isFinite(s)) return "00:00"; s = Math.floor(s); var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r; }
  function url(f) { return /^(https?:|data:|\/)/.test(f) ? f : MUSIC + f; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  var root, disc, card, bgimg, titleEl, artistEl, noteEl, range, tCur, tDur, bPlay, bShuf, listBox, searchEl, itemsEl, countEl, hideTimer;

  function build() {
    var st = el("style"); st.textContent = css; document.head.appendChild(st);
    root = el("div", "mp-root");
    disc = el("button", "mp-disc"); disc.type = "button"; disc.setAttribute("aria-label", "Buka pemutar musik");
    card = el("section", "mp-card"); card.setAttribute("aria-label", "Pemutar musik");
    bgimg = el("div", "mp-bgimg");
    var inner = el("div", "mp-inner");
    var src = el("div", "mp-src", I.note + "<span>Sedang diputar</span>");
    var bx = el("button", "mp-btn mp-sm mp-x", I.close); bx.type = "button"; bx.setAttribute("aria-label", "Tutup pemutar"); src.appendChild(bx);
    var info = el("div"); titleEl = el("h2", "mp-title"); artistEl = el("p", "mp-artist"); noteEl = el("p", "mp-note"); noteEl.hidden = true;
    info.append(titleEl, artistEl, noteEl);
    range = el("input", "mp-range"); range.type = "range"; range.min = 0; range.max = 1000; range.value = 0; range.id = "mp-seek"; range.setAttribute("aria-label", "Posisi lagu");
    tCur = el("span", null, "00:00"); tDur = el("span", null, "00:00");
    var time = el("div", "mp-time"); time.append(tCur, tDur);
    var bar = el("div", "mp-bar"); bar.append(range, time);
    var ctrl = el("div", "mp-ctrl");
    bShuf = el("button", "mp-btn mp-sm", I.shuf); bShuf.type = "button"; bShuf.setAttribute("aria-label", "Acak"); bShuf.setAttribute("aria-pressed", "false");
    var bPrev = el("button", "mp-btn", I.prev); bPrev.type = "button"; bPrev.setAttribute("aria-label", "Sebelumnya");
    bPlay = el("button", "mp-btn mp-main", I.play); bPlay.type = "button"; bPlay.setAttribute("aria-label", "Putar");
    var bNext = el("button", "mp-btn", I.next); bNext.type = "button"; bNext.setAttribute("aria-label", "Berikutnya");
    var bList = el("button", "mp-btn mp-sm", I.list); bList.type = "button"; bList.setAttribute("aria-label", "Pilih lagu");
    ctrl.append(bShuf, bPrev, bPlay, bNext, bList);
    listBox = el("div", "mp-list");
    searchEl = el("input", "mp-search"); searchEl.type = "search"; searchEl.id = "mp-search"; searchEl.placeholder = "Cari judul atau artis"; searchEl.setAttribute("aria-label", "Cari lagu");
    countEl = el("div", "mp-count"); itemsEl = el("ul", "mp-items");
    listBox.append(searchEl, countEl, itemsEl);
    inner.append(src, info, bar, ctrl, listBox);
    card.append(bgimg, inner);
    root.append(disc, card); document.body.appendChild(root);

    disc.addEventListener("click", function () { card.classList.contains("mp-open") ? closeCard() : openCard(true); });
    bx.addEventListener("click", closeCard);
    bPlay.addEventListener("click", function () { if (audio.paused) { userPaused = false; play(); } else { userPaused = true; audio.pause(); } });
    bPrev.addEventListener("click", function () { if (audio.currentTime > 4) audio.currentTime = 0; else step(-1); });
    bNext.addEventListener("click", function () { step(1); });
    bShuf.addEventListener("click", function () { shuffle = !shuffle; bShuf.setAttribute("aria-pressed", String(shuffle)); });
    bList.addEventListener("click", function () { listBox.classList.toggle("mp-show"); clearTimeout(hideTimer); });
    searchEl.addEventListener("input", renderList);
    itemsEl.addEventListener("scroll", function () { if (itemsEl.scrollTop + itemsEl.clientHeight > itemsEl.scrollHeight - 40) more(); });
    itemsEl.addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) { userPaused = false; load(+b.dataset.i, true); } });
    range.addEventListener("input", function () { if (isFinite(audio.duration)) audio.currentTime = audio.duration * range.value / 1000; paint(); });
    card.addEventListener("pointerdown", function () { clearTimeout(hideTimer); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCard(); });
    document.addEventListener("pointerdown", function (e) { if (card.classList.contains("mp-open") && !root.contains(e.target)) closeCard(); }, true);
  }

  function openCard(keep) { card.classList.add("mp-open"); disc.setAttribute("aria-expanded", "true"); clearTimeout(hideTimer); if (!keep) hideTimer = setTimeout(closeCard, 6500); }
  function closeCard() { card.classList.remove("mp-open"); disc.setAttribute("aria-expanded", "false"); listBox.classList.remove("mp-show"); }

  function paint() {
    var d = audio.duration, c = audio.currentTime || 0;
    if (isFinite(d) && d > 0) { range.value = Math.round(c / d * 1000); range.style.setProperty("--p", (c / d * 100) + "%"); }
    else { range.value = 0; range.style.setProperty("--p", "0%"); }
    tCur.textContent = fmt(c); tDur.textContent = fmt(d);
  }
  function state() {
    var on = !audio.paused;
    disc.classList.toggle("mp-on", on);
    bPlay.innerHTML = on ? I.pause : I.play; bPlay.setAttribute("aria-label", on ? "Jeda" : "Putar");
  }
  function play() {
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* diblokir browser: tunggu sentuhan pertama */ });
  }
  function load(i, auto) {
    cur = (i + tracks.length) % tracks.length; var t = tracks[cur];
    missing = false; noteEl.hidden = true;
    audio.src = url(t.src);
    var cv = t.cover ? "url('" + url(t.cover) + "')" : "none";
    disc.style.backgroundImage = cv; bgimg.style.backgroundImage = cv;
    titleEl.textContent = t.title; artistEl.textContent = t.artist || "";
    disc.setAttribute("aria-label", "Pemutar musik: " + t.title);
    range.value = 0; paint(); markCurrent();
    if (auto) play();
  }
  function step(d) {
    if (tracks.length < 2) { audio.currentTime = 0; if (!userPaused) play(); return; }
    var n = shuffle ? Math.floor(Math.random() * tracks.length) : cur + d;
    load(n, !userPaused);
  }
  function markCurrent() {
    var cs = itemsEl.querySelectorAll("button[data-i]");
    for (var k = 0; k < cs.length; k++) cs[k].setAttribute("aria-current", String(+cs[k].dataset.i === cur));
  }
  function more() {
    var end = Math.min(filtered.length, shown + PAGE), h = "";
    for (var k = shown; k < end; k++) {
      var i = filtered[k], t = tracks[i];
      h += '<li><button type="button" class="mp-item" data-i="' + i + '" aria-current="' + (i === cur) + '">' +
        (t.cover ? '<img alt="" loading="lazy" src="' + esc(url(t.cover)) + '">' : '<img alt="" src="">') +
        "<span><b>" + esc(t.title) + "</b><i>" + esc(t.artist || "") + "</i></span></button></li>";
    }
    itemsEl.insertAdjacentHTML("beforeend", h); shown = end;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function renderList() {
    var q = searchEl.value.trim().toLowerCase(); filtered = [];
    for (var i = 0; i < tracks.length; i++) { var t = tracks[i]; if (!q || (t.title + " " + (t.artist || "")).toLowerCase().indexOf(q) > -1) filtered.push(i); }
    itemsEl.innerHTML = ""; shown = 0; more(); itemsEl.scrollTop = 0;
    countEl.textContent = filtered.length + " lagu" + (q ? " ditemukan" : "");
  }

  function unlock() {
    if (unlocked) return; unlocked = true;
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.removeEventListener(ev, unlock, true); });
    if (audio.paused && !userPaused && !missing) play();
  }

  function start() {
    build();
    audio.addEventListener("timeupdate", paint);
    audio.addEventListener("loadedmetadata", paint);
    audio.addEventListener("play", state); audio.addEventListener("pause", state);
    audio.addEventListener("ended", function () { step(1); });
    audio.addEventListener("error", function () {
      missing = true; noteEl.hidden = false;
      noteEl.textContent = "File lagu belum ada. Taruh di assets/music/" + tracks[cur].src;
      state(); openCard(false);
    });
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, unlock, true); });
    load(0, false); state();
    if (window.__MP_TRACKS) { tracks = window.__MP_TRACKS; renderList(); load(0, true); openCard(false); return; }
    // Muat daftar lagu; kalau gagal pakai bawaan.
    fetch(MUSIC + "tracks.json").then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) { if (Array.isArray(j) && j.length) { tracks = j; } }).catch(function () {})
      .then(function () { renderList(); load(0, true); openCard(false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
