"use strict";

// Elapsed time is derived from timestamps, not from summing timer ticks.
// performance.now() stays smooth while the page is open. Date.now() recovers
// time spent with the screen locked, or while the page was closed.

function formatTime(ms) {
  const clamped = Math.max(0, Math.floor(Number(ms) || 0));
  const centis = Math.floor(clamped / 10) % 100;
  const totalSeconds = Math.floor(clamped / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n) => String(n).padStart(2, "0");
  const clock = hours > 0
    ? hours + ":" + pad(minutes) + ":" + pad(seconds)
    : pad(minutes) + ":" + pad(seconds);
  return clock + "." + pad(centis);
}

function classifyLaps(totals) {
  const rows = totals.map((total, i) => ({
    number: i + 1,
    total: total,
    split: total - (i > 0 ? totals[i - 1] : 0),
    mark: null,
  }));
  if (rows.length >= 3) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].split < min) min = rows[i].split;
      if (rows[i].split > max) max = rows[i].split;
    }
    if (min !== max) {
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].split === min) rows[i].mark = "fast";
        else if (rows[i].split === max) rows[i].mark = "slow";
      }
    }
  }
  rows.reverse();
  return rows;
}

function createStopwatch(options) {
  const opts = options || {};
  const dateNow = opts.dateNow || function () { return Date.now(); };
  const perfNow = opts.perfNow || function () {
    return typeof performance !== "undefined" ? performance.now() : dateNow();
  };

  let state = blank();
  let anchor = null;
  let floor = 0;

  function blank() {
    return { running: false, baseMs: 0, startedAt: null, laps: [] };
  }

  function rebase() {
    anchor = { perf: perfNow(), date: dateNow() };
  }

  function segmentDelta() {
    if (!state.running || state.startedAt == null) return 0;
    const wall = dateNow() - state.startedAt;
    if (!anchor) return Math.max(0, wall);
    const mono = (anchor.date - state.startedAt) + (perfNow() - anchor.perf);
    // Wall clock ahead of the monotonic clock means the page was suspended
    // (or the device clock stepped forward). Trust the wall clock then.
    if (wall > mono + 1000) {
      rebase();
      return Math.max(0, wall);
    }
    return Math.max(0, mono);
  }

  function elapsed() {
    let raw = state.baseMs + (state.running ? segmentDelta() : 0);
    const last = state.laps.length ? state.laps[state.laps.length - 1] : 0;
    if (raw < last) raw = last;
    if (!state.running) {
      floor = raw;
      return raw;
    }
    if (raw > floor) floor = raw;
    return floor;
  }

  function start() {
    if (state.running) return false;
    state.startedAt = dateNow();
    state.running = true;
    anchor = { perf: perfNow(), date: state.startedAt };
    if (floor < state.baseMs) floor = state.baseMs;
    return true;
  }

  function stop() {
    if (!state.running) return false;
    state.baseMs = elapsed();
    state.running = false;
    state.startedAt = null;
    anchor = null;
    return true;
  }

  function lap() {
    if (!state.running) return false;
    const total = elapsed();
    const prev = state.laps.length ? state.laps[state.laps.length - 1] : 0;
    if (total < prev) return false;
    state.laps.push(total);
    return true;
  }

  function reset() {
    if (state.running) return false;
    if (state.baseMs === 0 && !state.startedAt && state.laps.length === 0) return false;
    state = blank();
    anchor = null;
    floor = 0;
    return true;
  }

  function hydrate(raw) {
    const next = blank();
    if (raw && typeof raw === "object") {
      const base = Number(raw.baseMs);
      const startedAt = Number(raw.startedAt);
      const laps = Array.isArray(raw.laps)
        ? raw.laps.map(Number).filter((n) => Number.isFinite(n) && n >= 0)
        : [];
      const ordered = [];
      for (let i = 0; i < laps.length; i++) {
        if (!ordered.length || laps[i] >= ordered[ordered.length - 1]) ordered.push(laps[i]);
      }
      next.baseMs = Number.isFinite(base) && base >= 0 ? base : 0;
      next.laps = ordered;
      if (raw.running && Number.isFinite(startedAt) && startedAt > 0) {
        next.running = true;
        next.startedAt = startedAt;
      } else if (ordered.length && next.baseMs < ordered[ordered.length - 1]) {
        next.baseMs = ordered[ordered.length - 1];
      }
    }
    state = next;
    floor = 0;
    anchor = state.running ? { perf: perfNow(), date: dateNow() } : null;
  }

  function snapshot() {
    return {
      running: state.running,
      baseMs: state.baseMs,
      startedAt: state.startedAt,
      laps: state.laps.slice(),
    };
  }

  return {
    elapsed: elapsed,
    start: start,
    stop: stop,
    lap: lap,
    reset: reset,
    hydrate: hydrate,
    snapshot: snapshot,
    isRunning: function () { return state.running; },
    laps: function () { return state.laps.slice(); },
  };
}

const StopwatchLib = {
  formatTime: formatTime,
  classifyLaps: classifyLaps,
  createStopwatch: createStopwatch,
};

if (typeof window !== "undefined") window.StopwatchLib = StopwatchLib;
if (typeof module !== "undefined" && module.exports) module.exports = StopwatchLib;
