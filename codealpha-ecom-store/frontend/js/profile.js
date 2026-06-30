document.addEventListener('DOMContentLoaded', async () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    showToast('Please login to view profile details', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
    return;
  }

  await loadUserProfile();

  // Attach submit handler
  document.getElementById('profile-form').addEventListener('submit', handleProfileUpdate);

  // Profile specific logout button
  document.getElementById('btn-profile-logout').addEventListener('click', async () => {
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
});

async function loadUserProfile() {
  showLoader();
  try {
    const res = await apiCall('/auth/profile');
    if (res.success) {
      const user = res.user;
      
      // Update header details
      document.getElementById('profile-user-name').textContent = user.name;
      document.getElementById('profile-user-email').textContent = user.email;

      // Fill in input fields
      document.getElementById('profile-name').value = user.name || '';
      document.getElementById('profile-phone').value = user.phone || '';
      
      if (user.address) {
        document.getElementById('profile-street').value = user.address.street || '';
        document.getElementById('profile-city').value = user.address.city || '';
        document.getElementById('profile-state').value = user.address.state || '';
        document.getElementById('profile-pincode').value = user.address.pincode || '';
      }
    }
  } catch (error) {
    showToast('Failed to fetch profile details', 'error');
  } finally {
    hideLoader();
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  showLoader();

  const name = document.getElementById('profile-name').value.trim();
  const phone = document.getElementById('profile-phone').value.trim();
  const street = document.getElementById('profile-street').value.trim();
  const city = document.getElementById('profile-city').value.trim();
  const state = document.getElementById('profile-state').value.trim();
  const pincode = document.getElementById('profile-pincode').value.trim();

  const updatePayload = {
    name,
    phone,
    address: {
      street,
      city,
      state,
      pincode
    }
  };

  try {
    const res = await apiCall('/auth/profile', 'PUT', updatePayload);
    if (res.success) {
      showToast('Profile updated successfully!', 'success');
      
      // Update local storage representation
      localStorage.setItem('user', JSON.stringify(res.user));
      
      // Re-load UI elements
      document.getElementById('profile-user-name').textContent = res.user.name;
    }
  } catch (error) {
    showToast(error.message || 'Failed to update profile.', 'error');
  } finally {
    hideLoader();
  }
}
