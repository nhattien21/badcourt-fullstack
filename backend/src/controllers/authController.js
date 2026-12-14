const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { sendResetPasswordEmail } = require('../utils/sendEmail');

// Hàm sinh JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
};

// @desc    Đăng ký tài khoản
// @route   POST /api/v1/auth/register
exports.register = async (req, res) => {
  try {
    const { fullName, phoneNumber, email, password } = req.body;

    const userExists = await User.findOne({ $or: [{ email }, { phoneNumber }] });
    if (userExists) {
      return res.status(400).json({ message: 'Email hoặc số điện thoại đã được đăng ký' });
    }

    const user = await User.create({
      fullName,
      phoneNumber,
      email,
      password
    });

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Đăng nhập
// @route   POST /api/v1/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác' });
    }

    if (user.status === 'BLOCKED') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa' });
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Lấy thông tin người dùng hiện tại
// @route   GET /api/v1/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Đăng nhập / Tự động tạo tài khoản bằng Google
// @route   POST /api/v1/auth/google
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ message: 'Thiếu mã xác thực Google (credential)' });
    }

    const googleRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    const payload = await googleRes.json();

    if (!googleRes.ok || !payload.email) {
      return res.status(401).json({ message: 'Token Google không hợp lệ hoặc đã hết hạn' });
    }

    let user = await User.findOne({ email: payload.email.toLowerCase() });

    if (!user) {
      user = await User.create({
        fullName: payload.name || payload.email.split('@')[0],
        email: payload.email.toLowerCase(),
        googleId: payload.sub,
        avatar: payload.picture || '',
        role: 'CUSTOMER'
      });
    } else {
      if (user.status === 'BLOCKED') {
        return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa' });
      }
      if (!user.googleId) {
        user.googleId = payload.sub;
        if (!user.avatar && payload.picture) user.avatar = payload.picture;
        await user.save();
      }
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        avatar: user.avatar,
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Gửi mã OTP 6 số về Email để khôi phục mật khẩu
// @route   POST /api/v1/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Vui lòng nhập địa chỉ Email!' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản nào đăng ký với Email này!' });
    }

    if (user.status === 'BLOCKED') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.resetPasswordOtp = otp;
    user.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendResetPasswordEmail({
      toEmail: user.email,
      fullName: user.fullName,
      otp
    });

    res.json({
      success: true,
      message: 'Mã OTP 6 số đã được gửi về Email của bạn. Vui lòng kiểm tra hộp thư!'
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể gửi email OTP: ' + error.message });
  }
};

// @desc    Xác thực OTP và đặt mật khẩu mới
// @route   POST /api/v1/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ Email, mã OTP và mật khẩu mới!' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordOtp: otp.trim(),
      resetPasswordExpire: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Mã OTP không chính xác hoặc đã hết hạn!' });
    }

    user.password = newPassword;
    user.resetPasswordOtp = null;
    user.resetPasswordExpire = null;
    await user.save();

    res.json({
      success: true,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};