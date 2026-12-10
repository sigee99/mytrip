/* myTrip 앱판 서비스워커: 앱 화면 파일을 이 기기에 보관
 *  앱 화면(index.html): 인터넷이 되면 매번 새로 받아서 띄움(커밋하면 바로 반영). 4초 안에 안 오거나 오프라인이면 보관본
 *  나머지 파일(아이콘 등): 보관본을 바로 쓰고 뒤에서 새로 받아 둠 → 비행기 안에서도 열림 */
var C = 'mytrip2-096a4a22';   // 이름을 바꾸면 예전 보관본(예전 앱 설정 포함)은 모두 지워짐
var SHELL = ['./', 'index.html', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== C; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // 구글·지도 등 바깥 요청은 그대로
  if (/manifest\.webmanifest$/.test(u.pathname)) return;   // 앱 설정(색 등)은 서비스워커를 거치지 않고 항상 서버에서 (크롬이 앱을 다시 만들 때 예전 색을 읽지 않게)
  var page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (page) {
    e.respondWith(caches.open(C).then(function (c) {
      var net = fetch(e.request, { cache: 'no-store' }).then(function (r) { if (r && r.ok) c.put('index.html', r.clone()); return r; });
      var late = new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return c.match('index.html'); });
      return Promise.race([net.catch(function () { return c.match('index.html'); }), late.then(function (h) { return h || net; })])
        .then(function (r) { return r || net; });
    }));
    return;
  }
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }   // 보관본 즉시, 새 파일은 뒤에서
      return net.catch(function () { return c.match('index.html'); });
    });
  }));
});
