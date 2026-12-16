"use strict";

const CACHE = "circuit-basics-v2";

function asset(path) {
  return new URL(path, self.location).href;
}

const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./logic.js",
  "./lessons.js",
  "./app.js",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
];

async function cacheAssets(cache) {
  await Promise.all(ASSETS.map(async function (path) {
    try {
      const url = asset(path);
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) return;
      await cache.put(url, res.clone());
      if (res.redirected && res.url) await cache.put(res.url, res);
    } catch (e) {}
  }));
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(cacheAssets).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf("circuit-basics-") === 0 && key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async function () {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(CACHE);
        cache.put(request, fresh.clone());
        return fresh;
      } catch (e) {
        const cached = await caches.match(request, { ignoreSearch: true })
          || await caches.match(asset("./index.html"))
          || await caches.match(asset("./"));
        if (cached) return cached;
        throw e;
      }
    })());
    return;
  }

  event.respondWith((async function () {
    const cached = await caches.match(request, { ignoreSearch: true });
    const network = fetch(request).then(function (res) {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(request, copy);
        });
      }
      return res;
    }).catch(function () {
      return cached;
    });
    return cached || network;
  })());
});
