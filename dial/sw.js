var DIAL_FLAG = new URL("sw-update-flag", self.location).href;
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open("dial-update").then(function (cache) {
    if (self.registration.active) return cache.put(DIAL_FLAG, new Response("1"));
    return cache.delete(DIAL_FLAG);
  }).catch(function () {}));
});
self.addEventListener("activate", function (event) {
  event.waitUntil(caches.open("dial-update").then(function (cache) {
    return cache.match(DIAL_FLAG).then(function (hit) {
      return cache.delete(DIAL_FLAG).then(function () { return !!hit; });
    });
  }).then(function (shouldReload) {
    if (!shouldReload) return null;
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      list.forEach(function (client) {
        if (client.navigate) client.navigate(client.url).catch(function () {});
      });
    });
    return null;
  }));
});
self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  event.stopImmediatePropagation();
  event.respondWith((async function () {
    var indexUrl = new URL("./index.html", self.location).href;
    try {
      var fresh = await fetch(request, { cache: "reload" });
      if (fresh && fresh.ok && !fresh.redirected) {
        var names = await caches.keys();
        await Promise.all(names.map(async function (name) {
          var cache = await caches.open(name);
          var saved = await cache.match(indexUrl, { ignoreSearch: true });
          if (saved) await cache.put(indexUrl, fresh.clone());
        }));
        return fresh;
      }
      if (fresh) return fresh;
    } catch (e) {}
    var names = await caches.keys();
    for (var i = 0; i < names.length; i++) {
      var cache = await caches.open(names[i]);
      var saved = await cache.match(indexUrl, { ignoreSearch: true })
        || await cache.match(new URL("./", self.location).href, { ignoreSearch: true });
      if (saved) return saved;
    }
    return fetch(request);
  })());
});
if(!self.define){let e,n={};const i=(i,s)=>(i=new URL(i+".js",s).href,n[i]||new Promise(n=>{if("document"in self){const e=document.createElement("script");e.src=i,e.onload=n,document.head.appendChild(e)}else e=i,importScripts(i),n()}).then(()=>{let e=n[i];if(!e)throw new Error(`Module ${i} didn’t register its module`);return e}));self.define=(s,l)=>{const o=e||("document"in self?document.currentScript.src:"")||location.href;if(n[o])return;let r={};const c=e=>i(e,o),f={module:{uri:o},exports:r,require:c};n[o]=Promise.all(s.map(e=>f[e]||c(e))).then(e=>(l(...e),r))}}define(["./workbox-9c191d2f"],function(e){"use strict";self.skipWaiting(),e.clientsClaim(),e.precacheAndRoute([{url:"manifest.webmanifest",revision:"1fcf308539b351c24a0554f8b051f40d"},{url:"index.html",revision:"a15b76c287c0a7b36a45bc7acf82e448"},{url:"favicon.svg",revision:"668e2738c99cd23d8efe60a4f8de4fa9"},{url:"icons/icon-maskable-512.png",revision:"3f8427ec53799f3112c786087f07b42b"},{url:"icons/icon-512.png",revision:"43eece5c9a6f090d19a7a11b7cb11c08"},{url:"icons/icon-192.png",revision:"cfc1b05ff7eb9274d3e3b0c06de49025"},{url:"assets/workbox-window.prod.es5-BBnX5xw4.js",revision:null},{url:"assets/index-CX6OtWrQ.js",revision:null},{url:"assets/index-CSywuT_k.css",revision:null},{url:"assets/hls-B5xTr0nO.js",revision:null},{url:"assets/fraunces-latin-600-normal-BAyo8ngR.woff2",revision:null},{url:"assets/fraunces-latin-600-normal-3aH1UR1I.woff",revision:null},{url:"assets/atkinson-hyperlegible-latin-700-normal-GZI4o3u0.woff2",revision:null},{url:"assets/atkinson-hyperlegible-latin-700-normal-BK6Glc0m.woff",revision:null},{url:"assets/atkinson-hyperlegible-latin-400-normal-BrHNak5F.woff2",revision:null},{url:"assets/atkinson-hyperlegible-latin-400-normal-BbWidj28.woff",revision:null},{url:"favicon.svg",revision:"668e2738c99cd23d8efe60a4f8de4fa9"},{url:"icons/icon-192.png",revision:"cfc1b05ff7eb9274d3e3b0c06de49025"},{url:"icons/icon-512.png",revision:"43eece5c9a6f090d19a7a11b7cb11c08"},{url:"icons/icon-maskable-512.png",revision:"3f8427ec53799f3112c786087f07b42b"},{url:"manifest.webmanifest",revision:"1fcf308539b351c24a0554f8b051f40d"}],{}),e.cleanupOutdatedCaches(),e.registerRoute(new e.NavigationRoute(e.createHandlerBoundToURL("index.html"),{allowlist:[/^\/Viber\/dial\/?/]}))});
