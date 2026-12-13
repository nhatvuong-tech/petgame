import React, { useEffect, useState } from 'react';
import { BookOpen, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { SPECIES_META, type PetSpecies } from '../types/game.ts';
import { apiRequest, setAuthToken } from '../utils/api.ts';
import { GuideModal } from './GuideModal.tsx';
import { PetSprite } from './PetSprite.tsx';

const WELCOME_ART = '/src/assets/images/companion_welcome_art_1797147123841.jpg';

interface AuthScreenProps {
  onAuthenticated: (role: 'employee' | 'admin') => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'admin'>('login');
  const [showGuide, setShowGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regCharName, setRegCharName] = useState('');
  const [regDept, setRegDept] = useState('Kỹ thuật');
  const [regPetName, setRegPetName] = useState('');
  const [regSpecies, setRegSpecies] = useState<PetSpecies>('mochi_cat');

  // Forgot Password fields
  const [resetEmail, setResetEmail] = useState('');
  const [resetPin, setResetPin] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');

  // Admin setup / login
  const [adminStatus, setAdminStatus] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');

  useEffect(() => {
    apiRequest<{ envConfigured: boolean; claimed: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => setAdminStatus({ envConfigured: false, claimed: false }));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ token: string; user: { role: 'employee' | 'admin' } }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ token: string; user: { role: 'employee' | 'admin' } }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
          recoveryPin: regPin,
          characterName: regCharName,
          department: regDept,
          petName: regPetName,
          species: regSpecies,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: resetEmail,
          recoveryPin: resetPin,
          newPassword: resetNewPass,
        }),
      });
      setNotice(res.message);
      setMode('login');
      setLoginEmail(resetEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint =
        adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
          ? '/api/auth/admin-claim'
          : '/api/auth/admin-login';
      const res = await apiRequest<{ token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ passcode: adminPasscode }),
      });
      setAuthToken(res.token);
      onAuthenticated('admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xác thực quản trị thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-4 sm:p-8">
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        {/* Left Key Art Showcase */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-indigo-300 tracking-wide">Trò chơi công sở nội bộ</p>
            <h1 className="font-display text-3xl font-bold tracking-tight mt-2 text-balance">
              My Little Companion
            </h1>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Nhận nuôi người bạn đồng hành riêng tại bàn làm việc. Chăm sóc mỗi ngày, trang trí căn phòng và kết nối cùng đồng nghiệp khắp công ty.
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-slate-700 aspect-[4/3] bg-slate-800">
            <img
              src={WELCOME_ART}
              alt="Góc bàn làm việc cùng thú cưng ảo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-400">
              Lưu trữ & tính toán thời gian thực trên máy chủ.
            </span>
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Hướng dẫn
            </button>
          </div>
        </div>

        {/* Right Auth Forms */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          {/* Segmented Mode Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Nhân viên mới
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'forgot' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Quên mật khẩu
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                mode === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Quản trị
            </button>
          </div>

          {notice && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}
          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Chào mừng trở lại</h2>
                <p className="text-xs text-slate-500 mt-1">Đăng nhập để thăm thú cưng của bạn ngay.</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email nhân viên</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="ten.ban@congty.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang đăng nhập...' : 'Vào phòng thú cưng'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-indigo-600" />
                  Tạo tài khoản & Nhận nuôi thú cưng
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email công ty</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="an.nguyen@congty.vn"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu (tối thiểu 6 ký tự)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tên nhân vật của bạn</label>
                  <input
                    type="text"
                    required
                    value={regCharName}
                    onChange={(e) => setRegCharName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng ban</label>
                  <select
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Kỹ thuật">Kỹ thuật</option>
                    <option value="Thiết kế">Thiết kế</option>
                    <option value="Sản phẩm">Sản phẩm</option>
                    <option value="Nhân sự">Nhân sự</option>
                    <option value="Kinh doanh">Kinh doanh</option>
                    <option value="Vận hành">Vận hành</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tên thú cưng</label>
                  <input
                    type="text"
                    required
                    value={regPetName}
                    onChange={(e) => setRegPetName(e.target.value)}
                    placeholder="Ví dụ: Bánh Bao"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã khôi phục (4-12 ký tự)</label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={12}
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="Dùng khi quên mật khẩu"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Chọn thú cưng ban đầu</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(Object.keys(SPECIES_META) as PetSpecies[]).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setRegSpecies(sp)}
                      className={`p-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                        regSpecies === sp
                          ? 'border-indigo-600 bg-indigo-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-center">
                        <PetSprite species={sp} status="healthy" animMode="idle" size={64} />
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1">{SPECIES_META[sp].label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang khởi tạo...' : 'Nhận nuôi & Bắt đầu chơi'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-indigo-600" />
                  Khôi phục mật khẩu
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Nhập Email và Mã khôi phục cá nhân bạn đã tạo khi đăng ký để đặt lại mật khẩu.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email nhân viên</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mã khôi phục cá nhân</label>
                <input
                  type="text"
                  required
                  value={resetPin}
                  onChange={(e) => setResetPin(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}
              </button>
            </form>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                    ? 'Thiết lập Mật mã Quản trị lần đầu'
                    : 'Đăng nhập Quản trị viên Công ty'}
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                    ? 'Chưa có mật mã quản trị được cấu hình. Hãy tạo mật mã đầu tiên (tối thiểu 6 ký tự) để mở khóa Bảng điều khiển quản trị.'
                    : 'Nhập mật mã quản trị để truy cập quản lý nhân viên, vật phẩm, nhiệm vụ và sự kiện.'}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mật mã quản trị</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {busy
                  ? 'Đang xác thực...'
                  : adminStatus && !adminStatus.envConfigured && !adminStatus.claimed
                    ? 'Lưu mật mã & Mở Quản trị'
                    : 'Mở Bảng điều khiển Quản trị'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
