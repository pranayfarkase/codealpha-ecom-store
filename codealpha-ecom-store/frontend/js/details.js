let productData = null;
let maxStockAvailable = 0;

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id');

  if (!productId) {
    showToast('Product ID is missing', 'error');
    setTimeout(() => {
      window.location.href = 'products.html';
    }, 1500);
    return;
  }

  showLoader();
  try {
    const res = await apiCall(`/products/${productId}`);
    if (res.success) {
      productData = res.product;
      maxStockAvailable = productData.stock;
      
      populateProductDetails(productData);
      renderRelatedProducts(res.relatedProducts);
    }
  } catch (error) {
    showToast('Failed to load product details.', 'error');
    console.error(error);
  } finally {
    hideLoader();
  }

  // Setup Actions
  document.getElementById('btn-add-to-cart').addEventListener('click', () => handleCartAction(false));
  document.getElementById('btn-buy-now').addEventListener('click', () => handleCartAction(true));
});

function populateProductDetails(product) {
  // Update browser page title
  document.title = `${product.title} - CodeAlpha Store`;

  document.getElementById('detail-brand').textContent = product.brand;
  document.getElementById('detail-title').textContent = product.title;
  document.getElementById('detail-description').textContent = product.description;
  
  // Rating stars
  const starsCount = Math.round(product.rating);
  document.getElementById('detail-rating-stars').textContent = '★'.repeat(starsCount) + '☆'.repeat(5 - starsCount);
  document.getElementById('detail-reviews-count').textContent = `(${product.reviewsCount} Reviews)`;

  // Pricing
  const discountedPrice = product.price * (1 - (product.discount || 0) / 100);
  document.getElementById('detail-price-current').textContent = `₹${discountedPrice.toFixed(2)}`;

  if (product.discount > 0) {
    document.getElementById('detail-price-original').textContent = `₹${product.price.toFixed(2)}`;
    document.getElementById('detail-discount-percent').textContent = `${product.discount}% OFF`;
    document.getElementById('detail-discount-section').style.display = 'block';
  } else {
    document.getElementById('detail-discount-section').style.display = 'none';
  }

  // Stock availability
  const stockBadge = document.getElementById('detail-stock-text');
  if (product.stock > 0) {
    stockBadge.textContent = `In Stock (${product.stock} left)`;
    stockBadge.className = 'stock-in';
    document.getElementById('btn-add-to-cart').disabled = false;
    document.getElementById('btn-buy-now').disabled = false;
  } else {
    stockBadge.textContent = 'Out of Stock';
    stockBadge.className = 'stock-out';
    document.getElementById('btn-add-to-cart').disabled = true;
    document.getElementById('btn-buy-now').disabled = true;
  }

  // Images
  const mainImg = document.getElementById('detail-main-image');
  mainImg.src = product.images[0] || 'images/placeholder.png';

  const thumbsContainer = document.getElementById('detail-thumbnails-container');
  if (product.images && product.images.length > 0) {
    thumbsContainer.innerHTML = product.images.map((imgUrl, index) => `
      <div class="details-thumb ${index === 0 ? 'active' : ''}" onclick="selectThumbnail(this, '${imgUrl}')">
        <img src="${imgUrl}" alt="Thumbnail ${index + 1}" onerror="this.src='images/placeholder.png'">
      </div>
    `).join('');
  } else {
    thumbsContainer.innerHTML = '';
  }
}

// Thumbnail Selector Helper
window.selectThumbnail = function (element, imageUrl) {
  document.getElementById('detail-main-image').src = imageUrl;
  const thumbs = document.querySelectorAll('.details-thumb');
  thumbs.forEach(t => t.classList.remove('active'));
  element.classList.add('active');
};

// Quantity selectors
window.changeQty = function (amount) {
  const qtyInput = document.getElementById('detail-qty');
  let currentVal = parseInt(qtyInput.value) || 1;
  currentVal += amount;

  if (currentVal < 1) currentVal = 1;
  if (currentVal > maxStockAvailable) {
    showToast(`Only ${maxStockAvailable} items available in stock`, 'warning');
    currentVal = maxStockAvailable;
  }

  qtyInput.value = currentVal;
};

// Handle Add to Cart / Buy Now actions
async function handleCartAction(redirectToCheckOut = false) {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to continue', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  const quantity = parseInt(document.getElementById('detail-qty').value) || 1;
  if (maxStockAvailable <= 0) {
    showToast('Product is out of stock', 'error');
    return;
  }

  showLoader();
  try {
    const res = await apiCall('/cart/add', 'POST', {
      productId: productData._id,
      quantity
    });

    if (res.success) {
      if (redirectToCheckOut) {
        showToast('Processing order...', 'success');
        setTimeout(() => {
          window.location.href = 'checkout.html';
        }, 1000);
      } else {
        showToast('Item added to shopping cart!', 'success');
        
        // Update nav badge count
        const badge = document.getElementById('cart-badge-count');
        if (badge) {
          const currentCount = parseInt(badge.textContent) || 0;
          badge.textContent = currentCount + quantity;
        }
        hideLoader();
      }
    }
  } catch (error) {
    showToast(error.message || 'Failed to add item to cart', 'error');
    hideLoader();
  }
}

// Render Related products
function renderRelatedProducts(products) {
  const container = document.getElementById('related-products-grid');
  if (products.length === 0) {
    container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">No related products found.</p>`;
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

// Quick Add to Cart Action for Related items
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
