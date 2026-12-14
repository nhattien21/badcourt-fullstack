const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  googleLogin,
  forgotPassword,
  resetPassword
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);

// Các route mới cho Google Login & Quên mật khẩu OTP
router.post('/google', googleLogin);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;