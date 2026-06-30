document.addEventListener('DOMContentLoaded', async () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    window.location.href = 'index.html';
    return;
  }

  const user = JSON.parse(userStr);
  if (user.role !== 'admin') {
    showToast('Not authorized to access the admin panel.', 'error');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1500);
    return;
  }

  // Setup tab switching
  setupTabs();

  // Load Initial Panel (Products)
  await loadDashboardStats();
  await loadAdminProducts();

  // Bind Form and Modal events
  setupModalEvents();
});

function setupTabs() {
  const tabs = document.querySelectorAll('.admin-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', async (e) => {
      // Deactivate tabs & panels
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));

      // Activate selected
      tab.classList.add('active');
      const panelId = tab.getAttribute('data-panel');
      document.getElementById(panelId).classList.add('active');

      // Load correct content
      showLoader();
      if (panelId === 'panel-products') {
        await loadAdminProducts();
      } else if (panelId === 'panel-orders') {
        await loadAdminOrders();
      } else if (panelId === 'panel-users') {
        await loadAdminUsers();
      }
      hideLoader();
    });
  });
}

// Fetch dashboard stats from Orders endpoint
async function loadDashboardStats() {
  try {
    const res = await apiCall('/orders');
    if (res.success && res.adminStats) {
      const stats = res.adminStats;
      document.getElementById('stat-users').textContent = stats.totalUsers;
      document.getElementById('stat-products').textContent = stats.totalProducts;
      document.getElementById('stat-orders').textContent = stats.totalOrders;
      document.getElementById('stat-revenue').textContent = `₹${stats.revenue.toFixed(2)}`;
    }
  } catch (error) {
    console.error('Failed to load dashboard metrics', error);
  }
}

// PANEL 1: PRODUCTS
async function loadAdminProducts() {
  try {
    const res = await apiCall('/products?limit=100');
    if (res.success) {
      renderAdminProducts(res.products);
    }
  } catch (error) {
    showToast('Failed to load admin products', 'error');
  }
}

function renderAdminProducts(products) {
  const tbody = document.getElementById('admin-products-table-body');
  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No products found in database.</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(product => `
    <tr>
      <td>
        <img src="${product.images[0] || 'images/placeholder.png'}" alt="Product Image" style="width: 40px; height: 40px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-color);" onerror="this.src='images/placeholder.png'">
      </td>
      <td style="font-weight: 600; max-width: 250px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${product.title}</td>
      <td>${product.category}</td>
      <td>₹${product.price.toFixed(2)}</td>
      <td style="font-weight: bold; color: ${product.stock > 0 ? 'var(--success)' : 'var(--danger)'};">${product.stock}</td>
      <td>
        <div style="display: flex; gap: 0.5rem;">
          <button class="btn btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="openEditProductModal('${product._id}')">Edit</button>
          <button class="btn btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; border-color: var(--danger); color: var(--danger);" onclick="deleteProduct('${product._id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// PANEL 2: ORDERS
async function loadAdminOrders() {
  try {
    const res = await apiCall('/orders');
    if (res.success) {
      renderAdminOrders(res.orders);
    }
  } catch (error) {
    showToast('Failed to load orders list', 'error');
  }
}

function renderAdminOrders(orders) {
  const tbody = document.getElementById('admin-orders-table-body');
  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No customer orders found.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(order => {
    const dateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric'
    });

    const statusOptions = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
    const dropdownOptions = statusOptions.map(opt => `
      <option value="${opt}" ${order.orderStatus === opt ? 'selected' : ''}>${opt}</option>
    `).join('');

    return `
      <tr>
        <td style="font-family: monospace; font-weight: 700; font-size: 0.85rem;">#${order._id.substring(order._id.length - 8).toUpperCase()}</td>
        <td>
          <span style="font-weight: 600; display: block;">${order.address.fullName}</span>
          <span style="font-size: 0.75rem; color: var(--text-secondary);">${order.userId ? order.userId.email : 'Guest'}</span>
        </td>
        <td>${dateFormatted}</td>
        <td style="font-weight: 600;">₹${order.totalAmount.toFixed(2)}</td>
        <td>
          <select class="sort-select" style="padding: 0.35rem 1rem; font-size: 0.8rem;" onchange="updateOrderStatus('${order._id}', this.value)">
            ${dropdownOptions}
          </select>
        </td>
        <td>
          <button class="btn btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="viewOrderDetails('${order._id}')">Details</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.updateOrderStatus = async function (orderId, newStatus) {
  showLoader();
  try {
    const res = await apiCall(`/orders/${orderId}`, 'PUT', { orderStatus: newStatus });
    if (res.success) {
      showToast(`Order status updated to ${newStatus}`, 'success');
      await loadDashboardStats();
    }
  } catch (error) {
    showToast(error.message || 'Failed to update order status', 'error');
  } finally {
    hideLoader();
  }
};

window.viewOrderDetails = async function (orderId) {
  // Directly load details using orders.html logic or redirect to the checkout detail view
  // Let's redirect to standard details by temporarily leveraging orders.js (which has modal setup)
  window.location.href = `orders.html?id=${orderId}`;
};

// PANEL 3: USERS
async function loadAdminUsers() {
  try {
    const res = await apiCall('/auth/users');
    if (res.success) {
      renderAdminUsers(res.users);
    }
  } catch (error) {
    showToast('Failed to load users list', 'error');
  }
}

function renderAdminUsers(users) {
  const tbody = document.getElementById('admin-users-table-body');
  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No customer accounts found.</td></tr>`;
    return;
  }

  tbody.innerHTML = users.map(user => {
    const dateFormatted = new Date(user.createdAt).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric'
    });

    return `
      <tr>
        <td style="font-family: monospace; font-size: 0.8rem;">#${user._id.substring(user._id.length - 8)}</td>
        <td style="font-weight: 600;">${user.name}</td>
        <td>${user.email}</td>
        <td>${user.phone}</td>
        <td>${dateFormatted}</td>
        <td>
          <button class="btn btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; border-color: var(--danger); color: var(--danger);" onclick="deleteUser('${user._id}')">Delete</button>
        </td>
      </tr>
    `;
  }).join('');
}

window.deleteUser = async function (userId) {
  if (!confirm('Are you sure you want to delete this customer?')) return;
  showLoader();
  try {
    const res = await apiCall(`/auth/users/${userId}`, 'DELETE');
    if (res.success) {
      showToast('User deleted successfully', 'success');
      await loadAdminUsers();
      await loadDashboardStats();
    }
  } catch (error) {
    showToast(error.message || 'Failed to delete user', 'error');
  } finally {
    hideLoader();
  }
};

// PRODUCT ACTIONS: ADD / EDIT / DELETE
function setupModalEvents() {
  const modal = document.getElementById('product-modal');
  const openBtn = document.getElementById('btn-open-add-product');
  const closeBtn = document.getElementById('product-modal-close-btn');

  openBtn.addEventListener('click', () => {
    // Reset form
    document.getElementById('product-form').reset();
    document.getElementById('product-form-id').value = '';
    document.getElementById('product-modal-title').textContent = 'Add New Product';
    document.getElementById('product-form-submit-btn').textContent = 'Save Product';
    modal.classList.add('active');
  });

  closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
  });

  // Modal overlay click
  modal.addEventListener('click', (e) => {
    if (e.target.id === 'product-modal') {
      modal.classList.remove('active');
    }
  });

  // Form submit handler
  document.getElementById('product-form').addEventListener('submit', handleProductFormSubmit);
}

window.openEditProductModal = async function (productId) {
  showLoader();
  try {
    const res = await apiCall(`/products/${productId}`);
    if (res.success) {
      const product = res.product;
      
      document.getElementById('product-form-id').value = product._id;
      document.getElementById('product-title').value = product.title;
      document.getElementById('product-desc').value = product.description;
      document.getElementById('product-price').value = product.price;
      document.getElementById('product-discount').value = product.discount;
      document.getElementById('product-stock').value = product.stock;
      document.getElementById('product-category').value = product.category;
      document.getElementById('product-brand').value = product.brand;
      document.getElementById('product-image-url').value = product.images[0] || '';

      document.getElementById('product-modal-title').textContent = 'Edit Product';
      document.getElementById('product-form-submit-btn').textContent = 'Update Product';
      
      document.getElementById('product-modal').classList.add('active');
    }
  } catch (error) {
    showToast('Failed to load product details', 'error');
  } finally {
    hideLoader();
  }
};

async function handleProductFormSubmit(e) {
  e.preventDefault();
  showLoader();

  const id = document.getElementById('product-form-id').value;
  const title = document.getElementById('product-title').value.trim();
  const description = document.getElementById('product-desc').value.trim();
  const price = parseFloat(document.getElementById('product-price').value);
  const discount = parseInt(document.getElementById('product-discount').value) || 0;
  const stock = parseInt(document.getElementById('product-stock').value);
  const category = document.getElementById('product-category').value;
  const brand = document.getElementById('product-brand').value.trim();
  
  const fileInput = document.getElementById('product-images');
  const imageUrl = document.getElementById('product-image-url').value.trim();

  let res;

  try {
    // If a file is uploaded, use FormData
    if (fileInput.files.length > 0) {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('price', price);
      formData.append('discount', discount);
      formData.append('stock', stock);
      formData.append('category', category);
      formData.append('brand', brand);
      formData.append('images', fileInput.files[0]);

      if (id) {
        res = await apiCall(`/products/${id}`, 'PUT', formData);
      } else {
        res = await apiCall('/products', 'POST', formData);
      }
    } else {
      // Use standard JSON body
      const payload = {
        title,
        description,
        price,
        discount,
        stock,
        category,
        brand,
        images: imageUrl ? [imageUrl] : ['/uploads/placeholder.png']
      };

      if (id) {
        res = await apiCall(`/products/${id}`, 'PUT', payload);
      } else {
        res = await apiCall('/products', 'POST', payload);
      }
    }

    if (res.success) {
      showToast(id ? 'Product updated successfully' : 'Product added successfully', 'success');
      document.getElementById('product-modal').classList.remove('active');
      
      // Reload stats & active list
      await loadDashboardStats();
      await loadAdminProducts();
    }
  } catch (error) {
    showToast(error.message || 'Failed to save product details.', 'error');
  } finally {
    hideLoader();
  }
}

window.deleteProduct = async function (productId) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  showLoader();
  try {
    const res = await apiCall(`/products/${productId}`, 'DELETE');
    if (res.success) {
      showToast('Product deleted successfully', 'success');
      await loadAdminProducts();
      await loadDashboardStats();
    }
  } catch (error) {
    showToast(error.message || 'Failed to delete product', 'error');
  } finally {
    hideLoader();
  }
};
