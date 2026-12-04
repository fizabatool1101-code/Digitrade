/* ============================================================
   DigiTrade — auth.js
   Handles: Login, Register (buyer/seller), Forgot password,
   validation, role selection, session storage.
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : '/api';

async function api(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

function showMsg(elId, message, type = 'error') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = 'form-msg ' + type;
}

function clearErrs(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

/* ---------- Password visibility toggle ---------- */
document.querySelectorAll('.toggle-pw').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    if (!target) return;
    const isPw = target.type === 'password';
    target.type = isPw ? 'text' : 'password';
    btn.textContent = isPw ? '🙈' : '👁';
  });
});

/* ============================================================
   LOGIN
   ============================================================ */
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrs(['loginEmailErr', 'loginPasswordErr']);
    showMsg('loginMsg', '');

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    let valid = true;
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      document.getElementById('loginEmailErr').textContent = 'Valid email required';
      valid = false;
    }
    if (password.length < 6) {
      document.getElementById('loginPasswordErr').textContent = 'Password must be at least 6 characters';
      valid = false;
    }
    if (!valid) return;

    const btn = loginForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      localStorage.setItem('dt_token', data.token);
      localStorage.setItem('dt_user', JSON.stringify(data.user));

      showMsg('loginMsg', '✅ Login successful! Redirecting...', 'success');

      // Redirect based on role
      setTimeout(() => {
        if (data.user.role === 'buyer') window.location.href = 'buyer-dashboard.html';
        else if (data.user.role === 'seller') window.location.href = 'seller-dashboard.html';
        else if (data.user.role === 'admin') window.location.href = 'admin-dashboard.html';
        else window.location.href = 'index.html';
      }, 800);
    } catch (err) {
      showMsg('loginMsg', err.message || 'Login failed. Check your credentials.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

/* ============================================================
   REGISTER
   ============================================================ */
const roleSwitch = document.getElementById('roleSwitch');
const roleField = document.getElementById('roleField');

// Preselect role from URL (?role=seller)
const urlParams = new URLSearchParams(window.location.search);
const presetRole = urlParams.get('role');
if (presetRole === 'seller' && roleSwitch) {
  roleSwitch.querySelectorAll('.role-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.role === 'seller');
  });
  if (roleField) roleField.value = 'seller';
}

if (roleSwitch) {
  roleSwitch.querySelectorAll('.role-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      roleSwitch.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (roleField) roleField.value = btn.dataset.role;
    });
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrs(['regNameErr', 'regEmailErr', 'regPasswordErr', 'regConfirmErr', 'agreeErr']);
    showMsg('registerMsg', '');

    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirm').value;
    const role = document.getElementById('roleField').value;
    const agreed = document.getElementById('agreeTerms').checked;

    let valid = true;
    if (name.length < 2) { document.getElementById('regNameErr').textContent = 'Name required'; valid = false; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { document.getElementById('regEmailErr').textContent = 'Valid email required'; valid = false; }
    if (password.length < 8) { document.getElementById('regPasswordErr').textContent = 'Min 8 characters'; valid = false; }
    if (password !== confirm) { document.getElementById('regConfirmErr').textContent = 'Passwords do not match'; valid = false; }
    if (!agreed) { document.getElementById('agreeErr').textContent = 'You must accept the terms'; valid = false; }
    if (!valid) return;

    const btn = registerForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role })
      });

      localStorage.setItem('dt_token', data.token);
      localStorage.setItem('dt_user', JSON.stringify(data.user));

      showMsg('registerMsg', '✅ Account created! Redirecting...', 'success');

      setTimeout(() => {
        if (role === 'seller') window.location.href = 'seller-dashboard.html';
        else window.location.href = 'buyer-dashboard.html';
      }, 900);
    } catch (err) {
      showMsg('registerMsg', err.message || 'Registration failed.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

/* ============================================================
   FORGOT PASSWORD
   ============================================================ */
const forgotForm = document.getElementById('forgotForm');
if (forgotForm) {
  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    document.getElementById('forgotEmailErr').textContent = '';
    showMsg('forgotMsg', '');

    const email = document.getElementById('forgotEmail').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      document.getElementById('forgotEmailErr').textContent = 'Valid email required';
      return;
    }

    const btn = forgotForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Sending...';
    btn.disabled = true;

    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      showMsg('forgotMsg', '✅ If the email exists, a reset link has been sent.', 'success');
      forgotForm.reset();
    } catch (err) {
      showMsg('forgotMsg', err.message, 'error');
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

/* ============================================================
   LOGOUT (shared)
   ============================================================ */
document.querySelectorAll('#logoutBtn').forEach(btn => {
  btn.addEventListener('click', async () => {
    try {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
    } finally {
      localStorage.removeItem('dt_token');
      localStorage.removeItem('dt_user');
      window.location.href = 'index.html';
    }
  });
});
