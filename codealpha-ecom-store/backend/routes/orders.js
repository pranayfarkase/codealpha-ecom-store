const express = require('express');
const { createOrder, getOrders, getOrder, updateOrderStatus } = require('../controllers/orders');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // Secure all orders routes

router
  .route('/')
  .post(createOrder)
  .get(getOrders);

router
  .route('/:id')
  .get(getOrder)
  .put(admin, updateOrderStatus);

module.exports = router;
