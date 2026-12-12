const express = require('express');
const router = express.Router();
const {
  getCourtReviews,
  checkReviewEligibility,
  createOrUpdateReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/court/:courtId', getCourtReviews);
router.get('/check-eligibility/:courtId', protect, checkReviewEligibility);
router.post('/', protect, createOrUpdateReview);

module.exports = router;