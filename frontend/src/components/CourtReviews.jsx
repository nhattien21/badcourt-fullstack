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

  const renderStars = (value, onSelect = null) => (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          onClick={() => onSelect && onSelect(star)}
          className={`w-4 h-4 ${
            star <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
          } ${onSelect ? 'cursor-pointer hover:scale-110 transition' : ''}`}
        />
      ))}
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6 text-gray-800">
      {/* Tổng quan điểm đánh giá */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Đánh giá & Nhận xét thực tế</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Chỉ hiển thị đánh giá từ người chơi đã hoàn thành trận đấu tại sân
          </p>
        </div>

        <div className="flex items-center gap-4 bg-emerald-50 px-4 py-2.5 rounded-xl">
          <div className="text-center">
            <span className="text-2xl font-extrabold text-emerald-700">{stats.avgRating || '0.0'}</span>
            <span className="text-xs text-gray-500">/5</span>
            <div className="mt-0.5">{renderStars(Math.round(stats.avgRating))}</div>
          </div>
          <div className="text-xs text-gray-600 border-l border-emerald-200 pl-4 space-y-1">
            <div>Chất lượng thảm: <strong className="text-emerald-800">{stats.avgCarpet}/5 ⭐</strong></div>
            <div>Hệ thống ánh sáng: <strong className="text-emerald-800">{stats.avgLighting}/5 ⭐</strong></div>
            <div className="text-gray-400">({stats.totalReviews} lượt đánh giá)</div>
          </div>
        </div>
      </div>

      {/* Form đánh giá (Chỉ mở khóa nếu có đơn COMPLETED) */}
      {canReview ? (
        <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>Bạn đã trải nghiệm sân này — Hãy chia sẻ đánh giá của bạn:</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold">
            <div className="bg-white p-2.5 rounded-lg border border-gray-200 flex items-center justify-between">
              <span>Đánh giá chung:</span>
              {renderStars(rating, setRating)}
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-gray-200 flex items-center justify-between">
              <span>Chất lượng thảm:</span>
              {renderStars(carpetRating, setCarpetRating)}
            </div>
            <div className="bg-white p-2.5 rounded-lg border border-gray-200 flex items-center justify-between">
              <span>Ánh sáng sân:</span>
              {renderStars(lightingRating, setLightingRating)}
            </div>
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Nhận xét về độ bám thảm, độ chói của đèn, không gian thoáng mát..."
            className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs outline-none focus:border-emerald-600"
          />

          <button
            type="submit"
            disabled={submitting}
            className="bg-[#064e2b] hover:bg-emerald-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer"
          >
            {submitting ? 'Đang gửi...' : 'Gửi Đánh Giá'}
          </button>
        </form>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-amber-800">
          <Lock className="w-4 h-4 flex-shrink-0 text-amber-600" />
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
            <div key={rev._id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/60 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-gray-900">{rev.user?.fullName || 'Người chơi'}</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                    Đã chơi tại sân
                  </span>
                </div>
                {renderStars(rev.rating)}
              </div>
              <div className="text-[11px] text-gray-500 flex gap-4">
                <span>Thảm sân: <strong>{rev.carpetRating}/5</strong></span>
                <span>Ánh sáng: <strong>{rev.lightingRating}/5</strong></span>
                <span>{new Date(rev.createdAt).toLocaleDateString('vi-VN')}</span>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed pt-1">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}