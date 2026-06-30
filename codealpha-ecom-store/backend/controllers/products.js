const Product = require('../models/Product');

// @desc    Get all products (with search, filter, sort, paginate)
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res, next) => {
  try {
    let query;

    // Copy req.query
    const reqQuery = { ...req.query };

    // Fields to exclude from filtering
    const removeFields = ['search', 'sortBy', 'page', 'limit', 'minPrice', 'maxPrice'];
    removeFields.forEach(param => delete reqQuery[param]);

    // Build query object
    let queryObj = { ...reqQuery };

    // Search filter (case-insensitive regex)
    if (req.query.search) {
      queryObj.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { brand: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    // Category filter - ensure case-insensitive if exact match or match normal string
    if (req.query.category && req.query.category !== 'All') {
      queryObj.category = req.query.category;
    }

    // Price filter
    if (req.query.minPrice || req.query.maxPrice) {
      queryObj.price = {};
      if (req.query.minPrice) {
        queryObj.price.$gte = Number(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        queryObj.price.$lte = Number(req.query.maxPrice);
      }
    }

    // Initialize query
    query = Product.find(queryObj);

    // Sort options
    if (req.query.sortBy) {
      const sortBy = req.query.sortBy;
      if (sortBy === 'price-asc') {
        query = query.sort('price');
      } else if (sortBy === 'price-desc') {
        query = query.sort('-price');
      } else if (sortBy === 'rating-desc') {
        query = query.sort('-rating');
      } else if (sortBy === 'newest') {
        query = query.sort('-createdAt');
      } else {
        query = query.sort('-createdAt');
      }
    } else {
      query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 8;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Product.countDocuments(queryObj);

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const products = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit
      };
    }

    res.status(200).json({
      success: true,
      count: products.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      pagination,
      products
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single product details and related products
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Fetch related products (same category, excluding current product, limit to 4)
    const relatedProducts = await Product.find({
      category: product.category,
      _id: { $ne: product._id }
    }).limit(4);

    res.status(200).json({
      success: true,
      product,
      relatedProducts
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create product (Admin only)
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res, next) => {
  try {
    const { title, description, price, discount, category, brand, stock, rating, reviewsCount, images } = req.body;

    let productImages = [];
    if (images && Array.isArray(images)) {
      productImages = images;
    } else if (req.files) {
      productImages = req.files.map(file => `/uploads/${file.filename}`);
    } else if (req.file) {
      productImages = [`/uploads/${req.file.filename}`];
    }

    const product = await Product.create({
      title,
      description,
      price: Number(price),
      discount: discount ? Number(discount) : 0,
      category,
      brand,
      stock: Number(stock),
      rating: rating ? Number(rating) : 0,
      reviewsCount: reviewsCount ? Number(reviewsCount) : 0,
      images: productImages
    });

    res.status(201).json({
      success: true,
      product
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update product (Admin only)
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Process new images if any are uploaded
    if (req.files && req.files.length > 0) {
      req.body.images = req.files.map(file => `/uploads/${file.filename}`);
    } else if (req.file) {
      req.body.images = [`/uploads/${req.file.filename}`];
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      product
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete product (Admin only)
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (err) {
    next(err);
  }
};
