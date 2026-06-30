const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper to calculate cart totals (matching Cart calculations)
const calculateOrderTotals = (cartProducts) => {
  let subtotal = 0;

  cartProducts.forEach(item => {
    if (item.productId) {
      const price = item.productId.price;
      const discount = item.productId.discount || 0;
      const discountedPrice = price * (1 - discount / 100);
      subtotal += discountedPrice * item.quantity;
    }
  });

  const gst = parseFloat((subtotal * 0.18).toFixed(2));
  const deliveryCharges = subtotal > 1000 || subtotal === 0 ? 0 : 99;
  const grandTotal = parseFloat((subtotal + gst + deliveryCharges).toFixed(2));

  return grandTotal;
};

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res, next) => {
  try {
    const { address } = req.body;

    if (!address || !address.fullName || !address.phone || !address.email || !address.street || !address.city || !address.state || !address.pincode) {
      return res.status(400).json({ success: false, error: 'Complete shipping address is required' });
    }

    // Get user's cart
    const cart = await Cart.findOne({ userId: req.user._id }).populate('products.productId');

    if (!cart || cart.products.length === 0) {
      return res.status(400).json({ success: false, error: 'Your cart is empty' });
    }

    // Verify stock and map order items
    const orderItems = [];
    for (const item of cart.products) {
      const product = item.productId;
      if (!product) {
        return res.status(404).json({ success: false, error: 'One or more products in your cart do not exist' });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for product "${product.title}". Only ${product.stock} available.`
        });
      }

      const discount = product.discount || 0;
      const finalPrice = product.price * (1 - discount / 100);

      orderItems.push({
        productId: product._id,
        title: product.title,
        quantity: item.quantity,
        price: parseFloat(finalPrice.toFixed(2)),
        image: product.images && product.images.length > 0 ? product.images[0] : ''
      });
    }

    // Calculate total amount
    const totalAmount = calculateOrderTotals(cart.products);

    // Deduct stocks
    for (const item of cart.products) {
      const product = item.productId;
      product.stock -= item.quantity;
      await product.save();
    }

    // Create the order
    const order = await Order.create({
      userId: req.user._id,
      products: orderItems,
      address,
      paymentMethod: 'COD',
      orderStatus: 'Pending',
      totalAmount
    });

    // Clear the cart
    cart.products = [];
    cart.total = 0;
    await cart.save();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get user orders or all orders (if admin)
// @route   GET /api/orders
// @access  Private
exports.getOrders = async (req, res, next) => {
  try {
    let orders;

    // If admin, fetch all orders. Otherwise, fetch current user's orders
    if (req.user.role === 'admin') {
      orders = await Order.find().sort('-createdAt').populate('userId', 'name email');
    } else {
      orders = await Order.find({ userId: req.user._id }).sort('-createdAt');
    }

    // Calculate Admin stats helper when requesting list as admin
    let stats = {};
    if (req.user.role === 'admin') {
      const totalUsers = await require('../models/User').countDocuments({ role: 'user' });
      const totalProducts = await require('../models/Product').countDocuments();
      const totalOrders = await Order.countDocuments();
      
      // Calculate revenue from Delivered/Confirmed orders
      const revenueResult = await Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } }
      ]);
      const revenue = revenueResult.length > 0 ? parseFloat(revenueResult[0].totalRevenue.toFixed(2)) : 0;

      stats = {
        totalUsers,
        totalProducts,
        totalOrders,
        revenue
      };
    }

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
      adminStats: req.user.role === 'admin' ? stats : undefined
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single order details
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('userId', 'name email phone');

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    // Make sure user owns the order, or is an admin
    if (order.userId._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Not authorized to view this order' });
    }

    res.status(200).json({
      success: true,
      order
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update order status (Admin only)
// @route   PUT /api/orders/:id
// @access  Private/Admin
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus } = req.body;

    if (!orderStatus) {
      return res.status(400).json({ success: false, error: 'Please provide an order status' });
    }

    let order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    // If order is being cancelled, restore products stock
    if (orderStatus === 'Cancelled' && order.orderStatus !== 'Cancelled') {
      for (const item of order.products) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: item.quantity }
        });
      }
    } 
    // If order was cancelled and is now being un-cancelled, deduct stock again
    else if (order.orderStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
      for (const item of order.products) {
        const product = await Product.findById(item.productId);
        if (product) {
          product.stock = Math.max(0, product.stock - item.quantity);
          await product.save();
        }
      }
    }

    order.orderStatus = orderStatus;
    await order.save();

    res.status(200).json({
      success: true,
      message: `Order status updated to ${orderStatus}`,
      order
    });
  } catch (err) {
    next(err);
  }
};
