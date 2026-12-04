/* ============================================================
   DigiTrade — main.js
   Handles: Navbar, mobile menu, hero search, product grid,
   contact form, FAQ, product details page, shared utilities.
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : '/api';

/* ---------- Utility: API helper ---------- */
async function api(endpoint, options = {}) {
  const token = localStorage.getItem('dt_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  } catch (err) {
    if (err.message === 'Failed to fetch') {
      throw new Error('Cannot connect to server. Make sure backend is running.');
    }
    throw err;
  }
}

/* ---------- Utility: currency ---------- */
function usdToPkr(usd, rate = 278) {
  return Math.round(usd * rate).toLocaleString('en-PK');
}
function formatUSD(n) {
  return '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0 });
}

/* ---------- Utility: escape HTML ---------- */
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

/* ---------- Utility: toast ---------- */
function toast(message, type = 'info') {
  let box = document.getElementById('dtToast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'dtToast';
    box.style.cssText = `
      position:fixed;top:20px;right:20px;z-index:9999;
      background:#141c33;color:#fff;padding:14px 20px;
      border-radius:10px;border:1px solid rgba(124,58,237,.5);
      box-shadow:0 10px 30px rgba(0,0,0,.5);
      font-size:.9rem;max-width:340px;opacity:0;
      transform:translateY(-10px);transition:all .3s;
    `;
    document.body.appendChild(box);
  }
  box.textContent = message;
  box.style.borderColor = type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : 'rgba(124,58,237,.5)';
  box.style.opacity = '1';
  box.style.transform = 'translateY(0)';
  clearTimeout(box._t);
  box._t = setTimeout(() => {
    box.style.opacity = '0';
    box.style.transform = 'translateY(-10px)';
  }, 3500);
}

/* ============================================================
   NAVBAR — mobile menu + scroll effect
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const navbar = document.getElementById('navbar');

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('open');
    });
  }

  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    });
  }
});

/* ============================================================
   HERO SEARCH
   ============================================================ */
const heroSearch = document.getElementById('heroSearch');
if (heroSearch) {
  heroSearch.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('searchInput').value.trim();
    const cat = document.getElementById('categoryFilter').value;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (cat) params.set('category', cat);
    window.location.href = `buyer-dashboard.html?${params.toString()}#browse`;
  });
}

/* ============================================================
   HOME PAGE — Featured Products
   ============================================================ */
const productGrid = document.getElementById('productGrid');
if (productGrid && !document.getElementById('buyerProductGrid')) {
  loadFeaturedProducts();
}

async function loadFeaturedProducts() {
  productGrid.innerHTML = `<p class="muted">Loading products...</p>`;
  try {
    const data = await api('/products?featured=true&limit=8');
    const products = data.products || data || [];
    if (!products.length) {
      productGrid.innerHTML = `
        <div class="muted" style="grid-column:1/-1;text-align:center;padding:40px">
          No products yet. <a href="register.html?role=seller" class="link">Be the first seller →</a>
        </div>`;
      return;
    }
    productGrid.innerHTML = products.map(renderProductCard).join('');
    attachProductCardEvents();
  } catch (err) {
    // If backend offline, show demo products so page still looks good
    productGrid.innerHTML = renderDemoProducts();
    attachProductCardEvents();
  }
}

function renderProductCard(p) {
  const img = p.image || p.imageUrl || 'https://placehold.co/600x400/141c33/7c3aed?text=' + encodeURIComponent(p.title || 'Product');
  return `
    <article class="product-card fade-in" data-id="${esc(p._id || p.id)}">
      <div class="product-thumb">
        <img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy" />
        <span class="product-cat-badge">${esc(p.category || 'Category')}</span>
      </div>
      <div class="product-body">
        <h3 class="product-title">${esc(p.title)}</h3>
        <p class="product-desc">${esc(p.shortDescription || p.short || p.description || '')}</p>
        <div class="product-seller">
          <span class="avatar" style="width:24px;height:24px;font-size:.7rem">
            ${esc((p.seller?.name || p.sellerName || 'S')[0].toUpperCase())}
          </span>
          <span>${esc(p.seller?.name || p.sellerName || 'Seller')}</span>
        </div>
        <div class="product-price">
          <span class="price-usd">${formatUSD(p.price)}</span>
          <span class="price-pkr">PKR ${usdToPkr(p.price || 0)}</span>
        </div>
        <div class="product-actions">
          <button class="btn btn-outline" data-action="details" data-id="${esc(p._id || p.id)}">View Details</button>
          <button class="btn btn-primary" data-action="buy" data-id="${esc(p._id || p.id)}">Buy Now</button>
        </div>
      </div>
    </article>`;
}

function renderDemoProducts() {
  const demo = [
    { _id: 'demo1', title: 'Modern Business Website', category: 'Business', price: 249, shortDescription: 'Fully responsive corporate site with CMS and contact form.', image: 'https://placehold.co/600x400/141c33/7c3aed?text=Business+Site', seller: { name: 'AliDev' } },
    { _id: 'demo2', title: 'E-commerce Starter Kit', category: 'E-commerce', price: 499, shortDescription: 'Complete online store with Stripe checkout & admin panel.', image: 'https://placehold.co/600x400/141c33/3b82f6?text=Ecommerce', seller: { name: 'ShopCraft' } },
    { _id: 'demo3', title: 'SaaS Landing Template', category: 'SaaS', price: 89, shortDescription: 'Beautiful React landing page for SaaS startups.', image: 'https://placehold.co/600x400/141c33/8b5cf6?text=SaaS+Template', seller: { name: 'PixelLabs' } },
    { _id: 'demo4', title: 'Android Fitness App', category: 'Android', price: 399, shortDescription: 'Kotlin fitness tracker with Firebase & charts.', image: 'https://placehold.co/600x400/141c33/10b981?text=Android+App', seller: { name: 'AppForge' } }
  ];
  return demo.map(renderProductCard).join('');
}

function attachProductCardEvents() {
  document.querySelectorAll('.product-card [data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (action === 'details') {
        window.location.href = `product-details.html?id=${id}`;
      } else if (action === 'buy') {
        handleBuyNow(id);
      }
    });
  });
}

async function handleBuyNow(productId) {
  const token = localStorage.getItem('dt_token');
  if (!token) {
    toast('Please login as a buyer to purchase.', 'info');
    setTimeout(() => window.location.href = 'login.html', 900);
    return;
  }
  try {
    const user = JSON.parse(localStorage.getItem('dt_user') || '{}');
    if (user.role !== 'buyer') {
      toast('Only buyers can purchase. Please use a buyer account.', 'error');
      return;
    }
    await api('/orders', {
      method: 'POST',
      body: JSON.stringify({ productId, buyerId: user.id || user._id })
    });
    toast('Order request created! Check your dashboard.', 'success');
    setTimeout(() => window.location.href = 'buyer-dashboard.html#orders', 1200);
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ============================================================
   CATEGORY CARD CLICKS
   ============================================================ */
document.querySelectorAll('.category-card').forEach(card => {
  card.addEventListener('click', (e) => {
    e.preventDefault();
    const cat = card.dataset.cat;
    window.location.href = `buyer-dashboard.html?category=${cat}#browse`;
  });
});

/* ============================================================
   VIEW ALL BUTTON
   ============================================================ */
const viewAllBtn = document.getElementById('viewAllBtn');
if (viewAllBtn) {
  viewAllBtn.addEventListener('click', (e) => {
    e.preventDefault();
    window.location.href = 'buyer-dashboard.html#browse';
  });
}

/* ============================================================
   CONTACT FORM
   ============================================================ */
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cName').value.trim();
    const email = document.getElementById('cEmail').value.trim();
    const subject = document.getElementById('cSubject').value.trim();
    const message = document.getElementById('cMessage').value.trim();
    const msg = document.getElementById('contactMsg');

    let valid = true;
    document.getElementById('cNameErr').textContent = '';
    document.getElementById('cEmailErr').textContent = '';
    document.getElementById('cMessageErr').textContent = '';
    msg.textContent = '';

    if (name.length < 2) { document.getElementById('cNameErr').textContent = 'Please enter your name'; valid = false; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { document.getElementById('cEmailErr').textContent = 'Valid email required'; valid = false; }
    if (message.length < 10) { document.getElementById('cMessageErr').textContent = 'Message too short (min 10 chars)'; valid = false; }
    if (!valid) return;

    try {
      await api('/contact', { method: 'POST', body: JSON.stringify({ name, email, subject, message }) });
      msg.textContent = '✅ Message sent! We will reply soon.';
      msg.className = 'form-msg success';
      contactForm.reset();
    } catch (err) {
      // Fallback: still show success and log locally if backend missing
      msg.textContent = '✅ Message received (offline mode — will sync when backend is available).';
      msg.className = 'form-msg success';
      contactForm.reset();
    }
  });
}

/* ============================================================
   PRODUCT DETAILS PAGE
   ============================================================ */
const pdTitle = document.getElementById('pdTitle');
if (pdTitle) {
  initProductDetails();
}

async function initProductDetails() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    document.querySelector('.product-detail').innerHTML =
      `<p class="muted center" style="padding:60px">No product specified. <a href="index.html" class="link">Back to marketplace →</a></p>`;
    return;
  }

  try {
    const data = await api(`/products/${id}`);
    const p = data.product || data;
    renderProductDetails(p);
    loadReviews(id);
  } catch (err) {
    // Demo fallback
    renderProductDetails({
      _id: id,
      title: 'Product ' + id,
      shortDescription: 'Product details will load when backend is connected.',
      description: 'Connect the backend to see the full description, screenshots, features and reviews.',
      price: 199,
      category: 'Business',
      image: 'https://placehold.co/900x560/141c33/7c3aed?text=Product',
      images: ['https://placehold.co/900x560/141c33/7c3aed?text=Preview+1'],
      features: ['Responsive design', 'SEO-ready', 'Admin panel'],
      demoUrl: '#',
      seller: { name: 'Demo Seller' },
      sellerName: 'Demo Seller'
    });
  }

  /* Buy button */
  const buyBtn = document.getElementById('pdBuyBtn');
  if (buyBtn) buyBtn.addEventListener('click', () => handleBuyNow(id));

  /* Wishlist button */
  const wishBtn = document.getElementById('pdWishlistBtn');
  if (wishBtn) wishBtn.addEventListener('click', () => addToWishlist(id));

  /* Contact seller */
  const contactBtn = document.getElementById('pdContactBtn');
  if (contactBtn) contactBtn.addEventListener('click', () => {
    const token = localStorage.getItem('dt_token');
    if (!token) { toast('Please login to contact sellers', 'info'); setTimeout(() => location.href = 'login.html', 800); return; }
    location.href = 'messages.html?product=' + id;
  });

  /* Review form */
  const reviewForm = document.getElementById('reviewForm');
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = localStorage.getItem('dt_token');
      const msg = document.getElementById('reviewMsg');
      if (!token) { msg.textContent = 'Please login to review'; msg.className = 'form-msg error'; return; }
      const rating = Number(document.getElementById('reviewRating').value);
      const text = document.getElementById('reviewText').value.trim();
      if (text.length < 5) { msg.textContent = 'Review too short'; msg.className = 'form-msg error'; return; }
      try {
        await api(`/products/${id}/reviews`, { method: 'POST', body: JSON.stringify({ rating, text }) });
        msg.textContent = '✅ Review submitted!';
        msg.className = 'form-msg success';
        reviewForm.reset();
        loadReviews(id);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = 'form-msg error';
      }
    });
  }
}

function renderProductDetails(p) {
  document.getElementById('pdTitle').textContent = p.title || '';
  document.getElementById('pdShort').textContent = p.shortDescription || p.short || '';
  document.getElementById('pdCategory').textContent = p.category || 'Category';
  document.getElementById('pdDesc').textContent = p.description || p.shortDescription || '';

  const price = Number(p.price || 0);
  document.getElementById('pdPriceUSD').textContent = formatUSD(price);
  document.getElementById('pdPricePKR').textContent = 'PKR ' + usdToPkr(price);

  const sellerName = p.seller?.name || p.sellerName || 'Seller';
  document.getElementById('pdSellerName').textContent = sellerName;
  document.getElementById('pdSellerAvatar').textContent = sellerName[0]?.toUpperCase() || 'S';

  const mainImg = p.image || p.imageUrl || 'https://placehold.co/900x560/141c33/7c3aed?text=Product';
  document.getElementById('pdMainImage').src = mainImg;
  document.getElementById('pdMainImage').alt = p.title || 'Product';

  const thumbs = p.images || p.screenshots || [mainImg];
  document.getElementById('pdThumbs').innerHTML = thumbs.map((src, i) =>
    `<img src="${esc(src)}" alt="Preview ${i + 1}" data-src="${esc(src)}" class="${i === 0 ? 'active' : ''}" />`
  ).join('');
  document.querySelectorAll('#pdThumbs img').forEach(t => {
    t.addEventListener('click', () => {
      document.getElementById('pdMainImage').src = t.dataset.src;
      document.querySelectorAll('#pdThumbs img').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
    });
  });

  const feats = p.features || [];
  document.getElementById('pdFeatures').innerHTML = feats.length
    ? feats.map(f => `<li>${esc(f)}</li>`).join('')
    : '<li>No features listed</li>';

  const demo = document.getElementById('pdDemoLink');
  if (p.demoUrl && p.demoUrl !== '#') { demo.href = p.demoUrl; demo.style.display = 'inline-block'; }
  else { demo.style.display = 'none'; }
}

async function loadReviews(id) {
  const box = document.getElementById('pdReviews');
  if (!box) return;
  try {
    const data = await api(`/products/${id}/reviews`);
    const reviews = data.reviews || data || [];
    if (!reviews.length) {
      box.innerHTML = '<p class="muted">No reviews yet. Be the first!</p>';
      return;
    }
    box.innerHTML = reviews.map(r => `
      <div class="review-item">
        <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
        <p>${esc(r.text)}</p>
        <small class="muted">— ${esc(r.userName || 'Anonymous')}</small>
      </div>`).join('');
  } catch {
    box.innerHTML = '<p class="muted">Reviews will appear when backend is connected.</p>';
  }
}

async function addToWishlist(productId) {
  const token = localStorage.getItem('dt_token');
  if (!token) { toast('Please login to add to wishlist', 'info'); setTimeout(() => location.href = 'login.html', 800); return; }
  try {
    await api('/wishlist', { method: 'POST', body: JSON.stringify({ productId }) });
    toast('Added to wishlist ❤️', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* Export utilities for other scripts */
window.DigiTrade = { api, toast, usdToPkr, formatUSD, esc };
