import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Compass, User } from 'lucide-react';

export default function BottomNav() {
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const itemClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
      isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-700'
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 items-center shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      <NavLink to="/" end className={itemClass}>
        <Home className="w-5 h-5" />
        <span>Trang chủ</span>
      </NavLink>

      <a
        href="/#danh-sach-san"
        className="flex flex-col items-center justify-center -mt-5"
      >
        <span className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 ring-4 ring-white transition">
          <Compass className="w-6 h-6" />
        </span>
        <span className="text-[11px] font-semibold text-emerald-700 mt-0.5">
          Khám phá
        </span>
      </a>

      <NavLink to={user ? '/profile' : '/login'} className={itemClass}>
        <User className="w-5 h-5" />
        <span>{user ? 'Tài khoản' : 'Đăng nhập'}</span>
      </NavLink>
    </nav>
  );
}
