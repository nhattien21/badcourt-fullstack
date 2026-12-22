import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User, LogOut, Shield } from 'lucide-react';

const readAuth = () => {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
};

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [auth, setAuth] = useState(readAuth);
  const [avatarError, setAvatarError] = useState(false);

  const { token, user } = auth;

  // Đồng bộ token/user khi đổi trang (hiển thị ngay avatar Google sau khi đăng nhập)
  useEffect(() => {
    const syncAuth = () => {
      setAuth(readAuth());
      setAvatarError(false);
    };
    syncAuth();
    window.addEventListener('storage', syncAuth);
    return () => window.removeEventListener('storage', syncAuth);
  }, [location.pathname]);

  // Xử lý bấm Logo hoặc Danh Sách Sân: reset ô tìm kiếm & bộ lọc
  const handleLogoOrHomeClick = (e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      window.dispatchEvent(new Event('resetHomeSearch'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth({ token: null, user: null });
    navigate('/login');
  };

  return (
    <nav className="bg-[#1b6b3e]/90 backdrop-blur-md text-white shadow-sm sticky top-0 z-40 border-b border-white/15">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* LOGO BỌC KHUNG TRÒN TINH TẾ */}
        <Link
          to="/"
          onClick={handleLogoOrHomeClick}
          className="flex items-center gap-2.5 group cursor-pointer shrink-0"
        >
          <div className="w-10 h-10 rounded-full bg-white/15 border border-white/30 flex items-center justify-center shadow-xs group-hover:scale-105 group-hover:bg-white/25 transition">
            <span className="text-xl select-none">🏸</span>
          </div>
          <span className="text-2xl font-black tracking-tight text-white group-hover:text-amber-300 transition">
            BADCourt
          </span>
        </Link>

        {/* CÁC NÚT ĐIỀU HƯỚNG VÀ TÀI KHOẢN */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/"
            onClick={handleLogoOrHomeClick}
            className={`hidden md:inline-block text-xs font-semibold px-3 py-2 rounded-lg transition cursor-pointer whitespace-nowrap ${
              location.pathname === '/'
                ? 'bg-white/15 text-white'
                : 'hover:bg-white/10 text-emerald-100 hover:text-white'
            }`}
          >
            Danh Sách Sân
          </Link>

          <Link
            to="/explore"
            className={`hidden md:inline-block text-xs font-semibold px-3 py-2 rounded-lg transition whitespace-nowrap ${
              location.pathname === '/explore'
                ? 'bg-white/15 text-white'
                : 'hover:bg-white/10 text-emerald-100 hover:text-white'
            }`}
          >
            Khám Phá
          </Link>

          {token && user ? (
            <>
              {user.role === 'ADMIN' ? (
                <Link
                  to="/admin"
                  className="bg-emerald-800/90 hover:bg-emerald-900 text-white text-xs font-bold px-3 sm:px-3.5 py-2 rounded-lg flex items-center gap-1.5 border border-emerald-600 shadow-xs whitespace-nowrap transition"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Quản Trị</span>
                </Link>
              ) : (
                <Link
                  to="/my-bookings"
                  className={`text-xs font-semibold px-2.5 sm:px-3 py-2 rounded-lg transition whitespace-nowrap ${
                    location.pathname === '/my-bookings'
                      ? 'bg-white/15 text-white'
                      : 'hover:bg-white/10 text-emerald-100 hover:text-white'
                  }`}
                >
                  Lịch Của Tôi
                </Link>
              )}

              {/* Ảnh đại diện Google + Tên người dùng */}
              <div className="flex items-center gap-2 bg-[#124d2c]/90 pl-1 pr-2.5 sm:pr-3 py-1 rounded-full border border-emerald-600/60 text-xs font-semibold">
                {user.avatar && !avatarError ? (
                  <img
                    src={user.avatar}
                    alt={user.fullName || 'Avatar'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-amber-300/70 shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5 text-amber-300" />
                  </div>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.fullName || user.email || 'Người dùng'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Đăng Xuất"
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-2.5 sm:px-3 py-2 rounded-lg flex items-center gap-1.5 shadow-xs transition cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Đăng Xuất</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-xs font-bold px-3.5 sm:px-4 py-2 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition whitespace-nowrap"
              >
                Đăng Nhập
              </Link>
              <Link
                to="/register"
                className="bg-[#e69b24] hover:bg-[#cf8819] text-white text-xs font-bold px-3.5 sm:px-4 py-2 rounded-lg shadow-sm transition whitespace-nowrap"
              >
                Đăng Ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
