const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    court: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Court',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    carpetRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5,
    },
    lightingRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Vui lòng nhập nhận xét về chất lượng thảm và ánh sáng'],
      trim: true,
    },
  },
  { timestamps: true }
);

// Mỗi khách hàng chỉ gửi 1 đánh giá cho mỗi cụm sân (có thể cập nhật lại)
reviewSchema.index({ user: 1, court: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);