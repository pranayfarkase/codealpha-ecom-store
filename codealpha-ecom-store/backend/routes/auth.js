const express = require('express');
const { check } = require('express-validator');
const { register, login, logout, getProfile, updateProfile, getUsers, deleteUser } = require('../controllers/auth');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/register',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('phone', 'Phone number is required').not().isEmpty()
  ],
  register
);

router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists()
  ],
  login
);

router.post('/logout', logout);

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

// Admin-only user management routes
router.get('/users', protect, admin, getUsers);
router.delete('/users/:id', protect, admin, deleteUser);

module.exports = router;
