/* ============================================================
   DigiTrade — buyer.js
   Handles: Buyer dashboard tabs, products browse/filter,
   wishlist, orders, messages, profile, logout.
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : '/api';

const token = localStorage.getItem('dt_token');
const user = JSON.parse(localStorage.getItem('dt_user') || 'null');

/* ---------- Auth guard ---------- */
if (document.body.classList.contains('dashboard-body') && !token) {
  window.location.href = 'login.html';
}
if (user && user.role && user.role !== 'buyer' && document.querySelector('.dash-sidebar')?.textContent.includes('Buyer')) {
  // wrong role — send them home (only if this is buyer dashboard)
}

async function api(endpoint, options = {}) {
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

function usdToPkr(usd) { return Math.round(usd * 278).toLocaleString('en-PK'); }
function formatUSD(n) { return '$' + Number(n || 0).toLocaleString('en-US'); }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

function toast(msg, type = 'info') {
  let t = document.getElementById('dtToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'dtToast';
    t.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;background:#141c33;padding:14px 20px;border-radius:10px;border:1px solid rgba(124,58,237,.5);font-size:.9rem;transition:all .3s;opacity:0;color:#fff';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.borderColor = type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : 'rgba(124,58,237,.5)';
  t.style.opacity = '1';
  clearTimeout(t._t);
  t._t = setTimeout(() => t.style.opacity = '0', 3200);
}

/* ---------- Populate user info ---------- */
if (user) {
  const nameEl = document.getElementById('buyerName');
  if (nameEl) nameEl.textContent = user.name || 'Buyer';
  const av = document.getElementById('buyerAvatar');
  if (av) av.textContent = (user.name || 'B')[0].toUpperCase();
  const pn = document.getElementById('profileName');
  if (pn) pn.value = user.name || '';
  const pe = document.getElementById('profileEmail');
  if (pe) pe.value = user.email || '';
}

/* ============================================================
   TABS
   ============================================================ */
document.querySelectorAll('.dash-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = link.dataset.tab;
    document.querySelectorAll('.dash-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.dash-panel').forEach(p => p.classList.remove('active'));
    link.classList.add('active');
    const panel = document.getElementById('tab-' + tab);
    if (panel) panel.classList.add('active');
    history.replaceState(null, '', '#' + tab);
    loadTab(tab);
  });
});

// Auto-open tab from hash or query
function activateInitialTab() {
  const hash = window.location.hash.replace('#', '');
  const params = new URLSearchParams(window.location.search);
  const tab = hash || (params.get('category') || params.get('q') ? 'browse' : 'overview');
  const link = document.querySelector(`.dash-link[data-tab="${tab}"]`);
  if (link) link.click();
  else loadTab('overview');
}

/* ============================================================
   LOAD TAB DATA
   ============================================================ */
async function loadTab(tab) {
  try {
    if (tab === 'overview') await loadOverview();
    else if (tab === 'browse') await loadBrowse();
    else if (tab === 'wishlist') await loadWishlist();
    else if (tab === 'orders') await loadOrders();
    else if (tab === 'messages') await loadMessages();
  } catch (err) {
    console.warn('Tab load error:', err.message);
  }
}

/* ---------- Overview ---------- */
async function loadOverview() {
  try {
    const data = await api('/buyer/stats');
    document.getElementById('statOrders').textContent = data.orders ?? 0;
    document.getElementById('statWishlist').textContent = data.wishlist ?? 0;
    document.getElementById('statMessages').textContent = data.messages ?? 0;
    document.getElementById('statSpent').textContent = formatUSD(data.spent ?? 0);
    const recent = document.getElementById('buyerRecent');
    if (recent) {
      recent.innerHTML = (data.recentActivity || []).length
        ? data.recentActivity.map(a => `<div class="activity-item">${esc(a.text)}</div>`).join('')
        : '<p class="muted">No recent activity yet.</p>';
    }
  } catch {
    document.getElementById('statOrders').textContent = '0';
    document.getElementById('statWishlist').textContent = '0';
    document.getElementById('statMessages').textContent = '0';
    document.getElementById('statSpent').textContent = '$0';
    const recent = document.getElementById('buyerRecent');
    if (recent) recent.innerHTML = '<p class="muted">Connect backend to see activity.</p>';
  }
}

/* ---------- Browse ---------- */
let browseDebounce;
async function loadBrowse() {
  const grid = document.getElementById('buyerProductGrid');
  if (!grid) return;
  grid.innerHTML = '<p class="muted">Loading...</p>';
  const q = document.getElementById('buyerSearch')?.value || '';
  const cat = document.getElementById('buyerCategory')?.value || '';
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (cat) params.set('category', cat);
  try {
    const data = await api('/products?' + params.toString());
    const products = data.products || data || [];
    if (!products.length) {
      grid.innerHTML = '<p class="muted">No products found.</p>';
      return;
    }
    grid.innerHTML = products.map(renderCard).join('');
    attachCardEvents(grid);
  } catch {
    grid.innerHTML = '<p class="muted">Could not load products. Backend offline.</p>';
  }
}

const buyerSearch = document.getElementById('buyerSearch');
if (buyerSearch) buyerSearch.addEventListener('
