import React, { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { Star, ShieldCheck, Lock } from 'lucide-react';

export default function CourtReviews({ courtId }) {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ totalReviews: 0, avgRating: 0, avgCarpet: 0, avgLighting: 0 });
  const [canReview, setCanReview] = useState(false);

  const [rating, setRating] = useState(5);
  const [carpetRating, setCarpetRating] = useState(5);
  const [lightingRating, setLightingRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isLoggedIn = Boolean(localStorage.getItem('token') || localStorage.getItem('user'));

  const loadReviews = async () => {
    try {
      const res = await axiosClient.get(`/reviews/court/${courtId}`);
      setReviews(res.data.data || []);
      setStats(res.data.stats || { totalReviews: 0, avgRating: 0, avgCarpet: 0, avgLighting: 0 });

      if (isLoggedIn) {
        const eligRes = await axiosClient.get(`/reviews/check-eligibility/${courtId}`);
        setCanReview(eligRes.data.canReview);
      }
    } catch (err) {
      console.error('Lỗi tải đánh giá:', err);
    }
  };

  useEffect(() => {
    if (courtId) loadReviews();
  }, [courtId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    try {
      setSubmitting(true);
      await axiosClient.post('/reviews', {
        courtId,
        rating,
        carpetRating,
        lightingRating,
        comment,
      });
      setComment('');
      await loadReviews();
      alert('Đã gửi đánh giá thành công!');
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể gửi đánh giá!');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (value, onSelect = null, sizeClass = 'w-5 h-5') => (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          onClick={() => onSelect && onSelect(star)}
          className={`${sizeClass} ${
            star <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
          } ${onSelect ? 'cursor-pointer hover:scale-110 transition-transform' : ''}`}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-5 text-gray-800">
      {/* Tiêu đề & Bảng điểm tổng hợp */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">Đánh giá & Nhận xét thực tế</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Chỉ hiển thị đánh giá từ người chơi đã hoàn thành trận đấu tại sân
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between gap-3">
          {/* Điểm trung bình bên trái */}
          <div className="flex flex-col items-center justify-center pr-3 border-r border-emerald-200 flex-shrink-0">
            <div className="flex items-baseline">
              <span className="text-3xl font-extrabold text-emerald-700">{stats.avgRating || '0.0'}</span>
              <span className="text-xs font-semibold text-gray-500 ml-0.5">/5</span>
            </div>
            <div className="mt-1">{renderStars(Math.round(stats.avgRating), null, 'w-4 h-4')}</div>
            <span className="text-[11px] text-gray-500 mt-1">({stats.totalReviews} lượt đánh giá)</span>
          </div>

          {/* Chi tiết thảm & ánh sáng bên phải */}
          <div className="flex-1 space-y-2 text-xs text-gray-700">
            <div className="flex items-center justify-between bg-white/80 px-3 py-2 rounded-xl">
              <span className="font-medium">Chất lượng thảm:</span>
              <span className="font-bold text-emerald-800 flex items-center gap-1 whitespace-nowrap">
                {stats.avgCarpet}/5 <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              </span>
            </div>
            <div className="flex items-center justify-between bg-white/80 px-3 py-2 rounded-xl">
              <span className="font-medium">Hệ thống ánh sáng:</span>
              <span className="font-bold text-emerald-800 flex items-center gap-1 whitespace-nowrap">
                {stats.avgLighting}/5 <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Form đánh giá (Xếp dọc 3 hàng rõ ràng, không bị tràn sao) */}
      {canReview ? (
        <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-3.5">
          <div className="flex items-start gap-2 text-xs font-bold text-emerald-700 leading-relaxed">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>Bạn đã trải nghiệm sân này — Hãy chia sẻ đánh giá của bạn:</span>
          </div>

          <div className="space-y-2.5">
            <div className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-800">Đánh giá chung</span>
              {renderStars(rating, setRating, 'w-6 h-6')}
            </div>

            <div className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-800">Chất lượng thảm</span>
              {renderStars(carpetRating, setCarpetRating, 'w-6 h-6')}
            </div>

            <div className="bg-white px-3.5 py-2.5 rounded-xl border border-gray-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-800">Ánh sáng sân</span>
              {renderStars(lightingRating, setLightingRating, 'w-6 h-6')}
            </div>
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Nhận xét về độ bám thảm, độ chói của đèn, không gian thoáng mát..."
            className="w-full bg-white border border-gray-200 rounded-xl p-3.5 text-sm outline-none focus:border-emerald-600 leading-relaxed"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#064e2b] hover:bg-emerald-800 text-white text-sm font-bold py-3 rounded-xl transition cursor-pointer shadow-xs"
          >
            {submitting ? 'Đang gửi đánh giá...' : 'Gửi Đánh Giá'}
          </button>
        </form>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-800 leading-relaxed">
          <Lock className="w-4 h-4 flex-shrink-0 text-amber-600 mt-0.5" />
          <span>
            Tính năng viết đánh giá chỉ mở khóa đối với tài khoản đã đặt và <strong>hoàn thành lượt chơi (COMPLETED)</strong> tại cụm sân này.
          </span>
        </div>
      )}

      {/* Danh sách bình luận */}
      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-4">Chưa có đánh giá nào cho sân này.</p>
        ) : (
          reviews.map((rev) => (
            <div key={rev._id} className="p-4 rounded-2xl border border-gray-100 bg-gray-50/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-gray-900">{rev.user?.fullName || 'Người chơi'}</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                    Đã chơi tại sân
                  </span>
                </div>
                {renderStars(rev.rating, null, 'w-4 h-4')}
              </div>

              <div className="text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
                <span>Thảm: <strong className="text-gray-700">{rev.carpetRating}/5</strong></span>
                <span>Ánh sáng: <strong className="text-gray-700">{rev.lightingRating}/5</strong></span>
                <span>{new Date(rev.createdAt).toLocaleDateString('vi-VN')}</span>
              </div>

              <p className="text-sm text-gray-700 leading-relaxed pt-1">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}