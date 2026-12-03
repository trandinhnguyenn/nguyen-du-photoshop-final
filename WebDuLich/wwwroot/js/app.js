/* ===== Nguyên Du — app.js ===== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};
const REGION = { asia: 'Châu Á', europe: 'Châu Âu', america: 'Châu Mỹ', africa: 'Châu Phi', oceania: 'Châu Đại Dương' };
const HOME = [16.0544, 108.2022]; // Đà Nẵng — điểm xuất phát

let trips = [];
let current = -1;
let soundOn = store.get('sound', false);

// ---------- API ----------
async function api(url, opts = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Lỗi kết nối máy chủ');
  return data;
}

// ---------- Tiện ích ----------
function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' });
const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'vừa xong';
  if (s < 3600) return Math.floor(s / 60) + ' phút trước';
  if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
  return fmtDate(d);
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Cờ quốc gia (thư viện flag-icons, vì Windows không hiện emoji cờ)
const F = (t) => `<span class="fi fi-${esc(t?.flag || 'xx')}"></span>`;

// Ảnh tạm khi chưa có ảnh thật (gradient + cờ)
function placeholder(t, label) {
  const c = t?.color || '#ff7a45';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#111"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><text x="600" y="380" font-size="160" text-anchor="middle">✈</text><text x="600" y="500" font-size="54" font-family="Georgia" fill="#fff" text-anchor="middle">${esc(t?.name || '')}</text><text x="600" y="560" font-size="26" font-family="Arial" fill="rgba(255,255,255,.7)" text-anchor="middle">${label}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function setImg(img, src, t, label) {
  img.onerror = () => { img.onerror = null; img.src = placeholder(t, label); };
  img.src = src || placeholder(t, label);
}

// Âm thanh nhỏ (Web Audio, không cần file)
let actx;
function beep(freq = 660, dur = 0.08, type = 'sine') {
  if (!soundOn) return;
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.12, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
  o.connect(g).connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur);
}

// Pháo giấy
function confetti() {
  const cv = $('#confetti'), ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ff7a45', '#ffd166', '#ff4d6d', '#06d6a0', '#118ab2', '#8a5cf6'];
  const ps = Array.from({ length: 180 }, () => ({ x: innerWidth / 2, y: innerHeight / 2, vx: (Math.random() - 0.5) * 16, vy: Math.random() * -16 - 4, s: Math.random() * 8 + 4, c: cols[(Math.random() * cols.length) | 0], r: Math.random() * 6 }));
  let f = 0;
  (function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.4; p.r += 0.1; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
    if (++f < 160) requestAnimationFrame(draw); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

// ---------- Giao diện chung ----------
function initChrome() {
  // Theme
  const theme = store.get('theme', 'dark');
  document.documentElement.dataset.theme = theme;
  $('#theme-toggle').textContent = theme === 'dark' ? '🌙' : '☀️';
  $('#theme-toggle').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    $('#theme-toggle').textContent = t === 'dark' ? '🌙' : '☀️';
    store.set('theme', t);
    beep(520);
  };
  // Sound
  const setSoundIcon = () => ($('#sound-toggle').textContent = soundOn ? '🔊' : '🔈');
  setSoundIcon();
  $('#sound-toggle').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); setSoundIcon(); beep(880); toast(soundOn ? 'Đã bật âm thanh' : 'Đã tắt âm thanh'); };
  // Menu mobile
  $('#menu-toggle').onclick = () => $('#nav').classList.toggle('open');
  $$('#nav a').forEach((a) => a.addEventListener('click', () => $('#nav').classList.remove('open')));

  // Scroll: progress, header, nút lên đầu, menu active
  const sections = $$('section[id]');
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    $('#scroll-progress').style.width = (scrollY / h) * 100 + '%';
    $('#topbar').classList.toggle('scrolled', scrollY > 40);
    $('#to-top').classList.toggle('show', scrollY > 600);
    let cur = sections[0].id;
    sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) cur = s.id; });
    $$('#nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  $('#to-top').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });

  // Hiện dần khi cuộn
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0.12 });
  $$('.reveal').forEach((el) => io.observe(el));

  // Hiệu ứng gợn sóng cho nút
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.btn');
    if (!b) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s);
    setTimeout(() => s.remove(), 600);
  });

  $('#year').textContent = new Date().getFullYear();
}

// ---------- Hero ----------
function initHero() {
  // Ảnh nền: banner.jpg nếu có, nếu không thì xoay vòng ảnh các nước
  const bg = $('#hero-bg');
  const imgs = ['img/banner-nen.jpg']; // banner dựng bằng Photoshop (PSD/00_Banner.psd)
  let i = 0;
  const show = () => {
    const src = imgs[i % imgs.length];
    const probe = new Image();
    probe.onload = () => { bg.style.opacity = 0; setTimeout(() => { bg.style.backgroundImage = `url("${src}")`; bg.classList.remove('kb'); void bg.offsetWidth; bg.classList.add('kb'); bg.style.opacity = 1; }, 400); };
    probe.onerror = () => { if (!bg.style.backgroundImage) bg.style.backgroundImage = `url("${placeholder(trips[0], '')}")`; };
    probe.src = src;
    i++;
  };
  show();

  // Chữ gõ
  const words = ['nhật ký những chuyến đi của mình.', ...trips.map((t) => `${t.place}.`), 'được ghép bằng Photoshop 🎨'];
  let w = 0, c = 0, del = false;
  (function type() {
    const word = words[w % words.length];
    $('#typed').textContent = word.slice(0, c);
    if (!del && c < word.length) c++;
    else if (del && c > 0) c--;
    else if (!del) { del = true; return setTimeout(type, 1600); }
    else { del = false; w++; }
    setTimeout(type, del ? 30 : 60);
  })();

  // Chữ chạy
  const items = trips.map((t) => `<span>${F(t)} ${esc(t.name)}</span><i>✦</i>`).join('');
  $('#marquee').innerHTML = items + items + items + items;

  $('#tour-btn').onclick = () => { $('#map-section').scrollIntoView({ behavior: 'smooth' }); setTimeout(flyTour, 700); };
}

async function loadStats(animate = true) {
  try {
    const s = await api('/api/stats');
    $$('[data-count]').forEach((el) => {
      const target = s[el.dataset.count] || 0;
      if (!animate) return (el.textContent = target.toLocaleString('vi-VN'));
      const start = performance.now();
      (function step(now) {
        const p = Math.min(1, (now - start) / 1600), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * e).toLocaleString('vi-VN');
        if (p < 1) requestAnimationFrame(step);
      })(start);
    });
  } catch {}
}

// ---------- Bản đồ ----------
let map, markers = {}, planeMarker, routeLine;
function initMap() {
  if (!window.L) { $('#map').innerHTML = '<p style="padding:2rem;color:#333">Không tải được bản đồ.</p>'; return; }
  map = L.map('map', { scrollWheelZoom: false, worldCopyJump: true }).setView([30, 60], 2);
  const street = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles © Esri', maxZoom: 18 }).addTo(map);
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles © Esri', maxZoom: 18 });
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 });
  L.control.layers({ 'Bản đồ đường': street, 'Vệ tinh': sat, 'OpenStreetMap': osm }).addTo(map);
  map.on('click', () => map.scrollWheelZoom.enable());

  L.marker(HOME, { icon: L.divIcon({ className: '', html: '<div class="pin" style="background:#e11d48"><span><span class="fi fi-vn"></span></span></div>', iconSize: [38, 38], iconAnchor: [19, 38] }) }).addTo(map).bindPopup('<b>Việt Nam</b><br/>Nơi mình bắt đầu');

  const sorted = [...trips].sort((a, b) => a.date.localeCompare(b.date));
  const pts = [HOME, ...sorted.map((t) => [t.lat, t.lng])];
  routeLine = L.polyline(curve(pts), { color: '#ff7a45', weight: 3, dashArray: '8 10', opacity: 0.9 }).addTo(map);

  trips.forEach((t) => {
    const icon = L.divIcon({ className: '', html: `<div class="pin" style="background:${t.color}"><span>${F(t)}</span></div>`, iconSize: [38, 38], iconAnchor: [19, 38], popupAnchor: [0, -36] });
    const m = L.marker([t.lat, t.lng], { icon }).addTo(map);
    m.bindPopup(`<div class="popup"><img src="${t.imageAfter}" onerror="this.src='${placeholder(t, '').replace(/'/g, '%27')}'"/><b>${F(t)} ${esc(t.name)}</b><br/><small>${esc(t.place)}</small><br/><button data-open="${t.id}">Xem chi tiết →</button></div>`);
    m.on('popupopen', () => setActiveMapItem(t.id));
    markers[t.id] = m;
  });
  map.on('popupopen', (e) => { const b = e.popup.getElement().querySelector('[data-open]'); if (b) b.onclick = () => openModal(b.dataset.open); });

  $('#map-list').innerHTML = sorted.map((t, i) => `<button class="map-item" data-id="${t.id}"><span class="f">${F(t)}</span><span><b>${i + 1}. ${esc(t.name)}</b><small>${esc(t.place)} · ${new Date(t.date).toLocaleDateString('vi-VN')}</small></span></button>`).join('');
  $$('.map-item').forEach((b) => (b.onclick = () => focusTrip(b.dataset.id)));
  $('#fly-btn').onclick = flyTour;
  $('#map-reset').onclick = () => { map.closePopup(); map.flyTo([30, 60], 2, { duration: 1.2 }); setActiveMapItem(null); };
}
// Đường bay cong giữa các điểm
function curve(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const mid = [(a[0] + b[0]) / 2 + Math.abs(b[1] - a[1]) * 0.12, (a[1] + b[1]) / 2];
    for (let s = 0; s <= 1; s += 0.04) {
      out.push([(1 - s) ** 2 * a[0] + 2 * (1 - s) * s * mid[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * mid[1] + s * s * b[1]]);
    }
  }
  return out;
}
function setActiveMapItem(id) { $$('.map-item').forEach((b) => b.classList.toggle('active', b.dataset.id === id)); }
function focusTrip(id) {
  const t = trips.find((x) => x.id === id);
  if (!t || !map) return;
  map.flyTo([t.lat, t.lng], 6, { duration: 1.5 });
  setTimeout(() => markers[id].openPopup(), 1500);
  setActiveMapItem(id);
  beep(740);
}
let touring = false;
async function flyTour() {
  if (!map || touring) return;
  touring = true;
  $('#fly-btn').disabled = true;
  map.closePopup();
  const pts = curve([HOME, ...[...trips].sort((a, b) => a.date.localeCompare(b.date)).map((t) => [t.lat, t.lng])]);
  const sorted = [...trips].sort((a, b) => a.date.localeCompare(b.date));
  if (planeMarker) planeMarker.remove();
  planeMarker = L.marker(HOME, { icon: L.divIcon({ className: '', html: '<div class="plane-icon">✈️</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(map);
  map.flyTo(HOME, 3, { duration: 1 });
  await new Promise((r) => setTimeout(r, 1100));
  const per = 26; // số điểm trên mỗi chặng (1/0.04 + 1)
  for (let leg = 0; leg < sorted.length; leg++) {
    for (let k = 0; k < per; k++) {
      const p = pts[leg * per + k];
      if (!p) break;
      planeMarker.setLatLng(p);
      if (k % 6 === 0) map.panTo(p, { animate: true, duration: 0.25 });
      await new Promise((r) => setTimeout(r, 55));
    }
    beep(500 + leg * 90, 0.12, 'triangle');
    markers[sorted[leg].id].openPopup();
    setActiveMapItem(sorted[leg].id);
    await new Promise((r) => setTimeout(r, 1500));
  }
  touring = false;
  $('#fly-btn').disabled = false;
  toast('Hoàn thành hành trình ' + sorted.length + ' nước! ✈');
}

// ---------- Danh sách chuyến đi ----------
const filters = { q: '', region: 'all', sort: 'date' };
const liked = new Set(store.get('liked', []));
async function renderCards() {
  const qs = new URLSearchParams(filters).toString();
  let list;
  try { list = await api('/api/trips?' + qs); } catch (e) { return toast(e.message, true); }
  $('#empty').hidden = list.length > 0;
  $('#cards').innerHTML = list.map((t, i) => `
    <article class="card" data-id="${t.id}" style="animation-delay:${i * 70}ms">
      <div class="card-img">
        <img class="after" alt="${esc(t.name)}" data-src="${t.imageAfter}" data-label="Ảnh đã ghép" />
        <img class="before" alt="" data-src="${t.imageBefore}" data-label="Ảnh gốc" />
        <span class="card-num">${String(trips.findIndex((x) => x.id === t.id) + 1).padStart(2, '0')}</span>
        <button class="card-peek" data-peek title="Giữ để xem ảnh gốc">◐ Ảnh gốc</button>
        <div class="card-caption"><div class="flag">${F(t)}</div><h3>${esc(t.name)}</h3><p>${esc(t.place)}</p></div>
      </div>
      <p class="card-desc">${esc(t.description)}</p>
      <div class="card-meta">
        <span>📅 ${new Date(t.date).toLocaleDateString('vi-VN', { month: 'short', year: 'numeric' })}</span>
        <span>★ ${t.rating || '–'}</span>
        <span>💬 ${t.commentCount}</span>
        <span class="spacer"></span>
        <button class="card-like ${liked.has(t.id) ? 'liked' : ''}" data-like="${t.id}">♥ <b>${t.likes}</b></button>
      </div>
    </article>`).join('');
  $$('#cards img').forEach((img) => { const t = list.find((x) => x.id === img.closest('.card').dataset.id); setImg(img, img.dataset.src, t, img.dataset.label); });
  $$('#cards .card').forEach((card) => {
    card.onclick = (e) => { if (e.target.closest('[data-like],[data-peek]')) return; openModal(card.dataset.id); };
    // Hiệu ứng nghiêng 3D
    card.onmousemove = (e) => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
    };
    card.onmouseleave = () => { card.style.transform = ''; card.classList.remove('peek'); };
    const peek = $('[data-peek]', card);
    const on = (e) => { e.preventDefault(); card.classList.add('peek'); };
    const off = () => card.classList.remove('peek');
    peek.addEventListener('mousedown', on); peek.addEventListener('touchstart', on);
    peek.addEventListener('mouseup', off); peek.addEventListener('touchend', off);
  });
  $$('[data-like]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleLike(b.dataset.like); }));
}

async function toggleLike(id) {
  const undo = liked.has(id);
  try {
    const { likes } = await api(`/api/trips/${id}/like`, { method: 'POST', body: { undo } });
    undo ? liked.delete(id) : liked.add(id);
    store.set('liked', [...liked]);
    const t = trips.find((x) => x.id === id); if (t) t.likes = likes;
    $$(`[data-like="${id}"]`).forEach((b) => { b.classList.toggle('liked', !undo); $('b', b).textContent = likes; });
    if (current >= 0 && trips[current].id === id) { $('#m-like').classList.toggle('liked', !undo); $('#m-likes').textContent = likes; }
    beep(undo ? 400 : 880);
    if (!undo) toast('Đã thả tim ' + (t?.name || '') + ' ♥');
    loadStats(false);
  } catch (e) { toast(e.message, true); }
}

function initToolbar() {
  let timer;
  $('#search').oninput = (e) => { clearTimeout(timer); timer = setTimeout(() => { filters.q = e.target.value.trim(); renderCards(); }, 250); };
  $$('#region-chips .chip').forEach((c) => (c.onclick = () => { $$('#region-chips .chip').forEach((x) => x.classList.remove('active')); c.classList.add('active'); filters.region = c.dataset.region; renderCards(); beep(600); }));
  $('#sort').onchange = (e) => { filters.sort = e.target.value; renderCards(); };
  $$('.view-toggle button').forEach((b) => (b.onclick = () => { $$('.view-toggle button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); $('#cards').classList.toggle('list', b.dataset.view === 'list'); }));
}

// ---------- Modal chi tiết ----------
let showingBefore = false;
async function openModal(id) {
  current = trips.findIndex((t) => t.id === id);
  if (current < 0) return;
  const t = trips[current];
  showingBefore = false;
  $('#modal').hidden = false;
  document.body.style.overflow = 'hidden';
  setImg($('#m-img'), t.imageAfter, t, 'Ảnh đã ghép');
  $('#m-img').alt = t.name;
  $('#m-badge').textContent = 'ẢNH ĐÃ GHÉP';
  $('#m-place').innerHTML = `${F(t)} ${esc(t.place)} · ${REGION[t.region] || ''}`;
  $('#m-title').textContent = t.name;
  $('#m-date').textContent = 'Ngày đến: ' + fmtDate(t.date) + (t.distanceKm ? ` · cách nhà ${t.distanceKm.toLocaleString('vi-VN')} km` : '');
  $('#m-quote').textContent = '“' + t.quote + '”';
  $('#m-story').textContent = t.story;
  $('#m-tags').innerHTML = t.tags.map((x) => `<span>#${esc(x)}</span>`).join('');
  $('#m-tech').innerHTML = (t.techniques || []).map((x) => `<li>${esc(x)}</li>`).join('') + (t.psd ? `<li><b>File:</b> ${esc(t.psd)}</li>` : '');
  $('#m-like').classList.toggle('liked', liked.has(t.id));
  $('#m-likes').textContent = t.likes;
  paintStars(store.get('rated', {})[t.id] || 0);
  $('#m-rating').textContent = t.ratingCount ? `${t.rating}/5 · ${t.ratingCount} lượt` : 'Chưa có đánh giá';
  history.replaceState(null, '', '#trip=' + t.id);
  loadComments();
  addStamp(t.id);
  beep(700);
}
function closeModal() {
  $('#modal').hidden = true;
  document.body.style.overflow = '';
  current = -1;
  history.replaceState(null, '', location.pathname);
}
function paintStars(n) { $$('#m-stars button').forEach((b) => b.classList.toggle('on', +b.dataset.s <= n)); }
async function loadComments() {
  const t = trips[current];
  const list = await api(`/api/trips/${t.id}/comments`).catch(() => []);
  $('#m-ccount').textContent = `(${list.length})`;
  $('#m-comments').innerHTML = list.length ? list.map((c) => `<li><b>${esc(c.name)}</b><time>${ago(c.at)}</time><div>${esc(c.text)}</div></li>`).join('') : '<li class="muted">Chưa có bình luận, hãy là người đầu tiên!</li>';
}
function initModal() {
  $$('[data-close]').forEach((el) => (el.onclick = closeModal));
  $('#m-prev').onclick = () => openModal(trips[(current - 1 + trips.length) % trips.length].id);
  $('#m-next').onclick = () => openModal(trips[(current + 1) % trips.length].id);
  $('#m-like').onclick = () => toggleLike(trips[current].id);
  $('#m-swap').onclick = () => {
    const t = trips[current];
    showingBefore = !showingBefore;
    $('#m-img').style.opacity = 0;
    setTimeout(() => { setImg($('#m-img'), showingBefore ? t.imageBefore : t.imageAfter, t, showingBefore ? 'Ảnh gốc' : 'Ảnh đã ghép'); $('#m-img').style.opacity = 1; }, 200);
    $('#m-badge').textContent = showingBefore ? 'ẢNH GỐC' : 'ẢNH ĐÃ GHÉP';
  };
  $('#m-full').onclick = () => openLightbox($('#m-img').src);
  $('#m-download').onclick = () => { const a = document.createElement('a'); a.href = $('#m-img').src; a.download = trips[current].id + '.jpg'; a.click(); };
  $('#m-share').onclick = async () => {
    const url = location.origin + location.pathname + '#trip=' + trips[current].id;
    try { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết 🔗'); } catch { toast(url); }
  };
  $$('#m-stars button').forEach((b) => {
    b.onmouseenter = () => paintStars(+b.dataset.s);
    b.onclick = async () => {
      const t = trips[current], s = +b.dataset.s;
      const rated = store.get('rated', {});
      if (rated[t.id]) return toast('Bạn đã chấm ' + rated[t.id] + ' sao cho ' + t.name);
      try {
        const r = await api(`/api/trips/${t.id}/rate`, { method: 'POST', body: { stars: s } });
        rated[t.id] = s; store.set('rated', rated);
        Object.assign(t, { rating: r.rating, ratingCount: r.ratingCount });
        $('#m-rating').textContent = `${r.rating}/5 · ${r.ratingCount} lượt`;
        toast(`Cảm ơn bạn đã chấm ${s} ★`); beep(990);
        renderCards();
      } catch (e) { toast(e.message, true); }
    };
  });
  $('#m-stars').onmouseleave = () => paintStars(store.get('rated', {})[trips[current]?.id] || 0);
  $('#c-name').value = store.get('name', '');
  $('#c-form').onsubmit = async (e) => {
    e.preventDefault();
    const t = trips[current];
    try {
      await api(`/api/trips/${t.id}/comments`, { method: 'POST', body: { name: $('#c-name').value, text: $('#c-text').value } });
      store.set('name', $('#c-name').value);
      $('#c-text').value = '';
      toast('Đã gửi bình luận 💬');
      loadComments(); renderCards(); loadStats(false);
    } catch (err) { toast(err.message, true); }
  };
  addEventListener('keydown', (e) => {
    if (!$('#lightbox').hidden) { if (e.key === 'Escape') closeLightbox(); return; }
    if ($('#modal').hidden || e.target.matches('input,textarea')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowRight') $('#m-next').click();
    if (e.key === 'ArrowLeft') $('#m-prev').click();
  });
}

// ---------- Lightbox ----------
let lbScale = 1;
function openLightbox(src) { lbScale = 1; $('#lb-img').style.transform = ''; $('#lb-img').src = src; $('#lightbox').hidden = false; }
function closeLightbox() { $('#lightbox').hidden = true; }
function initLightbox() {
  const zoom = (d) => { lbScale = Math.min(4, Math.max(1, lbScale + d)); $('#lb-img').style.transform = `scale(${lbScale})`; };
  $('#lb-close').onclick = closeLightbox;
  $('#lb-in').onclick = () => zoom(0.5);
  $('#lb-out').onclick = () => zoom(-0.5);
  $('#lightbox').onclick = (e) => { if (e.target.id === 'lightbox') closeLightbox(); };
  $('#lightbox').addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 0.25 : -0.25); }, { passive: false });
  $('#lb-img').ondblclick = () => zoom(lbScale > 1 ? -10 : 1.5);
}

// ---------- Hậu trường: so sánh trước/sau ----------
let bsIndex = 0, autoTimer;
function initBackstage() {
  $('#bs-tabs').innerHTML = trips.map((t, i) => `<button class="chip ${i === 0 ? 'active' : ''}" data-i="${i}">${F(t)} ${esc(t.name)}</button>`).join('');
  $$('#bs-tabs .chip').forEach((c) => (c.onclick = () => { $$('#bs-tabs .chip').forEach((x) => x.classList.remove('active')); c.classList.add('active'); showBackstage(+c.dataset.i); }));
  const cmp = $('#compare');
  const setPos = (clientX) => {
    const r = cmp.getBoundingClientRect();
    const p = Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100));
    $('#cmp-before-wrap').style.clipPath = `inset(0 ${100 - p}% 0 0)`;
    $('#cmp-handle').style.left = p + '%';
  };
  let drag = false;
  cmp.addEventListener('pointerdown', (e) => { drag = true; cmp.setPointerCapture(e.pointerId); stopAuto(); setPos(e.clientX); });
  cmp.addEventListener('pointermove', (e) => drag && setPos(e.clientX));
  cmp.addEventListener('pointerup', () => (drag = false));
  $('#bs-auto').onclick = () => {
    if (autoTimer) return stopAuto();
    $('#bs-auto').textContent = '⏸ Dừng';
    let t = 0;
    autoTimer = setInterval(() => { t += 0.03; const r = cmp.getBoundingClientRect(); setPos(r.left + r.width * (0.5 + 0.48 * Math.sin(t))); }, 16);
  };
  $('#bs-zoom').onclick = () => openLightbox($('#cmp-after').src);
  showBackstage(0);
}
function stopAuto() { clearInterval(autoTimer); autoTimer = null; $('#bs-auto').textContent = '▶ Tự chạy so sánh'; }
function showBackstage(i) {
  bsIndex = i;
  const t = trips[i];
  setImg($('#cmp-after'), t.imageAfter, t, 'Ảnh đã ghép');
  setImg($('#cmp-before'), t.imageBefore, t, 'Ảnh gốc');
  $('#bs-title').innerHTML = `${F(t)} ${esc(t.name)}`;
  $('#bs-psd').textContent = t.psd ? 'File: ' + t.psd : '';
  $('#bs-tech').innerHTML = (t.techniques || []).map((x, k) => `<li style="animation-delay:${k * 80}ms">${esc(x)}</li>`).join('');
}

// ---------- Hộ chiếu ----------
function stamps() { return store.get('stamps', []); }
function addStamp(id) {
  const s = stamps();
  if (s.includes(id)) return;
  s.push(id); store.set('stamps', s);
  renderPassport(id);
  const t = trips.find((x) => x.id === id);
  toast(`Nhận con dấu ${t.name}!`);
  if (trips.every((x) => s.includes(x.id))) setTimeout(() => { confetti(); toast('🎉 Bạn đã sưu tầm đủ con dấu!'); beep(1200, 0.3); }, 600);
}
function renderPassport(fresh) {
  const s = stamps();
  $('#stamps').innerHTML = trips.map((t, i) => {
    const got = s.includes(t.id);
    return `<div class="stamp ${got ? 'got' : ''}" data-id="${t.id}" style="--c:${t.color};--r:${((i * 37) % 24) - 12}deg" ${fresh && fresh !== t.id ? 'data-old' : ''}><div><div class="sf">${F(t)}</div><b>${esc(t.name)}</b>${got ? new Date(t.date).toLocaleDateString('vi-VN') : 'Chưa có dấu'}</div></div>`;
  }).join('');
  $$('.stamp[data-old]').forEach((el) => (el.style.animation = 'none'));
  const n = trips.filter((t) => s.includes(t.id)).length;
  $('#pp-bar').style.width = (n / trips.length) * 100 + '%';
  $('#pp-text').textContent = `${n} / ${trips.length} con dấu`;
  $$('.stamp').forEach((el) => (el.onclick = () => openModal(el.dataset.id)));
}
function initPassport() {
  renderPassport();
  $('#pp-reset').onclick = () => { store.set('stamps', []); renderPassport(); toast('Đã xóa con dấu'); };
}

// ---------- Đố vui ----------
const quiz = { qs: [], i: 0, score: 0, timer: null, left: 10, start: 0 };
function initQuiz() {
  $('#quiz-go').onclick = startQuiz;
  $('#quiz-again').onclick = startQuiz;
  $('#score-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/leaderboard', { method: 'POST', body: { name: $('#score-name').value, score: quiz.score, time: Math.round((Date.now() - quiz.start) / 1000) } });
      store.set('name', $('#score-name').value);
      toast('Đã lưu điểm 🏆');
      $('#score-form').hidden = true;
      loadLeaderboard();
    } catch (err) { toast(err.message, true); }
  };
  loadLeaderboard();
}
function startQuiz() {
  quiz.qs = [...trips].sort(() => Math.random() - 0.5).slice(0, 5);
  quiz.i = 0; quiz.score = 0; quiz.start = Date.now();
  $('#quiz-start').hidden = true; $('#quiz-end').hidden = true; $('#quiz-play').hidden = false;
  $('#score-form').hidden = false; $('#score-name').value = store.get('name', '');
  nextQ();
}
function nextQ() {
  if (quiz.i >= quiz.qs.length) return endQuiz();
  const t = quiz.qs[quiz.i];
  const opts = [t, ...trips.filter((x) => x.id !== t.id).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
  $('#q-index').textContent = `Câu ${quiz.i + 1}/${quiz.qs.length}`;
  $('#q-score').textContent = quiz.score + ' điểm';
  const img = $('#q-img');
  setImg(img, t.imageBefore, t, '');
  $('#q-options').innerHTML = opts.map((o) => `<button data-id="${o.id}">${F(o)} ${esc(o.name)}</button>`).join('');
  quiz.left = 10;
  const tick = () => {
    $('#q-timer').textContent = quiz.left + 's';
    img.style.filter = `blur(${quiz.left * 1.6}px)`;
  };
  tick();
  clearInterval(quiz.timer);
  quiz.timer = setInterval(() => { quiz.left--; tick(); if (quiz.left <= 0) answer(null); }, 1000);
  $$('#q-options button').forEach((b) => (b.onclick = () => answer(b.dataset.id)));
}
function answer(id) {
  clearInterval(quiz.timer);
  const t = quiz.qs[quiz.i];
  $('#q-img').style.filter = 'none';
  $$('#q-options button').forEach((b) => { b.disabled = true; if (b.dataset.id === t.id) b.classList.add('right'); else if (b.dataset.id === id) b.classList.add('wrong'); });
  if (id === t.id) { const pts = 10 + quiz.left; quiz.score += pts; toast(`Chính xác! +${pts}`); beep(990); }
  else { toast(id ? 'Sai rồi! Đáp án: ' + t.name : 'Hết giờ!', true); beep(220, 0.2, 'sawtooth'); }
  $('#q-score').textContent = quiz.score + ' điểm';
  quiz.i++;
  setTimeout(nextQ, 1400);
}
function endQuiz() {
  $('#quiz-play').hidden = true; $('#quiz-end').hidden = false;
  $('#q-final').textContent = quiz.score;
  if (quiz.score >= 70) confetti();
}
async function loadLeaderboard() {
  const l = await api('/api/leaderboard').catch(() => []);
  $('#leaderboard').innerHTML = l.length ? l.map((x) => `<li><b>${esc(x.name)}</b> <span>${x.score}đ · ${x.time}s</span></li>`).join('') : '<li class="muted">Chưa có ai chơi.</li>';
}

// ---------- Sổ lưu bút ----------
let noteColor = '#ffe08a';
async function loadNotes() {
  const l = await api('/api/guestbook').catch(() => []);
  $('#notes').innerHTML = l.length ? l.map((g, i) => `<div class="note" style="background:${g.color};--r:${((i * 53) % 10) - 5}deg;animation-delay:${i * 60}ms"><b>${esc(g.name)}</b><p>${esc(g.text)}</p>${g.wish ? `<span class="wish">✈ Gợi ý: ${esc(g.wish)}</span>` : ''}<time>${ago(g.at)}</time></div>`).join('') : '<p class="muted">Chưa có lời nhắn nào.</p>';
}
function initGuestbook() {
  $('#gb-name').value = store.get('name', '');
  $$('.sw').forEach((s) => (s.onclick = () => { $$('.sw').forEach((x) => x.classList.remove('active')); s.classList.add('active'); noteColor = s.dataset.color; }));
  $('#gb-text').oninput = (e) => ($('#gb-count').textContent = e.target.value.length + '/300');
  $('#gb-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/guestbook', { method: 'POST', body: { name: $('#gb-name').value, text: $('#gb-text').value, wish: $('#gb-wish').value, color: noteColor } });
      store.set('name', $('#gb-name').value);
      $('#gb-text').value = ''; $('#gb-wish').value = ''; $('#gb-count').textContent = '0/300';
      toast('Đã dán lời nhắn lên tường 📌'); beep(880);
      loadNotes(); loadStats(false);
    } catch (err) { toast(err.message, true); }
  };
  loadNotes();
}

// ---------- Khởi động ----------
(async function init() {
  initChrome();
  try {
    trips = (await api('/api/trips?sort=date'));
  } catch {
    document.body.insertAdjacentHTML('afterbegin', '<p style="position:fixed;top:70px;left:0;right:0;z-index:99999;background:#ef4444;color:#fff;text-align:center;padding:.6rem">Không kết nối được server. Hãy mở WebDuLich.sln bằng Visual Studio và bấm F5</p>');
  }
  api('/api/visit', { method: 'POST' }).catch(() => {});
  initHero();
  initMap();
  initToolbar();
  renderCards();
  initModal();
  initLightbox();
  initBackstage();
  initPassport();
  initQuiz();
  initGuestbook();
  setTimeout(() => loadStats(true), 300);
  setTimeout(() => $('#preloader').classList.add('done'), 700);
  const m = location.hash.match(/^#trip=(.+)$/);
  if (m) setTimeout(() => openModal(m[1]), 900);
})();
