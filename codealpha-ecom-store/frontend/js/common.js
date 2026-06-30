const API_URL = `${window.location.origin}/api`;

// Core API caller
async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = {};
  
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const config = {
    method,
    headers,
    credentials: 'include' // crucial for sending/receiving HttpOnly cookies
  };

  if (body) {
    if (body instanceof FormData) {
      config.body = body;
    } else {
      config.body = JSON.stringify(body);
    }
  }

  try {
    const res = await fetch(`${API_URL}${endpoint}`, config);
    
    // Attempt parsing JSON
    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = { success: false, error: 'Failed to parse response' };
    }

    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error.message);
    throw error;
  }
}

// Global loader controllers
function showLoader() {
  const loader = document.getElementById('global-loader');
  if (loader) loader.classList.add('active');
}

function hideLoader() {
  const loader = document.getElementById('global-loader');
  if (loader) loader.classList.remove('active');
}

// Global Toast controller
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = '🔔';
  if (type === 'success') icon = '✅';
  if (type === 'error') icon = '❌';
  if (type === 'warning') icon = '⚠️';

  toast.innerHTML = `
    <div class="toast-content">
      <span class="toast-icon">${icon}</span>
      <span class="toast-msg">${message}</span>
    </div>
    <button class="toast-close">&times;</button>
  `;

  container.appendChild(toast);

  // Close handlers
  const closeBtn = toast.querySelector('.toast-close');
  const dismissToast = () => {
    toast.style.animation = 'slideOut 0.3s forwards';
    setTimeout(() => {
      toast.remove();
    }, 300);
  };

  closeBtn.addEventListener('click', dismissToast);

  // Auto-remove after 4s
  setTimeout(dismissToast, 4000);
}

// Load common layout (Navbar & Footer)
async function renderLayouts() {
  // 1. Injected structures
  const navbarRoot = document.getElementById('navbar-root');
  const footerRoot = document.getElementById('footer-root');
  const loaderRoot = document.getElementById('loader-root');

  if (loaderRoot && !document.getElementById('global-loader')) {
    loaderRoot.innerHTML = `<div id="global-loader"><div class="spinner"></div></div>`;
  }

  // 2. Fetch active auth status
  let user = null;
  try {
    const res = await apiCall('/auth/profile');
    if (res.success) {
      user = res.user;
      localStorage.setItem('user', JSON.stringify(user));
    }
  } catch (error) {
    localStorage.removeItem('user');
  }

  const cartCount = await getCartCountCached(user);

  // 3. Render Navbar
  if (navbarRoot) {
    const currentPath = window.location.pathname;
    const isPage = (pageName) => currentPath.includes(pageName);
    
    let linksHTML = `
      <li><a href="index.html" class="nav-link ${isPage('index') || currentPath === '/' ? 'active' : ''}">Home</a></li>
      <li><a href="products.html" class="nav-link ${isPage('products.html') && !isPage('details') ? 'active' : ''}">Products</a></li>
    `;

    if (user) {
      linksHTML += `
        <li><a href="orders.html" class="nav-link ${isPage('orders') ? 'active' : ''}">Orders</a></li>
        <li><a href="profile.html" class="nav-link ${isPage('profile') ? 'active' : ''}">Profile</a></li>
      `;
      if (user.role === 'admin') {
        linksHTML += `<li><a href="admin.html" class="nav-link ${isPage('admin') ? 'active' : ''}" style="color: var(--accent-color); font-weight: 600;">Admin Panel</a></li>`;
      }
    }

    let actionsHTML = '';
    if (user) {
      actionsHTML = `
        <a href="cart.html" class="cart-icon-btn" title="View Cart">
          <span>🛒</span>
          <span class="cart-badge" id="cart-badge-count">${cartCount}</span>
        </a>
        <button id="logout-nav-btn" class="btn-auth" style="background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary);">Logout</button>
      `;
    } else {
      actionsHTML = `
        <a href="login.html" class="btn-auth">Login / Register</a>
      `;
    }

    navbarRoot.innerHTML = `
      <header class="header">
        <div class="container navbar">
          <a href="index.html" class="nav-brand">🛍️ CodeAlpha<span>Store</span></a>
          <ul class="nav-links">
            ${linksHTML}
          </ul>
          <div class="nav-actions">
            <div class="search-container">
              <form action="products.html" method="GET">
                <button type="submit" class="search-icon-btn">🔍</button>
                <input type="text" name="search" placeholder="Search products..." class="search-input" value="${new URLSearchParams(window.location.search).get('search') || ''}">
              </form>
            </div>
            ${actionsHTML}
          </div>
        </div>
      </header>
    `;

    // Bind logout action
    const logoutBtn = document.getElementById('logout-nav-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        showLoader();
        try {
          await apiCall('/auth/logout', 'POST');
          localStorage.removeItem('user');
          showToast('Logged out successfully', 'success');
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 1000);
        } catch (e) {
          showToast('Failed to logout', 'error');
          hideLoader();
        }
      });
    }
  }

  // 4. Render Footer
  if (footerRoot) {
    footerRoot.innerHTML = `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-logo">🛍️ CodeAlpha Store</div>
              <p class="footer-desc">Your ultimate destination for quality items. Experience lightning fast delivery and premium customer care.</p>
            </div>
            <div>
              <h3 class="footer-title">Quick Links</h3>
              <ul class="footer-links">
                <li><a href="index.html" class="footer-link">Home</a></li>
                <li><a href="products.html" class="footer-link">All Products</a></li>
                <li><a href="cart.html" class="footer-link">Shopping Cart</a></li>
              </ul>
            </div>
            <div>
              <h3 class="footer-title">Categories</h3>
              <ul class="footer-links">
                <li><a href="products.html?category=Electronics" class="footer-link">Electronics</a></li>
                <li><a href="products.html?category=Footwear" class="footer-link">Footwear</a></li>
                <li><a href="products.html?category=Accessories" class="footer-link">Accessories</a></li>
              </ul>
            </div>
            <div>
              <h3 class="footer-title">Contact Us</h3>
              <ul class="footer-links">
                <li class="footer-link">📍 123 Main St, New York</li>
                <li class="footer-link">📞 +1 555 123 4567</li>
                <li class="footer-link">✉️ support@codealpha.com</li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <p>&copy; ${new Date().getFullYear()} CodeAlpha Store. All rights reserved.</p>
          </div>
        </div>
      </footer>
    `;
  }
}

// Helpers for caching/managing cart count
async function getCartCountCached(user) {
  if (!user) return 0;
  try {
    const res = await apiCall('/cart');
    if (res.success && res.cart && res.cart.products) {
      return res.cart.products.reduce((acc, item) => acc + item.quantity, 0);
    }
  } catch (e) {
    return 0;
  }
  return 0;
}

// Global page initializer
document.addEventListener('DOMContentLoaded', renderLayouts);
