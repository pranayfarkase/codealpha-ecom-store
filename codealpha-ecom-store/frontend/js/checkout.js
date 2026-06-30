document.addEventListener('DOMContentLoaded', async () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to checkout', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  const user = JSON.parse(userStr);

  // Pre-fill user profile fields
  prefillUserInfo(user);

  // Load checkout cart summary
  await fetchCheckoutSummary();

  // Attach submit handler
  document.getElementById('checkout-form').addEventListener('submit', handlePlaceOrder);
});

function prefillUserInfo(user) {
  document.getElementById('checkout-fullName').value = user.name || '';
  document.getElementById('checkout-email').value = user.email || '';
  document.getElementById('checkout-phone').value = user.phone || '';
  
  if (user.address) {
    document.getElementById('checkout-street').value = user.address.street || '';
    document.getElementById('checkout-city').value = user.address.city || '';
    document.getElementById('checkout-state').value = user.address.state || '';
    document.getElementById('checkout-pincode').value = user.address.pincode || '';
  }
}

async function fetchCheckoutSummary() {
  showLoader();
  try {
    const res = await apiCall('/cart');
    if (res.success) {
      const { cart, subtotal, gst, deliveryCharges, grandTotal } = res;

      if (!cart.products || cart.products.length === 0) {
        showToast('Your cart is empty. Add products to checkout.', 'warning');
        setTimeout(() => {
          window.location.href = 'cart.html';
        }, 1200);
        return;
      }

      renderCheckoutItems(cart.products);
      renderCheckoutTotals(subtotal, gst, deliveryCharges, grandTotal);
    }
  } catch (error) {
    showToast('Failed to load cart summary', 'error');
  } finally {
    hideLoader();
  }
}

function renderCheckoutItems(items) {
  const container = document.getElementById('checkout-items-summary');
  
  container.innerHTML = items.map(item => {
    const product = item.productId;
    if (!product) return '';

    const price = product.price;
    const discount = product.discount || 0;
    const finalPrice = price * (1 - discount / 100);
    const itemTotal = finalPrice * item.quantity;

    return `
      <div style="display: flex; gap: 0.75rem; align-items: center; background-color: rgba(255,255,255,0.02); border: 1px solid var(--border-color); padding: 0.5rem 0.75rem; border-radius: var(--radius-md);">
        <img src="${product.images[0] || 'images/placeholder.png'}" alt="${product.title}" style="width: 45px; height: 45px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background-color: #171d2b;" onerror="this.src='images/placeholder.png'">
        <div style="flex-grow: 1; min-width: 0;">
          <h4 style="font-size: 0.85rem; font-weight: 600; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${product.title}</h4>
          <p style="font-size: 0.75rem; color: var(--text-secondary);">Qty: ${item.quantity} &times; ₹${finalPrice.toFixed(2)}</p>
        </div>
        <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">₹${itemTotal.toFixed(2)}</span>
      </div>
    `;
  }).join('');
}

function renderCheckoutTotals(subtotal, gst, delivery, total) {
  document.getElementById('checkout-subtotal').textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById('checkout-gst').textContent = `₹${gst.toFixed(2)}`;
  document.getElementById('checkout-delivery').textContent = delivery > 0 ? `₹${delivery.toFixed(2)}` : 'FREE';
  document.getElementById('checkout-total').textContent = `₹${total.toFixed(2)}`;
}

async function handlePlaceOrder(e) {
  e.preventDefault();
  showLoader();

  const fullName = document.getElementById('checkout-fullName').value.trim();
  const email = document.getElementById('checkout-email').value.trim();
  const phone = document.getElementById('checkout-phone').value.trim();
  const street = document.getElementById('checkout-street').value.trim();
  const city = document.getElementById('checkout-city').value.trim();
  const state = document.getElementById('checkout-state').value.trim();
  const pincode = document.getElementById('checkout-pincode').value.trim();

  const orderPayload = {
    address: {
      fullName,
      email,
      phone,
      street,
      city,
      state,
      pincode
    }
  };

  try {
    const res = await apiCall('/orders', 'POST', orderPayload);
    if (res.success) {
      showToast('Order placed successfully! Thank you!', 'success');
      
      // Update cart count badge back to 0
      const badge = document.getElementById('cart-badge-count');
      if (badge) badge.textContent = 0;

      setTimeout(() => {
        window.location.href = 'orders.html';
      }, 1500);
    }
  } catch (error) {
    showToast(error.message || 'Failed to place order. Try again.', 'error');
    hideLoader();
  }
}
