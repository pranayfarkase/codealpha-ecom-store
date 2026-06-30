const express = require('express');
const { getCart, addToCart, updateCart, removeFromCart } = require('../controllers/cart');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // Secure all cart routes

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/update', updateCart);
router.delete('/remove', removeFromCart);

module.exports = router;
