const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Court = require('../models/Court');

// Lấy danh sách tất cả _id của cụm sân có cùng tên (tránh lệch _id khi re-seed DB)
const getMatchingCourtIds = async (courtId) => {
  const ids = [courtId];
  try {
    const court = await Court.findById(courtId).select('name');
    if (court && court.name) {
      const sameNameCourts = await Court.find({ name: court.name }).select('_id');
      sameNameCourts.forEach((c) => {
        if (!ids.some((id) => String(id) === String(c._id))) {
          ids.push(c._id);
        }
      });
    }
  } catch (err) {
    console.error('Lỗi tìm courtIds tương ứng:', err.message);
  }
  return ids;
};

// Tự động cập nhật các đơn đã qua giờ chơi sang COMPLETED (theo giờ Việt Nam UTC+7)
const autoCompleteUserBookings = async (userId) => {
  try {
    const now = new Date();
    const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const currentDateStr = vnTime.toISOString().slice(0, 10);
    const currentHourStr = vnTime.toISOString().slice(11, 16);

    await Booking.updateMany(
      {
        user: userId,
        status: { $in: ['PENDING', 'CONFIRMED'] },
        $or: [
          { bookingDate: { $lt: currentDateStr } },
          {
            bookingDate: currentDateStr,
            endTime: { $lte: currentHourStr },
          },
        ],
      },
      { $set: { status: 'COMPLETED' } }
    );
  } catch (error) {
    console.error('Lỗi tự động cập nhật đơn COMPLETED:', error.message);
  }
};

// @desc    Lấy danh sách đánh giá & điểm trung bình của 1 sân
// @route   GET /api/v1/reviews/court/:courtId
// @access  Public
exports.getCourtReviews = async (req, res) => {
  try {
    const { courtId } = req.params;
    const courtIds = await getMatchingCourtIds(courtId);

    const reviews = await Review.find({ court: { $in: courtIds } })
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
    const { courtId } = req.params;
    await autoCompleteUserBookings(req.user._id);
    const courtIds = await getMatchingCourtIds(courtId);

    const completedBooking = await Booking.findOne({
      user: req.user._id,
      court: { $in: courtIds },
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

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Vui lòng nhập nhận xét về sân!' });
    }

    await autoCompleteUserBookings(req.user._id);
    const courtIds = await getMatchingCourtIds(courtId);

    // 1. KIỂM TRA ĐIỀU KIỆN: Phải có ít nhất 1 đơn COMPLETED tại cụm sân này
    const hasCompleted = await Booking.findOne({
      user: req.user._id,
      court: { $in: courtIds },
      status: 'COMPLETED',
    });

    if (!hasCompleted) {
      return res.status(403).json({
        message: 'Chỉ khách hàng đã hoàn thành lượt chơi (COMPLETED) tại sân này mới được đánh giá!',
      });
    }

    // 2. Cập nhật nếu user đã từng đánh giá sân này, ngược lại tạo mới
    let review = await Review.findOne({
      user: req.user._id,
      court: { $in: courtIds },
    });

    if (review) {
      review.court = courtId;
      review.rating = Number(rating);
      review.carpetRating = Number(carpetRating || rating);
      review.lightingRating = Number(lightingRating || rating);
      review.comment = comment.trim();
      await review.save();
    } else {
      review = await Review.create({
        user: req.user._id,
        court: courtId,
        rating: Number(rating),
        carpetRating: Number(carpetRating || rating),
        lightingRating: Number(lightingRating || rating),
        comment: comment.trim(),
      });
    }

    await review.populate('user', 'fullName');

    res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi đánh giá chất lượng sân!',
      data: review,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};