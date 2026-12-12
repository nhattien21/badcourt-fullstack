const Review = require('../models/Review');
const Booking = require('../models/Booking');

// @desc    Lấy danh sách đánh giá & điểm trung bình của 1 sân
// @route   GET /api/v1/reviews/court/:courtId
// @access  Public
exports.getCourtReviews = async (req, res) => {
  try {
    const { courtId } = req.params;
    const reviews = await Review.find({ court: courtId })
      .populate('user', 'fullName')
      .sort({ createdAt: -1 });

    const total = reviews.length;
    const avgRating = total
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
      : 0;
    const avgCarpet = total
      ? (reviews.reduce((sum, r) => sum + r.carpetRating, 0) / total).toFixed(1)
      : 0;
    const avgLighting = total
      ? (reviews.reduce((sum, r) => sum + r.lightingRating, 0) / total).toFixed(1)
      : 0;

    res.json({
      success: true,
      stats: {
        totalReviews: total,
        avgRating: Number(avgRating),
        avgCarpet: Number(avgCarpet),
        avgLighting: Number(avgLighting),
      },
      data: reviews,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Kiểm tra user hiện tại có đơn COMPLETED ở sân này không
// @route   GET /api/v1/reviews/check-eligibility/:courtId
// @access  Private
exports.checkReviewEligibility = async (req, res) => {
  try {
    const completedBooking = await Booking.findOne({
      user: req.user._id,
      court: req.params.courtId,
      status: 'COMPLETED',
    });

    res.json({
      success: true,
      canReview: Boolean(completedBooking),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Gửi hoặc cập nhật đánh giá (Bắt buộc có đơn COMPLETED)
// @route   POST /api/v1/reviews
// @access  Private
exports.createOrUpdateReview = async (req, res) => {
  try {
    const { courtId, rating, carpetRating, lightingRating, comment } = req.body;

    // 1. KIỂM TRA ĐIỀU KIỆN: Phải có ít nhất 1 đơn COMPLETED tại sân này
    const hasCompleted = await Booking.findOne({
      user: req.user._id,
      court: courtId,
      status: 'COMPLETED',
    });

    if (!hasCompleted) {
      return res.status(403).json({
        message: 'Chỉ khách hàng đã hoàn thành lượt chơi (COMPLETED) tại sân này mới được đánh giá!',
      });
    }

    // 2. Tạo mới hoặc cập nhật đánh giá cũ của user tại sân này
    const review = await Review.findOneAndUpdate(
      { user: req.user._id, court: courtId },
      {
        rating: Number(rating),
        carpetRating: Number(carpetRating || rating),
        lightingRating: Number(lightingRating || rating),
        comment,
      },
      { new: true, upsert: true, runValidators: true }
    ).populate('user', 'fullName');

    res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi đánh giá chất lượng sân!',
      data: review,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};