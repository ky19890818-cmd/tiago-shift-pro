const CACHE_NAME = "tiago-shift-pro-v5";
const ASSETS = ["./", "./index.html", "./style.css", "./app.js", "./manifest.json", "./1798386903227.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
