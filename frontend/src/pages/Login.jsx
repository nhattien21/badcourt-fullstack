import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { KeyRound, X, ArrowLeft } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function Login() {
  const [email, setEmail] = useState('khachhang@gmail.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // State cho chức năng Quên mật khẩu
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Nhập email, 2: Nhập OTP & mật khẩu mới
  const [resetEmail, setResetEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      const res = await axiosClient.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.data));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  // Đăng nhập bằng Google
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setError('');
      setLoading(true);
      const res = await axiosClient.post('/auth/google', {
        credential: credentialResponse.credential,
      });
      localStorage.setItem('token', res.data.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.data));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập bằng Google thất bại');
    } finally {
      setLoading(false);
    }
  };

  // Bước 1 Quên mật khẩu: Gửi mã OTP về Email
  const handleSendOtp = async (e) => {
    e.preventDefault();
    try {
      setForgotError('');
      setForgotSuccess('');
      setForgotLoading(true);
      const res = await axiosClient.post('/auth/forgot-password', { email: resetEmail });
      setForgotSuccess(res.data.message);
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Không thể gửi mã OTP');
    } finally {
      setForgotLoading(false);
    }
  };

  // Bước 2 Quên mật khẩu: Xác nhận OTP và đặt lại mật khẩu
  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setForgotError('');
      setForgotSuccess('');
      setForgotLoading(true);
      const res = await axiosClient.post('/auth/reset-password', {
        email: resetEmail,
        otp,
        newPassword,
      });
      alert(res.data.message);
      setEmail(resetEmail);
      setPassword('');
      setIsForgotOpen(false);
      setForgotStep(1);
      setOtp('');
      setNewPassword('');
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Mã OTP không chính xác hoặc đã hết hạn');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md border border-gray-100">
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">Đăng Nhập</h2>
        {error && <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex justify-end mt-1.5">
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setForgotError('');
                  setForgotSuccess('');
                  setForgotStep(1);
                  setIsForgotOpen(true);
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
              >
                Quên mật khẩu?
              </button>
            </div>
          </div>
            <input
              type="password"
              className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-semibold transition cursor-pointer"
          >
            {loading ? 'Đang xử lý...' : 'Đăng Nhập'}
          </button>
        </form>

        {/* Ngăn cách */}
        <div className="relative flex items-center justify-center my-5">
          <div className="border-t border-gray-200 w-full"></div>
          <span className="bg-white px-3 text-xs text-gray-400 whitespace-nowrap">Hoặc</span>
          <div className="border-t border-gray-200 w-full"></div>
        </div>

        {/* Nút Đăng nhập bằng Google (Bật FedCM tránh bị trình duyệt chặn popup) */}
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Không thể kết nối tới tài khoản Google')}
            use_fedcm_for_button
            text="signin_with"
            shape="rectangular"
            size="large"
            width="360"
          />
        </div>
      </div>

      {/* Modal Quên Mật Khẩu */}
      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white w-full max-w-md rounded-xl overflow-hidden shadow-2xl border border-gray-100">
            <div className="bg-emerald-600 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5" />
                <h3 className="font-bold text-base">Khôi Phục Mật Khẩu</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="p-1 hover:bg-white/20 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {forgotStep === 1 ? (
              <form onSubmit={handleSendOtp} className="p-6 space-y-4">
                <p className="text-xs text-gray-600 leading-relaxed">
                  Nhập địa chỉ Email đã đăng ký tài khoản. Hệ thống sẽ gửi mã OTP gồm 6 chữ số về hộp thư của bạn.
                </p>

                {forgotError && (
                  <div className="text-xs text-red-600 bg-red-50 p-2.5 rounded">{forgotError}</div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email tài khoản</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Nhập email của bạn"
                    className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-semibold text-sm transition cursor-pointer"
                >
                  {forgotLoading ? 'Đang gửi mã OTP...' : 'Gửi mã OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="p-6 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep(1);
                    setForgotError('');
                  }}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Đổi email khác
                </button>

                {forgotSuccess && (
                  <div className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded">{forgotSuccess}</div>
                )}
                {forgotError && (
                  <div className="text-xs text-red-600 bg-red-50 p-2.5 rounded">{forgotError}</div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mã OTP 6 số (gửi tới {resetEmail})
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Nhập 6 chữ số"
                    className="w-full border rounded-lg px-3 py-2 text-center tracking-[0.4em] font-bold text-base outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu mới</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-semibold text-sm transition cursor-pointer"
                >
                  {forgotLoading ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}