// Handle Login Form Submission
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoader();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      const res = await apiCall('/auth/login', 'POST', { email, password });
      
      if (res.success) {
        showToast('Login successful! Redirecting...', 'success');
        localStorage.setItem('user', JSON.stringify(res.user));
        
        // Wait 1s and redirect
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      }
    } catch (error) {
      showToast(error.message || 'Login failed. Please check credentials.', 'error');
      hideLoader();
    }
  });
}

// Handle Register Form Submission
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoader();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const phone = document.getElementById('phone').value.trim();
    
    const street = document.getElementById('street').value.trim();
    const city = document.getElementById('city').value.trim();
    const state = document.getElementById('state').value.trim();
    const pincode = document.getElementById('pincode').value.trim();

    if (password !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      hideLoader();
      return;
    }

    const payload = {
      name,
      email,
      password,
      confirmPassword,
      phone,
      address: {
        street,
        city,
        state,
        pincode
      }
    };

    try {
      const res = await apiCall('/auth/register', 'POST', payload);
      
      if (res.success) {
        showToast('Registration successful! Redirecting...', 'success');
        localStorage.setItem('user', JSON.stringify(res.user));
        
        // Wait 1s and redirect
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1000);
      }
    } catch (error) {
      showToast(error.message || 'Registration failed.', 'error');
      hideLoader();
    }
  });
}
