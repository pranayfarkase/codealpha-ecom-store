document.addEventListener('DOMContentLoaded', () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to view your cart', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  fetchCart();
});

async function fetchCart() {
  showLoader();
  try {
    const res = await apiCall('/cart');
    if (res.success) {
      const { cart, subtotal, gst, deliveryCharges, grandTotal } = res;
      
      // Update nav badge
      updateNavBadge(cart.products);

      if (!cart.products || cart.products.length === 0) {
        document.getElementById('cart-container-layout').style.display = 'none';
        document.getElementById('empty-cart-container').style.display = 'block';
      } else {
        document.getElementById('empty-cart-container').style.display = 'none';
        document.getElementById('cart-container-layout').style.display = 'grid';
        
        renderCartItems(cart.products);
        renderCartTotals(subtotal, gst, deliveryCharges, grandTotal);
      }
    }
  } catch (error) {
    showToast(error.message || 'Failed to load cart', 'error');
  } finally {
    hideLoader();
  }
}

function renderCartItems(items) {
  const container = document.getElementById('cart-items-container');
  
  container.innerHTML = items.map(item => {
    const product = item.productId;
    if (!product) return '';

    const price = product.price;
    const discount = product.discount || 0;
    const finalPrice = price * (1 - discount / 100);
    const itemTotal = finalPrice * item.quantity;

    return `
      <div class="cart-item">
        <img src="${product.images[0] || 'images/placeholder.png'}" alt="${product.title}" class="cart-item-img" onerror="this.src='images/placeholder.png'">
        <div class="cart-item-details">
          <div>
            <h3 class="cart-item-title" onclick="window.location.href='product-details.html?id=${product._id}'" style="cursor: pointer;">${product.title}</h3>
            <p class="cart-item-brand">${product.brand} | ${product.category}</p>
          </div>
          
          <div class="cart-item-qty">
            <button class="btn-qty" onclick="changeCartItemQty('${product._id}', ${item.quantity - 1})">&minus;</button>
            <input type="number" value="${item.quantity}" readonly>
            <button class="btn-qty" onclick="changeCartItemQty('${product._id}', ${item.quantity + 1}, ${product.stock})">&plus;</button>
          </div>

          <div class="cart-item-price-col">
            <span class="cart-item-price">₹${itemTotal.toFixed(2)}</span>
            <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.15rem;">₹${finalPrice.toFixed(2)} each</p>
          </div>
        </div>
        <button class="btn-cart-remove" onclick="removeCartItem('${product._id}')" title="Remove Item">&times;</button>
      </div>
    `;
  }).join('');
}

function renderCartTotals(subtotal, gst, delivery, total) {
  document.getElementById('cart-summary-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById('cart-summary-gst').textContent = `₹${gst.toFixed(2)}`;
  document.getElementById('cart-summary-delivery').textContent = delivery > 0 ? `₹${delivery.toFixed(2)}` : 'FREE';
  document.getElementById('cart-summary-total').textContent = `₹${total.toFixed(2)}`;
}

// Modify Quantities
window.changeCartItemQty = async function (productId, newQty, maxStock = 99) {
  if (newQty < 1) {
    // If quantity goes to 0, ask user or just keep it at 1. Let's do nothing, or call remove
    return;
  }
  if (newQty > maxStock) {
    showToast(`Only ${maxStock} items available in stock`, 'warning');
    return;
  }

  showLoader();
  try {
    const res = await apiCall('/cart/update', 'PUT', { productId, quantity: newQty });
    if (res.success) {
      showToast('Cart updated', 'success');
      fetchCart(); // Re-fetch all data to recalculate subtotal
    }
  } catch (error) {
    showToast(error.message || 'Failed to update quantity', 'error');
    hideLoader();
  }
};

// Remove item from Cart
window.removeCartItem = async function (productId) {
  showLoader();
  try {
    const res = await apiCall('/cart/remove', 'DELETE', { productId });
    if (res.success) {
      showToast('Product removed from cart', 'success');
      fetchCart();
    }
  } catch (error) {
    showToast(error.message || 'Failed to remove item', 'error');
    hideLoader();
  }
};

// Update local badge counts
function updateNavBadge(products) {
  const badge = document.getElementById('cart-badge-count');
  if (badge) {
    const count = products.reduce((acc, item) => acc + item.quantity, 0);
    badge.textContent = count;
  }
}
