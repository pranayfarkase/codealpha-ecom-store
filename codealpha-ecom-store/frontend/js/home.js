// Load Featured & Latest products on load
document.addEventListener('DOMContentLoaded', async () => {
  showLoader();
  try {
    // Fetch Featured (highest rated)
    const featuredRes = await apiCall('/products?limit=4&sortBy=rating-desc');
    if (featuredRes.success) {
      renderProductsList(featuredRes.products, 'featured-products-grid');
    }

    // Fetch Latest Arrivals
    const latestRes = await apiCall('/products?limit=4&sortBy=newest');
    if (latestRes.success) {
      renderProductsList(latestRes.products, 'latest-products-grid');
    }
  } catch (error) {
    showToast('Failed to load homepage products.', 'error');
  } finally {
    hideLoader();
  }
});

// Render helper
function renderProductsList(products, targetId) {
  const container = document.getElementById(targetId);
  if (!container) return;

  if (products.length === 0) {
    container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No products available.</p>`;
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

// Quick Add to Cart Action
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
      
      // Update badge count
      const badge = document.getElementById('cart-badge-count');
      if (badge) {
        // Increment badge value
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
