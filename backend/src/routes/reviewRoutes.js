const express = require('express');
const router = express.Router();
const {
  getCourtReviews,
  checkReviewEligibility,
  createOrUpdateReview,
} = require('../controllers/reviewController');

// Tự động dò đúng đường dẫn file middleware xác thực trong project
let authMod;
for (const path of [
  '../middlewares/authMiddleware',
  '../middlewares/auth',
  '../middleware/auth',
  '../middleware/authMiddleware',
]) {
  try {
    authMod = require(path);
    break;
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err;
  }
}

if (!authMod) {
  throw new Error('Không tìm thấy file auth middleware trong backend/src/middleware(s)');
}

const protect = authMod.protect || authMod.verifyToken || authMod.auth || authMod;

router.get('/court/:courtId', getCourtReviews);
router.get('/check-eligibility/:courtId', protect, checkReviewEligibility);
router.post('/', protect, createOrUpdateReview);

module.exports = router;