const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const seedDatabase = async () => {
  try {
    // Connect to database
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/codealpha-ecommerce';
    console.log(`Connecting to database: ${connStr}`);
    await mongoose.connect(connStr);
    console.log('Database connected for seeding.');

    // Clear old data
    await User.deleteMany();
    await Product.deleteMany();
    await Cart.deleteMany();
    await Order.deleteMany();
    console.log('Existing collections cleared.');

    // Seed Users
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@codealpha.com',
      password: 'adminpassword',
      phone: '1234567890',
      address: {
        street: 'Admin St 101',
        city: 'Metropolis',
        state: 'NY',
        pincode: '10001'
      },
      role: 'admin'
    });

    const standardUser = await User.create({
      name: 'John Doe',
      email: 'john@gmail.com',
      password: 'password123',
      phone: '9876543210',
      address: {
        street: '123 Main St',
        city: 'Gotham',
        state: 'NJ',
        pincode: '07001'
      },
      role: 'user'
    });

    console.log('Users seeded:');
    console.log(`- Admin: ${adminUser.email} (pass: adminpassword)`);
    console.log(`- Customer: ${standardUser.email} (pass: password123)`);

    // Seed Products
    const products = [
      {
        title: 'FitActive Premium White Sneakers',
        description: 'Lightweight running and casual walking shoes with responsive cushioning and highly breathable knit upper for all-day dry comfort.',
        price: 1999,
        discount: 10,
        category: 'Footwear',
        brand: 'FitActive',
        stock: 25,
        images: ['/uploads/sneaker.png'],
        rating: 4.5,
        reviewsCount: 18
      },
      {
        title: 'TechCore Edge X Smartphone',
        description: 'Next-generation smartphone featuring a 6.7-inch AMOLED fluid display, triple rear camera setup with night sight, and long battery life.',
        price: 49999,
        discount: 15,
        category: 'Electronics',
        brand: 'TechCore',
        stock: 10,
        images: ['/uploads/smartphone.png'],
        rating: 4.8,
        reviewsCount: 32
      },
      {
        title: 'SoundWaves Noise Cancelling Headphones',
        description: 'Premium over-ear wireless headphones with advanced active noise cancellation (ANC), high-fidelity stereo audio, and up to 40 hours of runtime.',
        price: 4999,
        discount: 5,
        category: 'Electronics',
        brand: 'SoundWaves',
        stock: 15,
        images: ['/uploads/headphones.png'],
        rating: 4.3,
        reviewsCount: 22
      },
      {
        title: 'UrbanPack Roll-Top Waterproof Backpack',
        description: 'Heavy duty, water-resistant canvas laptop backpack. Spacious main department with padded compartment for up to 15.6 inch laptops.',
        price: 2499,
        discount: 20,
        category: 'Accessories',
        brand: 'UrbanPack',
        stock: 30,
        images: ['/uploads/backpack.png'],
        rating: 4.6,
        reviewsCount: 14
      },
      {
        title: 'TechCore Pulse Smartwatch Pro',
        description: 'Stay connected with this sleek fitness tracker featuring an all-day heart monitor, dynamic sleep tracking, and built-in voice command support.',
        price: 8999,
        discount: 12,
        category: 'Electronics',
        brand: 'TechCore',
        stock: 12,
        images: ['/uploads/smartphone.png'],
        rating: 4.2,
        reviewsCount: 9
      },
      {
        title: 'FitActive Alpha Running Shoes',
        description: 'Engineered for high performance marathons, featuring specialized carbon fiber sole plate and breathable athletic mesh.',
        price: 2999,
        discount: 8,
        category: 'Footwear',
        brand: 'FitActive',
        stock: 20,
        images: ['/uploads/sneaker.png'],
        rating: 4.4,
        reviewsCount: 27
      },
      {
        title: 'UrbanPack Canvas City Backpack',
        description: 'A lighter urban roll-top bag for everyday carry. Styled with brass details and genuine leather straps.',
        price: 1499,
        discount: 0,
        category: 'Accessories',
        brand: 'UrbanPack',
        stock: 8,
        images: ['/uploads/backpack.png'],
        rating: 4.0,
        reviewsCount: 5
      },
      {
        title: 'SoundWaves Earbuds Lite',
        description: 'True wireless Bluetooth 5.2 earbuds. Ergonomic secure fit with IPX5 sweat resistance. Ideal for workouts.',
        price: 1999,
        discount: 25,
        category: 'Electronics',
        brand: 'SoundWaves',
        stock: 50,
        images: ['/uploads/headphones.png'],
        rating: 4.1,
        reviewsCount: 45
      }
    ];

    await Product.insertMany(products);
    console.log(`${products.length} products seeded successfully.`);

    console.log('Database seeding process completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDatabase();
