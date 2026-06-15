import React, { useState } from 'react';
import { UserAccount } from '../types';
import { Lock, User, Key, Eye, EyeOff, Shield, ArrowRight, HeartHandshake, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginViewProps {
  userAccounts: UserAccount[];
  onLoginSuccess: (account: UserAccount) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ userAccounts, onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    setTimeout(() => {
      const match = userAccounts.find(
        acc => 
          acc.username.toLowerCase() === username.trim().toLowerCase() && 
          acc.password === password
      );

      if (match) {
        onLoginSuccess(match);
      } else {
        setError('Username atau Kata Sandi salah/tidak terdaftar!');
      }
      setIsLoading(false);
    }, 600);
  };

  // Helper shortcut to login fast using demo accounts
  const handleQuickLogin = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-radial from-slate-50 to-slate-100 p-4 font-sans text-slate-800">
      <div className="w-full max-w-md">
        
        {/* Animated Brand Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 bg-teal-800 text-white rounded-2xl shadow-lg shadow-teal-900/20 mb-4">
            <HeartHandshake className="w-8 h-8 text-teal-300" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Kifayah Social Portal</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Sistem Informasi Paguyuban Kematian & Iuran Warga Mandiri</p>
        </motion.div>

        {/* Credential Login Form */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/50 text-left"
        >
          <h2 className="text-base font-extrabold text-slate-800 mb-5 flex items-center gap-1.5">
            <Lock className="w-4.5 h-4.5 text-teal-700" /> Silakan Masuk Portal
          </h2>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold"
              >
                ⚠️ {error}
              </motion.div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Username Akun</label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-450">
                  <User className="w-4 h-4 text-slate-400" />
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-220 text-xs focus:ring-2 focus:ring-teal-500/20 focus:outline-none focus:border-teal-700 font-semibold text-slate-800"
                  placeholder="Masukkan username..."
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kata Sandi</label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-450">
                  <Key className="w-4 h-4 text-slate-400" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-220 text-xs focus:ring-2 focus:ring-teal-500/20 focus:outline-none focus:border-teal-700 font-semibold"
                  placeholder="Masukkan kata sandi..."
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 mt-2 bg-teal-800 hover:bg-teal-900 hover:shadow-md text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Menghubungkan...</span>
              ) : (
                <>
                  <span>Masuk Aplikasi</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo Credentials Quick Switcher */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-2 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-slate-450" /> Uji Coba Kredensial Demo:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                className="p-2 py-2 text-left border border-slate-200 hover:border-teal-600 hover:bg-teal-50/10 rounded-xl transition cursor-pointer"
              >
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Shield className="w-2.5 h-2.5 text-teal-700" /> Administrator
                </p>
                <p className="text-xs font-bold text-slate-750 mt-1">admin</p>
                <p className="text-[10px] text-slate-400 font-mono">Sandi: admin123</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('warga', 'warga123')}
                className="p-2 py-2 text-left border border-slate-200 hover:border-amber-600 hover:bg-amber-50/10 rounded-xl transition cursor-pointer"
              >
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <User className="w-2.5 h-2.5 text-amber-655" /> Warga Mandiri
                </p>
                <p className="text-xs font-bold text-slate-750 mt-1">warga</p>
                <p className="text-[10px] text-slate-400 font-mono">Sandi: warga123</p>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Footer legal credits */}
        <p className="text-center text-[10px] text-slate-400 mt-6 mt-b font-medium">
          Paguyuban Kematian RT 01 / RW 04 &copy; 2026. Seluruh hak cipta dilindungi undang-undang.
        </p>
      </div>
    </div>
  );
};
