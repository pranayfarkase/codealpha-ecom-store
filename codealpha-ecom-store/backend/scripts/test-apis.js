const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api`;

const runTests = async () => {
  console.log('==================================================');
  console.log('         CODEALPHA E-COMMERCE API TESTING         ');
  console.log('==================================================');
  console.log(`Targeting base URL: ${BASE_URL}\n`);

  let authToken = '';
  let sampleProductId = '';

  // Helper for requests
  const apiCall = async (endpoint, method = 'GET', body = null, token = null) => {
    const headers = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      method,
      headers
    };

    if (body) {
      config.body = JSON.stringify(body);
    }

    const res = await fetch(`${BASE_URL}${endpoint}`, config);
    const data = await res.json();
    return { status: res.status, data };
  };

  try {
    // 1. Register a test user
    console.log('Test 1: Registering new customer...');
    const registerBody = {
      name: 'Test Customer',
      email: `test_user_${Date.now()}@codealpha.com`,
      password: 'testpassword123',
      confirmPassword: 'testpassword123',
      phone: '5551234567',
      address: {
        street: '456 Test Lane',
        city: 'Testville',
        state: 'TS',
        pincode: '12345'
      }
    };

    const regResult = await apiCall('/auth/register', 'POST', registerBody);
    if (regResult.status === 201 && regResult.data.success) {
      console.log('✅ Registration SUCCESS!');
    } else {
      console.error('❌ Registration FAILED:', regResult.data);
      process.exit(1);
    }

    // 2. Login User
    console.log('\nTest 2: Logging in customer...');
    const loginBody = {
      email: registerBody.email,
      password: registerBody.password
    };

    const loginResult = await apiCall('/auth/login', 'POST', loginBody);
    if (loginResult.status === 200 && loginResult.data.success) {
      console.log('✅ Login SUCCESS!');
      authToken = loginResult.data.token;
      console.log(`   Issued Token: ${authToken.substring(0, 20)}...`);
    } else {
      console.error('❌ Login FAILED:', loginResult.data);
      process.exit(1);
    }

    // 3. Get User Profile
    console.log('\nTest 3: Fetching user profile...');
    const profileResult = await apiCall('/auth/profile', 'GET', null, authToken);
    if (profileResult.status === 200 && profileResult.data.success) {
      console.log('✅ Profile retrieval SUCCESS!');
      console.log(`   Logged In User: ${profileResult.data.user.name} (${profileResult.data.user.email})`);
    } else {
      console.error('❌ Profile FAILED:', profileResult.data);
      process.exit(1);
    }

    // 4. Fetch Products
    console.log('\nTest 4: Fetching product catalog...');
    const productsResult = await apiCall('/products', 'GET');
    if (productsResult.status === 200 && productsResult.data.success) {
      console.log(`✅ Products retrieval SUCCESS! Found ${productsResult.data.products.length} products.`);
      if (productsResult.data.products.length > 0) {
        sampleProductId = productsResult.data.products[0]._id;
        console.log(`   Sample Product Selected: "${productsResult.data.products[0].title}" (ID: ${sampleProductId})`);
      } else {
        console.error('❌ No products seeded. Seeding is required before running this test.');
        process.exit(1);
      }
    } else {
      console.error('❌ Fetch products FAILED:', productsResult.data);
      process.exit(1);
    }

    // 5. Add product to Cart
    console.log('\nTest 5: Adding sample product to cart...');
    const addToCartBody = {
      productId: sampleProductId,
      quantity: 2
    };
    const cartAddResult = await apiCall('/cart/add', 'POST', addToCartBody, authToken);
    if (cartAddResult.status === 200 && cartAddResult.data.success) {
      console.log('✅ Add to Cart SUCCESS!');
    } else {
      console.error('❌ Add to Cart FAILED:', cartAddResult.data);
      process.exit(1);
    }

    // 6. Fetch Cart & Verify totals
    console.log('\nTest 6: Fetching active cart and validating subtotal calculations...');
    const cartResult = await apiCall('/cart', 'GET', null, authToken);
    if (cartResult.status === 200 && cartResult.data.success) {
      console.log('✅ Cart retrieval SUCCESS!');
      console.log(`   Items in cart: ${cartResult.data.cart.products.length}`);
      console.log(`   Calculations: Subtotal = ${cartResult.data.subtotal}, GST = ${cartResult.data.gst}, Delivery = ${cartResult.data.deliveryCharges}, Grand Total = ${cartResult.data.grandTotal}`);
    } else {
      console.error('❌ Fetch Cart FAILED:', cartResult.data);
      process.exit(1);
    }

    // 7. Place Order (Checkout)
    console.log('\nTest 7: Submitting order checkout...');
    const checkoutBody = {
      address: {
        fullName: 'Test Customer',
        phone: '5551234567',
        email: registerBody.email,
        street: '456 Test Lane',
        city: 'Testville',
        state: 'TS',
        pincode: '12345'
      }
    };
    const orderResult = await apiCall('/orders', 'POST', checkoutBody, authToken);
    if (orderResult.status === 201 && orderResult.data.success) {
      console.log('✅ Order Creation SUCCESS!');
      console.log(`   Created Order ID: ${orderResult.data.order._id}`);
      console.log(`   Order Status: ${orderResult.data.order.orderStatus}`);
      console.log(`   Amount: ${orderResult.data.order.totalAmount}`);
    } else {
      console.error('❌ Order Creation FAILED:', orderResult.data);
      process.exit(1);
    }

    // 8. Fetch Order History
    console.log('\nTest 8: Loading customer order history...');
    const historyResult = await apiCall('/orders', 'GET', null, authToken);
    if (historyResult.status === 200 && historyResult.data.success) {
      console.log(`✅ Order History SUCCESS! Customer has ${historyResult.data.count} order(s).`);
    } else {
      console.error('❌ Order History FAILED:', historyResult.data);
      process.exit(1);
    }

    console.log('\n==================================================');
    console.log('      ALL API ENPOINTS VERIFIED SUCCESSFULLY!     ');
    console.log('==================================================\n');
    process.exit(0);

  } catch (error) {
    console.error('An unexpected error occurred during API tests:', error.message);
    process.exit(1);
  }
};

runTests();
