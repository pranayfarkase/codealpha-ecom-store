let activeFilters = {
  search: '',
  category: 'All',
  minPrice: '',
  maxPrice: '',
  sortBy: 'newest',
  page: 1,
  limit: 6
};

let searchDebounceTimer;
let priceDebounceTimer;

document.addEventListener('DOMContentLoaded', () => {
  // Read initial query params from URL
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('search')) {
    activeFilters.search = urlParams.get('search');
    document.getElementById('filter-search').value = activeFilters.search;
  }
  if (urlParams.get('category')) {
    activeFilters.category = urlParams.get('category');
    updateCategoryUI(activeFilters.category);
  }
  if (urlParams.get('sortBy')) {
    activeFilters.sortBy = urlParams.get('sortBy');
    document.getElementById('sort-select').value = activeFilters.sortBy;
  }

  // Setup event listeners
  setupListeners();

  // Initial fetch
  fetchFilteredProducts();
});

function setupListeners() {
  // Search input
  const searchInput = document.getElementById('filter-search');
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      activeFilters.search = e.target.value.trim();
      activeFilters.page = 1;
      fetchFilteredProducts();
    }, 400);
  });

  // Category filters
  const categoryItems = document.querySelectorAll('.category-filter-item');
  categoryItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const selectedCat = e.target.getAttribute('data-category');
      activeFilters.category = selectedCat;
      activeFilters.page = 1;
      updateCategoryUI(selectedCat);
      fetchFilteredProducts();
    });
  });

  // Price inputs
  const minPriceInput = document.getElementById('filter-min-price');
  const maxPriceInput = document.getElementById('filter-max-price');

  const onPriceChange = () => {
    clearTimeout(priceDebounceTimer);
    priceDebounceTimer = setTimeout(() => {
      activeFilters.minPrice = minPriceInput.value;
      activeFilters.maxPrice = maxPriceInput.value;
      activeFilters.page = 1;
      fetchFilteredProducts();
    }, 500);
  };

  minPriceInput.addEventListener('input', onPriceChange);
  maxPriceInput.addEventListener('input', onPriceChange);

  // Sort change
  const sortSelect = document.getElementById('sort-select');
  sortSelect.addEventListener('change', (e) => {
    activeFilters.sortBy = e.target.value;
    activeFilters.page = 1;
    fetchFilteredProducts();
  });

  // Reset Filters
  const resetBtn = document.getElementById('btn-reset-filters');
  resetBtn.addEventListener('click', () => {
    activeFilters = {
      search: '',
      category: 'All',
      minPrice: '',
      maxPrice: '',
      sortBy: 'newest',
      page: 1,
      limit: 6
    };

    document.getElementById('filter-search').value = '';
    document.getElementById('filter-min-price').value = '';
    document.getElementById('filter-max-price').value = '';
    document.getElementById('sort-select').value = 'newest';
    updateCategoryUI('All');
    
    // Clear URL query params
    window.history.pushState({}, document.title, window.location.pathname);

    fetchFilteredProducts();
  });
}

function updateCategoryUI(selectedCat) {
  const categoryItems = document.querySelectorAll('.category-filter-item');
  categoryItems.forEach(item => {
    if (item.getAttribute('data-category') === selectedCat) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
}

async function fetchFilteredProducts() {
  showLoader();
  try {
    // Build query string
    const params = new URLSearchParams();
    if (activeFilters.search) params.append('search', activeFilters.search);
    if (activeFilters.category && activeFilters.category !== 'All') params.append('category', activeFilters.category);
    if (activeFilters.minPrice) params.append('minPrice', activeFilters.minPrice);
    if (activeFilters.maxPrice) params.append('maxPrice', activeFilters.maxPrice);
    if (activeFilters.sortBy) params.append('sortBy', activeFilters.sortBy);
    params.append('page', activeFilters.page);
    params.append('limit', activeFilters.limit);

    const res = await apiCall(`/products?${params.toString()}`);
    if (res.success) {
      renderProductsGrid(res.products);
      renderPagination(res.totalPages, res.currentPage);
      
      // Update count details
      document.getElementById('catalog-results-count').textContent = `Showing ${res.count} of ${res.totalPages * activeFilters.limit > res.count ? res.count : res.totalPages * activeFilters.limit} products`;
      
      let title = 'All Products';
      if (activeFilters.category !== 'All') title = activeFilters.category;
      if (activeFilters.search) title = `Search Results for "${activeFilters.search}"`;
      document.getElementById('catalog-results-title').textContent = title;
    }
  } catch (error) {
    showToast(error.message || 'Failed to fetch products', 'error');
  } finally {
    hideLoader();
  }
}

function renderProductsGrid(products) {
  const container = document.getElementById('catalog-products-grid');
  if (products.length === 0) {
    container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 3rem 0;">No products match your filters.</p>`;
    return;
  }

  container.innerHTML = products.map(product => {
    const finalPrice = product.price * (1 - (product.discount || 0) / 100);
    const hasDiscount = product.discount > 0;
    const ratingStars = '★'.repeat(Math.round(product.rating)) + '☆'.repeat(5 - Math.round(product.rating));

    return `
      <div class="product-card">
        ${hasDiscount ? `<div class="badge-discount">-${product.discount}%</div>` : ''}
        <div class="product-image-container" onclick="window.location.href='product-details.html?id=${product._id}'" style="cursor: pointer;">
          <img src="${product.images[0] || 'images/placeholder.png'}" alt="${product.title}" class="product-image" onerror="this.src='images/placeholder.png'">
        </div>
        <div class="product-info">
          <span class="product-cat">${product.category}</span>
          <h3 class="product-title" onclick="window.location.href='product-details.html?id=${product._id}'" style="cursor: pointer;">${product.title}</h3>
          <div class="product-rating">
            <span class="star-icon">${ratingStars}</span>
            <span>(${product.reviewsCount})</span>
          </div>
          <div class="product-price-row">
            <span class="price-current">₹${finalPrice.toFixed(2)}</span>
            ${hasDiscount ? `<span class="price-original">₹${product.price.toFixed(2)}</span>` : ''}
          </div>
          <button class="btn-card-add" onclick="quickAddToCart('${product._id}')">
            <span>🛒</span> Add to Cart
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function renderPagination(totalPages, currentPage) {
  const container = document.getElementById('catalog-pagination');
  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }

  let html = '';
  // Prev button
  html += `
    <button class="btn-paginate" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
      &larr;
    </button>
  `;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    html += `
      <button class="btn-paginate ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">
        ${i}
      </button>
    `;
  }

  // Next button
  html += `
    <button class="btn-paginate" ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
      &rarr;
    </button>
  `;

  container.innerHTML = html;
}

window.changePage = function (pageNum) {
  activeFilters.page = pageNum;
  fetchFilteredProducts();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Reuse home quickAddToCart
async function quickAddToCart(productId) {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to add products to cart', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  showLoader();
  try {
    const res = await apiCall('/cart/add', 'POST', { productId, quantity: 1 });
    if (res.success) {
      showToast('Product added to cart!', 'success');
      
      const badge = document.getElementById('cart-badge-count');
      if (badge) {
        const currentCount = parseInt(badge.textContent) || 0;
        badge.textContent = currentCount + 1;
      }
    }
  } catch (error) {
    showToast(error.message || 'Failed to add item to cart', 'error');
  } finally {
    hideLoader();
  }
}
