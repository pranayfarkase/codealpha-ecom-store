const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper to calculate cart totals
const calculateCartTotals = (cartProducts) => {
  let subtotal = 0;

  cartProducts.forEach(item => {
    if (item.productId) {
      const price = item.productId.price;
      const discount = item.productId.discount || 0;
      const discountedPrice = price * (1 - discount / 100);
      subtotal += discountedPrice * item.quantity;
    }
  });

  const gst = parseFloat((subtotal * 0.18).toFixed(2)); // 18% GST
  const deliveryCharges = subtotal > 1000 || subtotal === 0 ? 0 : 99; // Free above 1000, 99 otherwise
  const grandTotal = parseFloat((subtotal + gst + deliveryCharges).toFixed(2));

  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    gst,
    deliveryCharges,
    grandTotal
  };
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Private
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ userId: req.user._id }).populate({
      path: 'products.productId',
      select: 'title price discount stock images category brand'
    });

    if (!cart) {
      // Create empty cart if it doesn't exist
      cart = await Cart.create({
        userId: req.user._id,
        products: [],
        total: 0
      });
    }

    // Filter out products that might have been deleted from DB
    cart.products = cart.products.filter(item => item.productId !== null);

    const totals = calculateCartTotals(cart.products);

    res.status(200).json({
      success: true,
      cart: {
        _id: cart._id,
        userId: cart.userId,
        products: cart.products
      },
      ...totals
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add product to cart
// @route   POST /api/cart/add
// @access  Private
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const qty = parseInt(quantity, 10) || 1;

    // Verify product exists and is in stock
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    if (product.stock < qty) {
      return res.status(400).json({ success: false, error: `Only ${product.stock} items left in stock` });
    }

    let cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      cart = new Cart({ userId: req.user._id, products: [] });
    }

    // Check if product is already in cart
    const productIndex = cart.products.findIndex(p => p.productId.toString() === productId);

    if (productIndex > -1) {
      // Product already in cart, update quantity
      const newQty = cart.products[productIndex].quantity + qty;
      if (product.stock < newQty) {
        return res.status(400).json({ success: false, error: `Cannot add more. Only ${product.stock} items left in stock` });
      }
      cart.products[productIndex].quantity = newQty;
    } else {
      // Product not in cart, push new item
      cart.products.push({ productId, quantity: qty });
    }

    // Save cart
    await cart.save();

    // Re-populate to calculate totals
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    const totals = calculateCartTotals(populatedCart.products);
    populatedCart.total = totals.grandTotal;
    await populatedCart.save();

    res.status(200).json({
      success: true,
      message: 'Product added to cart',
      cart: populatedCart,
      ...totals
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update product quantity in cart
// @route   PUT /api/cart/update
// @access  Private
exports.updateCart = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const qty = parseInt(quantity, 10);

    if (qty < 1) {
      return res.status(400).json({ success: false, error: 'Quantity must be at least 1' });
    }

    // Verify product exists and is in stock
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    if (product.stock < qty) {
      return res.status(400).json({ success: false, error: `Only ${product.stock} items left in stock` });
    }

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, error: 'Cart not found' });
    }

    const productIndex = cart.products.findIndex(p => p.productId.toString() === productId);

    if (productIndex === -1) {
      return res.status(404).json({ success: false, error: 'Product not found in cart' });
    }

    cart.products[productIndex].quantity = qty;
    await cart.save();

    // Re-populate to calculate totals
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    const totals = calculateCartTotals(populatedCart.products);
    populatedCart.total = totals.grandTotal;
    await populatedCart.save();

    res.status(200).json({
      success: true,
      message: 'Cart updated',
      cart: populatedCart,
      ...totals
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Remove product from cart
// @route   DELETE /api/cart/remove
// @access  Private
exports.removeFromCart = async (req, res, next) => {
  try {
    // Get product ID from body or query string
    const productId = req.body.productId || req.query.productId;

    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, error: 'Cart not found' });
    }

    cart.products = cart.products.filter(p => p.productId.toString() !== productId);
    await cart.save();

    // Re-populate to calculate totals
    const populatedCart = await Cart.findById(cart._id).populate('products.productId');
    const totals = calculateCartTotals(populatedCart.products);
    populatedCart.total = totals.grandTotal;
    await populatedCart.save();

    res.status(200).json({
      success: true,
      message: 'Product removed from cart',
      cart: populatedCart,
      ...totals
    });
  } catch (err) {
    next(err);
  }
};
