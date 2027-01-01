/*
 * 인터넷이 없어도 앱이 열리게 앱 파일을 휴대폰에 받아 둔다.
 * 적은 기록은 여기서 다루지 않는다. 기록은 IndexedDB에만 있다.
 * 버전과 파일 목록은 빌드할 때 채운다 (pwa/offlineFiles.ts).
 */
// 같은 주소의 다른 폴더에 올린 앱과 섞이지 않게 폴더까지 넣는다
const PREFIX = `uri-home-money ${self.registration.scope} `
const CACHE = `${PREFIX}d8ca1bced183`
const FILES = ["./apple-touch-icon.png","./assets/archivo-latin-wdth-normal-BiZWqQLQ.woff2","./assets/index-42pHhTgo.js","./assets/index-CE0_10NE.css","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./","./manifest.webmanifest"]
/** 첫 화면이 불러오는 파일 */
const ENTRIES = ["assets/index-42pHhTgo.js","assets/index-CE0_10NE.css"]

/**
 * 모두 받았을 때만 성공한다. 올린 직후에는 서버가 옛 첫 화면을 줄 때가 있는데, 그대로 두면
 * 없는 파일을 불러 앱이 열리지 않는다. 그때는 지금 버전을 계속 쓰고 다음에 다시 받는다.
 */
async function keepFiles() {
  const fresh = (file) => new Request(file, { cache: 'reload' })
  const page = await fetch(fresh('./'))
  const html = await page.clone().text()
  if (!page.ok || !ENTRIES.every((name) => html.includes(name))) {
    throw new Error('첫 화면이 이 버전의 것이 아닙니다.')
  }
  const cache = await caches.open(CACHE)
  await cache.addAll(FILES.filter((file) => file !== './').map(fresh))
  await cache.put('./', page)
}

self.addEventListener('install', (event) => event.waitUntil(keepFiles()))

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => name.startsWith(PREFIX) && name !== CACHE))
      .then((old) => Promise.all(old.map((name) => caches.delete(name)))),
  )
})

// 사용자가 '바꾸기'를 눌렀을 때만 새 버전으로 바꾼다
self.addEventListener('message', (event) => {
  if (event.data === 'use-now') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  const file = request.mode === 'navigate' ? './' : request
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(file, { ignoreVary: true }))
      .then((kept) => kept ?? fetch(request)),
  )
})
