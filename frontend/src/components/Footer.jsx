import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, Clock, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#053d22] text-emerald-50/85 border-t border-white/10 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Cột 1: Thông tin BADCourt */}
        <div>
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-xl font-extrabold tracking-tight text-white">
              BAD<span className="text-amber-300">Court</span>
            </span>
          </Link>
          <p className="mt-3 text-sm text-emerald-100/75 leading-relaxed max-w-xs">
            Nền tảng đặt sân cầu lông trực tuyến — kiểm tra giờ trống theo từng thảm sân và nhận xác nhận qua email tức thì.
          </p>
        </div>

        {/* Cột 2: Liên kết nhanh */}
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
            Liên kết nhanh
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-amber-300 transition">
                Trang chủ
              </Link>
            </li>
            <li>
              <a href="/#danh-sach-san" className="hover:text-amber-300 transition">
                Danh sách sân
              </a>
            </li>
            <li>
              <Link to="/login" className="hover:text-amber-300 transition">
                Đăng nhập
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-amber-300 transition">
                Đăng ký tài khoản
              </Link>
            </li>
          </ul>
        </div>

        {/* Cột 3: Hỗ trợ */}
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
            Hỗ trợ & Liên hệ
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-amber-300 shrink-0" />
              <a href="tel:19001234" className="hover:text-amber-300 transition">
                Hotline: 1900 1234
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-amber-300 shrink-0" />
              <a href="mailto:support@badcourt.vn" className="hover:text-amber-300 transition">
                support@badcourt.vn
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Hoạt động: 06:00 – 22:00 hàng ngày</span>
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>TP. Hồ Chí Minh</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-emerald-100/60">
        © {new Date().getFullYear()} BADCourt. Hệ thống đặt sân cầu lông trực tuyến.
      </div>
    </footer>
  );
}
