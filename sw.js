"use strict";

// While the phone is online, load the current files so an update shows on
// this open. If the network fails, use the saved copy so the stopwatch still
// opens. This worker does not answer for Circuit Basics or The Dial.

const CACHE = "stopwatch-v2";
const NETWORK_WAIT_MS = 8000;

function asset(path) {
  return new URL(path, self.location).href;
}

const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./logic.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
];

function isOtherApp(pathname) {
  return pathname.indexOf("/basics/") !== -1
    || pathname.endsWith("/basics")
    || pathname.indexOf("/dial/") !== -1
    || pathname.endsWith("/dial");
}

async function cacheAssets(cache) {
  await Promise.all(ASSETS.map(async function (path) {
    try {
      const url = asset(path);
      const res = await fetch(url, { cache: "reload" });
      if (!res || !res.ok || res.redirected) return;
      await cache.put(url, res.clone());
    } catch (e) {}
  }));
}

function fetchFresh(request) {
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, NETWORK_WAIT_MS);
  return fetch(request, { cache: "reload", signal: controller.signal }).finally(function () {
    clearTimeout(timer);
  });
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetchFresh(request);
    if (fresh && fresh.ok && !fresh.redirected) {
      await cache.put(request, fresh.clone());
    }
    if (fresh) return fresh;
  } catch (e) {}
  const cached = await cache.match(request, { ignoreSearch: true })
    || (request.mode === "navigate"
      ? await cache.match(asset("./index.html")) || await cache.match(asset("./"))
      : null);
  if (cached) return cached;
  return fetch(request);
}

function reloadOpenPages() {
  return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    return Promise.all(list.map(function (client) {
      if (!client.navigate) return null;
      var path = "";
      try { path = new URL(client.url).pathname; } catch (e) { return null; }
      if (isOtherApp(path)) return null;
      return client.navigate(client.url).catch(function () {});
    }));
  });
}

const UPDATE_FLAG = new URL("sw-update-flag", self.location).href;

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      const marking = self.registration.active
        ? cache.put(UPDATE_FLAG, new Response("1"))
        : cache.delete(UPDATE_FLAG);
      return Promise.resolve(marking).catch(function () {}).then(function () {
        return cacheAssets(cache);
      });
    }).catch(function () {}).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf("stopwatch-") === 0 && key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      return caches.open(CACHE);
    }).then(function (cache) {
      return cache.match(UPDATE_FLAG).then(function (hit) {
        return cache.delete(UPDATE_FLAG).then(function () { return !!hit; });
      });
    }).then(function (shouldReload) {
      if (shouldReload) reloadOpenPages();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isOtherApp(url.pathname)) return;
  event.respondWith(networkFirst(request));
});
