const ZONE_META = {
  central: { label: 'Central', color: '#8B6BFF' },
  north:   { label: 'North',   color: '#33B27A' },
  south:   { label: 'South',   color: '#F2A93B' },
  east:    { label: 'East',    color: '#4FB8D6' },
  west:    { label: 'West',    color: '#E8698A' },
};
const zoneColor = id => (ZONE_META[id] || {}).color || '#888';
const zoneLabel = id => (ZONE_META[id] || {}).label || id;

let activeZone = 'all';
let query = '';
let showFavOnly = false;
let totalCount = 0;

const rowsEl = document.getElementById('rows');
const statusText = document.getElementById('statusText');
const zoneTabsEl = document.getElementById('zoneTabs');
const favToggle = document.getElementById('favToggle');
const favCountEl = document.getElementById('favCount');
const searchInput = document.getElementById('searchInput');

/* ---------------- API helpers ---------------- */
async function apiGet(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}
async function apiPost(path) {
  const res = await fetch(path, { method: 'POST' });
  if (!res.ok) throw new Error(`POST ${path} failed: ${res.status}`);
  return res.json();
}
async function apiDelete(path) {
  const res = await fetch(path, { method: 'DELETE' });
  if (!res.ok) throw new Error(`DELETE ${path} failed: ${res.status}`);
  return res.json();
}

/* ---------------- Zone tabs ---------------- */
async function buildZoneTabs() {
  const zones = await apiGet('/api/zones');
  totalCount = zones.reduce((sum, z) => sum + z.count, 0);

  const all = document.createElement('button');
  all.className = 'zone-btn active';
  all.textContent = `All zones`;
  all.dataset.zone = 'all';
  zoneTabsEl.appendChild(all);

  zones.forEach(z => {
    const btn = document.createElement('button');
    btn.className = 'zone-btn';
    btn.dataset.zone = z.zone;
    btn.innerHTML = `<span class="zone-dot" style="background:${zoneColor(z.zone)}"></span>${zoneLabel(z.zone)} (${z.count})`;
    zoneTabsEl.appendChild(btn);
  });

  zoneTabsEl.addEventListener('click', e => {
    const btn = e.target.closest('.zone-btn');
    if (!btn) return;
    activeZone = btn.dataset.zone;
    [...zoneTabsEl.children].forEach(c => c.classList.toggle('active', c === btn));
    fetchAndRender();
  });
}

/* ---------------- Flap digit animation ---------------- */
const FLAP_CHARS = '0123456789';
function animateFlap(el, finalChar, delay) {
  let ticks = 5;
  let i = 0;
  setTimeout(function step() {
    if (i < ticks) {
      el.textContent = FLAP_CHARS[Math.floor(Math.random() * 10)];
      i++;
      setTimeout(step, 45);
    } else {
      el.textContent = finalChar;
    }
  }, delay);
}

/* ---------------- Favorite toggling ---------------- */
async function toggleFavorite(code, isFav, starEl) {
  starEl.disabled = true;
  try {
    if (isFav) {
      await apiDelete(`/api/favorites/${code}`);
    } else {
      await apiPost(`/api/favorites/${code}`);
    }
  } catch (err) {
    console.error(err);
  }
  await fetchAndRender();
}

/* ---------------- Fetch + render ---------------- */
async function fetchAndRender() {
  const params = new URLSearchParams();
  if (query) params.set('search', query);
  if (activeZone !== 'all') params.set('zone', activeZone);
  if (showFavOnly) params.set('favoritesOnly', 'true');

  let list = [];
  try {
    list = await apiGet(`/api/pincodes?${params.toString()}`);
  } catch (err) {
    statusText.textContent = 'Could not reach the API — is the server running?';
    rowsEl.innerHTML = '';
    console.error(err);
    return;
  }

  const favCount = showFavOnly ? list.length : (await apiGet('/api/pincodes?favoritesOnly=true')).length;
  favCountEl.textContent = favCount;

  statusText.innerHTML = `Showing <span class="count">${list.length}</span> of ${totalCount} localities`;
  rowsEl.innerHTML = '';

  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = showFavOnly
      ? `<div class="big">No saved localities yet</div>Tap the ★ next to any row to pin it here.`
      : `<div class="big">No match on the board</div>Try a different spelling, or search by the 6-digit code.`;
    rowsEl.appendChild(empty);
    return;
  }

  list.forEach((entry, idx) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.animationDelay = idx * 25 + 'ms';

    const flap = document.createElement('div');
    flap.className = 'flap';
    const digitEls = [];
    for (let d = 0; d < 6; d++) {
      const box = document.createElement('div');
      box.className = 'flap-digit';
      box.textContent = '0';
      flap.appendChild(box);
      digitEls.push(box);
    }

    const body = document.createElement('div');
    body.className = 'row-body';
    body.innerHTML = `
      <div class="row-areas">${entry.areas.join(', ')}</div>
      <div class="row-meta"><span class="zone-dot" style="background:${zoneColor(entry.zone)}"></span>${zoneLabel(entry.zone)} Bengaluru</div>
    `;

    const star = document.createElement('button');
    star.className = 'star-btn' + (entry.favorite ? ' saved' : '');
    star.type = 'button';
    star.textContent = entry.favorite ? '★' : '☆';
    star.setAttribute('aria-label', 'Toggle favorite for ' + entry.code);
    star.addEventListener('click', () => toggleFavorite(entry.code, entry.favorite, star));

    row.appendChild(flap);
    row.appendChild(body);
    row.appendChild(star);
    rowsEl.appendChild(row);

    entry.code.split('').forEach((ch, i) => animateFlap(digitEls[i], ch, idx * 25 + i * 30));
  });
}

/* ---------------- Events ---------------- */
let debounceTimer;
searchInput.addEventListener('input', e => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    query = e.target.value.trim();
    fetchAndRender();
  }, 180);
});

favToggle.addEventListener('click', () => {
  showFavOnly = !showFavOnly;
  favToggle.classList.toggle('active', showFavOnly);
  fetchAndRender();
});

/* ---------------- Init ---------------- */
(async function init() {
  await buildZoneTabs();
  await fetchAndRender();
})();
