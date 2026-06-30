# CodeAlpha E-Commerce Platform

A fully functional, responsive, and aesthetically premium full-stack E-Commerce application. It features a complete Node.js/Express REST API backend connected to a MongoDB database, and a vanilla HTML5/CSS3/JS frontend served directly by the backend to simplify deployment and authentication (cookie sharing).

---

## Features

### Frontend (Client-Facing)
- **Modern Responsive Design**: Dark slate theme with glowing indigo gradients, glassmorphism headers, and fluid micro-animations.
- **Dynamic Catalog**: Full search bar, sidebar category filters, min/max price sliders, custom sorting, and pagination.
- **Product Details View**: Clickable thumbnail image gallery, ratings, live stock indicators, and "Buy Now" checkout routes.
- **Shopping Cart**: Real-time quantity adjustments, automatic GST (18%) and delivery fee calculations, and persistent MongoDB storage.
- **Checkout Flow**: Complete shipping information collection with Cash on Delivery (COD) placement.
- **User Center & Profile**: Profile details modification, password encryption, and order status tracking.

### Admin Panel
- **Analytics Dashboard**: Total users, total product counts, total order counters, and sum revenues.
- **Product Manager**: Create (with image upload/manual url), edit, and delete products.
- **Order Manager**: View all orders, trace customer details, and modify status steps.
- **User Management**: View user directory and delete customer accounts.

### Security
- **Bcrypt Hashing**: Password hashing for secure user registration and login.
- **JWT Cookie Auth**: Secure JSON Web Tokens stored in HTTP-Only cookies.
- **Input Validation**: Robust sanitization using `express-validator` to prevent malicious payloads.

---

## Folder Structure

```text
Ecommerce/
├── backend/
│   ├── config/          # MongoDB connection helper
│   ├── controllers/     # API route handler controllers (auth, products, cart, orders)
│   ├── middleware/      # Authentication (JWT & Admin roles) & Error handlers
│   ├── models/          # Mongoose database models (User, Product, Cart, Order)
│   ├── routes/          # REST API endpoints routing declarations
│   ├── scripts/         # DB seeders & API programmatic test runner
│   ├── uploads/         # Storage for uploaded product images
│   ├── .env             # Server configurations & secrets
│   ├── server.js        # Server bootloader & static files mapping
│   └── package.json     # Node dependencies & run scripts
├── frontend/
│   ├── css/             # Stylesheet containing the custom dark design system
│   ├── js/              # Client-side scripts (common, home, products, details, cart, checkout, auth, admin)
│   ├── images/          # Product image assets & fallback placeholders
│   ├── index.html       # Storefront homepage
│   ├── products.html    # Filterable catalog search
│   ├── product-details.html # Product details, images gallery, & recommendations
│   ├── cart.html        # Shopping cart subtotal calculator
│   ├── checkout.html    # Address specs forms & COD checkouts
│   ├── orders.html      # Personal order history & status tracking modal
│   ├── profile.html     # Customer details & settings
│   ├── login.html       # Customer credentials forms
│   └── register.html    # Signup and address pre-fill forms
└── README.md            # Setup and usage guide
```

---

## Setup Instructions

### Prerequisites
1. **Node.js** (v18.0.0 or higher recommended)
2. **MongoDB Community Server** (running locally on port 27017)

### 1. Install Dependencies
Navigate to the backend directory and run npm install:
```bash
cd Ecommerce/backend
npm install
```

### 2. Configure Environment Variables
Inside the `Ecommerce/backend/` folder, check/edit the `.env` file to customize settings:
```ini
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/codealpha-ecommerce
JWT_SECRET=super_secret_codealpha_jwt_key_987654321
NODE_ENV=development
```

### 3. Seed the Database
Ensure MongoDB is running, then populate default users and products (along with generated image assets):
```bash
npm run seed
```

### 4. Start the Application
Run the backend server:
```bash
# In development (with hot-reloading)
npm run dev

# In production
npm start
```

### 5. Access the Store
Open your web browser and visit:
```text
http://localhost:5000
```
Express will serve the frontend automatically.

---

## Test Credentials

### Administrator Account
- **Email**: `admin@codealpha.com`
- **Password**: `adminpassword`

### Standard Customer Account
- **Email**: `john@gmail.com`
- **Password**: `password123`

---

## API Documentation

### Authentication `/api/auth`
- `POST /register` - Register a customer (Name, Email, Password, Phone, Address details)
- `POST /login` - Login, issues JWT cookie
- `POST /logout` - Clear JWT cookie
- `GET /profile` - Retrieve active user profile details (Protected)
- `PUT /profile` - Modify profile attributes (Protected)
- `GET /users` - Get list of users (Admin only)
- `DELETE /users/:id` - Delete user account (Admin only)

### Products `/api/products`
- `GET /` - List products (Supports query inputs: `search`, `category`, `minPrice`, `maxPrice`, `sortBy`, `page`, `limit`)
- `GET /:id` - Get product details and related products in same category
- `POST /` - Add a product with image upload support (Admin only)
- `PUT /:id` - Modify product attributes and/or replace image (Admin only)
- `DELETE /:id` - Delete product (Admin only)

### Shopping Cart `/api/cart`
- `GET /` - Retrieve active cart, items list, subtotal, 18% GST, delivery fee, and grand total (Protected)
- `POST /add` - Add item to cart with stock validation (Protected)
- `PUT /update` - Edit item quantity with stock validation (Protected)
- `DELETE /remove` - Remove item from cart (Protected)

### Orders `/api/orders`
- `POST /` - Place an order, reduce inventory stocks, clear cart (Protected)
- `GET /` - View order list. Customer gets own history; Admin gets all orders (Protected)
- `GET /:id` - View details of specific order (Protected)
- `PUT /:id` - Update status of order: Pending, Confirmed, Shipped, Delivered, Cancelled (Admin only)
