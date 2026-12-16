"use strict";

(function () {
  const KEY = "stopwatch-state-v1";
  const lib = window.StopwatchLib;
  const sw = lib.createStopwatch();

  const timeEl = document.getElementById("time");
  const timeMain = document.getElementById("time-main");
  const timeFrac = document.getElementById("time-frac");
  const spoken = document.getElementById("spoken");
  const statusEl = document.getElementById("status");
  const statusText = document.getElementById("status-text");
  const lapsHead = document.getElementById("laps-head");
  const lapsEl = document.getElementById("laps");
  const emptyEl = document.getElementById("empty");
  const primary = document.getElementById("primary");
  const secondary = document.getElementById("secondary");

  let raf = 0;
  let lapsStamp = "";
  let wakeLock = null;
  let wakeLockWanted = false;

  try {
    const raw = localStorage.getItem(KEY);
    if (raw) sw.hydrate(JSON.parse(raw));
  } catch (e) {}

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(sw.snapshot()));
    } catch (e) {}
  }

  function statusLabel() {
    if (sw.isRunning()) return "Running";
    if (sw.elapsed() > 0 || sw.laps().length) return "Stopped";
    return "Ready";
  }

  function announce(message) {
    spoken.textContent = "";
    window.setTimeout(function () {
      spoken.textContent = message;
    }, 30);
  }

  function renderTime(ms) {
    const text = lib.formatTime(ms);
    const dot = text.lastIndexOf(".");
    timeMain.textContent = text.slice(0, dot);
    timeFrac.textContent = text.slice(dot);
    const long = (text.slice(0, dot).match(/:/g) || []).length > 1;
    timeEl.classList.toggle("is-long", long);
  }

  function renderLaps(totals) {
    const stamp = totals.join(",");
    if (stamp === lapsStamp) return;
    lapsStamp = stamp;
    const rows = lib.classifyLaps(totals);
    lapsHead.hidden = rows.length === 0;
    emptyEl.hidden = rows.length !== 0;
    lapsEl.hidden = rows.length === 0;
    const html = rows.map(function (row) {
      const cls = row.mark === "fast" ? " is-fast" : row.mark === "slow" ? " is-slow" : "";
      const tag = row.mark === "fast"
        ? '<span class="lap-tag">Fastest</span>'
        : row.mark === "slow"
          ? '<span class="lap-tag">Slowest</span>'
          : "";
      return (
        '<li class="lap' + cls + '">' +
          '<span class="lap-id"><span class="lap-num">' + row.number + "</span>" + tag + "</span>" +
          '<span class="lap-split">' + lib.formatTime(row.split) + "</span>" +
          '<span class="lap-total">' + lib.formatTime(row.total) + "</span>" +
        "</li>"
      );
    }).join("");
    lapsEl.innerHTML = html;
  }

  function renderControls(ms) {
    const running = sw.isRunning();
    const progress = ms > 0 || sw.laps().length > 0;
    primary.textContent = running ? "Stop" : ms > 0 ? "Resume" : "Start";
    primary.classList.toggle("is-stop", running);
    secondary.textContent = running ? "Lap" : "Reset";
    secondary.disabled = running ? false : !progress;
    const label = statusLabel();
    statusText.textContent = label;
    statusEl.classList.toggle("is-running", running);
  }

  function render() {
    const ms = sw.elapsed();
    renderTime(ms);
    renderLaps(sw.laps());
    renderControls(ms);
  }

  function loop() {
    render();
    if (sw.isRunning() && document.visibilityState === "visible") {
      raf = window.requestAnimationFrame(loop);
    } else {
      raf = 0;
    }
  }

  function ensureLoop() {
    if (!raf && sw.isRunning() && document.visibilityState === "visible") {
      raf = window.requestAnimationFrame(loop);
    }
  }

  async function updateWakeLock() {
    wakeLockWanted = sw.isRunning();
    const want = wakeLockWanted && document.visibilityState === "visible";
    if (!want) {
      const lock = wakeLock;
      wakeLock = null;
      if (lock) {
        try { await lock.release(); } catch (e) {}
      }
      return;
    }
    if (wakeLock || !("wakeLock" in navigator)) return;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!wakeLockWanted || document.visibilityState !== "visible") {
        try { await lock.release(); } catch (e) {}
        return;
      }
      wakeLock = lock;
      lock.addEventListener("release", function () {
        if (wakeLock === lock) wakeLock = null;
        if (wakeLockWanted && document.visibilityState === "visible") updateWakeLock();
      });
    } catch (e) {}
  }

  function afterChange(message) {
    persist();
    render();
    ensureLoop();
    updateWakeLock();
    if (message) announce(message);
  }

  primary.addEventListener("click", function () {
    if (sw.isRunning()) {
      sw.stop();
      afterChange("Stopped at " + lib.formatTime(sw.elapsed()));
    } else {
      const resume = sw.elapsed() > 0;
      sw.start();
      afterChange(resume ? "Resumed" : "Started");
    }
  });

  secondary.addEventListener("click", function () {
    if (secondary.disabled) return;
    if (sw.isRunning()) {
      if (!sw.lap()) return;
      const rows = lib.classifyLaps(sw.laps());
      const latest = rows[0];
      afterChange("Lap " + latest.number + ", split " + lib.formatTime(latest.split));
    } else {
      sw.reset();
      lapsStamp = " ";
      afterChange("Reset");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if ((e.key === " " || e.key === "Enter") && tag === "BUTTON") return;
    if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      primary.click();
    } else if (e.key === "l" || e.key === "L") {
      if (sw.isRunning()) secondary.click();
    } else if (e.key === "r" || e.key === "R") {
      if (!sw.isRunning() && !secondary.disabled) secondary.click();
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      persist();
      updateWakeLock();
    } else {
      render();
      updateWakeLock();
      ensureLoop();
    }
  });

  window.addEventListener("pagehide", persist);

  render();
  updateWakeLock();
  ensureLoop();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
      return reg.update();
    }).catch(function () {});
  }
})();
