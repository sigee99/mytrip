/* myTrip 앱판 서비스워커: 앱 화면 파일을 이 기기에 보관
 *  화면(같은 주소의 파일)은 보관본을 바로 보여 주고(빠른 시작), 뒤에서 새 파일을 받아 두었다가 다음 실행 때 적용.
 *  보관본이 없을 때(처음)만 인터넷에서 받음 → 비행기 안에서도 열림 */
var C = 'mytrip-36522b25';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // 구글·지도 등 바깥 요청은 그대로
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }   // 보관본 즉시, 새 파일은 뒤에서
      return net.catch(function () { return c.match('index.html'); });
    });
  }));
});
