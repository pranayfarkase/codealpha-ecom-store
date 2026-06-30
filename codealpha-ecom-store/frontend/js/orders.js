document.addEventListener('DOMContentLoaded', () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to view order history', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  fetchOrders();

  // Setup modal close action
  document.getElementById('modal-close-btn').addEventListener('click', closeDetailsModal);
  
  // Close modal when clicking on overlay background
  document.getElementById('order-details-modal').addEventListener('click', (e) => {
    if (e.target.id === 'order-details-modal') {
      closeDetailsModal();
    }
  });
});

async function fetchOrders() {
  showLoader();
  try {
    const res = await apiCall('/orders');
    if (res.success) {
      if (!res.orders || res.orders.length === 0) {
        document.getElementById('orders-list-table-container').style.display = 'none';
        document.getElementById('empty-orders-container').style.display = 'block';
      } else {
        document.getElementById('empty-orders-container').style.display = 'none';
        document.getElementById('orders-list-table-container').style.display = 'block';
        
        renderOrdersTable(res.orders);
      }
    }
  } catch (error) {
    showToast(error.message || 'Failed to load order history', 'error');
  } finally {
    hideLoader();
  }
}

function renderOrdersTable(orders) {
  const tbody = document.getElementById('orders-table-body');
  
  tbody.innerHTML = orders.map(order => {
    const dateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const statusClass = order.orderStatus.toLowerCase();
    
    return `
      <tr>
        <td style="font-family: monospace; font-weight: 700; font-size: 0.95rem;">#${order._id.substring(order._id.length - 8).toUpperCase()}</td>
        <td>${dateFormatted}</td>
        <td style="font-weight: 600; color: var(--text-primary);">₹${order.totalAmount.toFixed(2)}</td>
        <td>
          <span class="badge-status ${statusClass}">${order.orderStatus}</span>
        </td>
        <td>
          <button class="btn btn-secondary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;" onclick="openOrderDetails('${order._id}')">View Details</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.openOrderDetails = async function (orderId) {
  showLoader();
  try {
    const res = await apiCall(`/orders/${orderId}`);
    if (res.success) {
      const order = res.order;
      
      // Update modal titles
      document.getElementById('modal-order-id').textContent = `#${order._id.toUpperCase()}`;
      
      const statusSpan = document.getElementById('modal-order-status');
      statusSpan.textContent = order.orderStatus;
      statusSpan.className = `badge-status ${order.orderStatus.toLowerCase()}`;
      
      const dateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });
      document.getElementById('modal-order-date').textContent = dateFormatted;

      // Shipping summary
      document.getElementById('modal-ship-name').textContent = order.address.fullName;
      document.getElementById('modal-ship-phone').textContent = `Phone: ${order.address.phone} | Email: ${order.address.email}`;
      document.getElementById('modal-ship-address').textContent = `${order.address.street}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}`;

      // Items list
      const itemsContainer = document.getElementById('modal-items-list');
      itemsContainer.innerHTML = order.products.map(item => `
        <div style="display: flex; gap: 0.75rem; align-items: center; background-color: rgba(255,255,255,0.01); border: 1px solid var(--border-color); padding: 0.4rem 0.6rem; border-radius: var(--radius-sm);">
          <img src="${item.image || 'images/placeholder.png'}" alt="${item.title}" style="width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background-color: #171d2b;" onerror="this.src='images/placeholder.png'">
          <div style="flex-grow: 1; min-width: 0;">
            <h4 style="font-size: 0.8rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.title}</h4>
            <p style="font-size: 0.7rem; color: var(--text-secondary);">Qty: ${item.quantity} &times; ₹${item.price.toFixed(2)}</p>
          </div>
          <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-primary);">₹${(item.price * item.quantity).toFixed(2)}</span>
        </div>
      `).join('');

      // Total
      document.getElementById('modal-order-total').textContent = `₹${order.totalAmount.toFixed(2)}`;

      // Show Modal
      document.getElementById('order-details-modal').classList.add('active');
    }
  } catch (error) {
    showToast('Failed to fetch order details', 'error');
  } finally {
    hideLoader();
  }
};

window.closeDetailsModal = function () {
  document.getElementById('order-details-modal').classList.remove('active');
};
