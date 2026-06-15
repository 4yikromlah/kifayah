import React, { useState } from 'react';
import { AppSettings } from '../types';
import { Settings, Users, Wallet, Save, RefreshCw, Check, Database, UploadCloud, AlertCircle, CheckCircle } from 'lucide-react';

interface SettingsViewProps {
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
  onResetSettings: () => void;
  userRole?: 'admin' | 'warga';
  isCloudMode?: boolean;
  onMigrateToCloud?: () => Promise<void>;
  isMigrating?: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onResetSettings,
  userRole = 'admin',
  isCloudMode = false,
  onMigrateToCloud,
  isMigrating = false,
}) => {
  const [ketuaName, setKetuaName] = useState(settings.ketuaName);
  const [sekretarisName, setSekretarisName] = useState(settings.sekretarisName);
  const [bendahara1Name, setBendahara1Name] = useState(settings.bendahara1Name);
  const [bendahara2Name, setBendahara2Name] = useState(settings.bendahara2Name);

  const [rateWeekly, setRateWeekly] = useState(settings.rateWeekly.toString());
  const [rateMonthly, setRateMonthly] = useState(settings.rateMonthly.toString());
  const [rateYearly, setRateYearly] = useState(settings.rateYearly.toString());
  const [rateDeath, setRateDeath] = useState(settings.rateDeath.toString());

  const [saved, setSaved] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);

  const handleMigration = async () => {
    if (!onMigrateToCloud) return;
    try {
      setMigrationMessage('Sedang menyinkronkan data...');
      await onMigrateToCloud();
      setMigrationMessage('Migrasi berhasil! Seluruh data lokal disinkronkan ke Neon PostgreSQL.');
    } catch (e: any) {
      setMigrationMessage(`Gagal migrasi: ${e.message}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole === 'warga') return;

    const updatedSettings: AppSettings = {
      ketuaName: ketuaName.trim() || 'H. Ahmad Sodik, M.Ag',
      sekretarisName: sekretarisName.trim() || 'Ahmad Fauzi',
      bendahara1Name: bendahara1Name.trim() || 'Wawan Hermawan',
      bendahara2Name: bendahara2Name.trim() || 'Siti Khotimah',
      rateWeekly: Number(rateWeekly) >= 0 ? Number(rateWeekly) : 10000,
      rateMonthly: Number(rateMonthly) >= 0 ? Number(rateMonthly) : 50000,
      rateYearly: Number(rateYearly) >= 0 ? Number(rateYearly) : 500000,
      rateDeath: Number(rateDeath) >= 0 ? Number(rateDeath) : 20000,
    };

    onSaveSettings(updatedSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    if (userRole === 'warga') return;
    if (confirm('Apakah Anda yakin ingin mengembalikan semua pengaturan ke nilai bawaan?')) {
      onResetSettings();
      // Use defaults to instantly reset local view state
      setKetuaName('H. Ahmad Sodik, M.Ag');
      setSekretarisName('Ahmad Fauzi');
      setBendahara1Name('Wawan Hermawan');
      setBendahara2Name('Siti Khotimah');
      setRateWeekly('10000');
      setRateMonthly('50000');
      setRateYearly('500000');
      setRateDeath('20000');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs text-left font-sans">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-5 h-5 text-teal-600 animate-spin-slow" />
          <h2 className="text-lg font-extrabold text-slate-800">Pengaturan Sistem & Kepengurusan</h2>
        </div>
        <p className="text-xs text-slate-500">Konfigurasi nama-nama pejabat penandatangan laporan dan parameter nominal iuran wajib warga.</p>
      </div>

      {/* Neon PostgreSQL Connection Status Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs text-left font-sans space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCloudMode ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-850">Integrasi Database Neon PostgreSQL</h3>
              <p className="text-xs text-slate-450 mt-0.5">Pantau status sinkronisasi sistem Anda secara real-time dengan server cloud database.</p>
            </div>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1.5 ${
            isCloudMode 
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
              : 'bg-amber-100 text-amber-800 border border-amber-300'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isCloudMode ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></span>
            {isCloudMode ? 'CONNECTED / ACTIVE (NEON CLOUD)' : 'LOCAL MODE (LOCALSTORAGE)'}
          </span>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 text-xs text-slate-650 leading-relaxed font-semibold">
          {isCloudMode ? (
            <div>
              <p className="text-emerald-800 flex items-center gap-1.5 font-bold mb-1">
                <CheckCircle className="w-4 h-4 text-emerald-600" /> Koneksi database Neon terverifikasi sukses!
              </p>
              <p>Seluruh data warga, histori iuran, inventaris, dan keuangan Anda tersimpan dengan aman di database cloud PostgreSQL pada Vercel + Neon. Perubahan data disinkronisasikan otomatis tanpa resiko data hilang saat cache browser dihapus.</p>
            </div>
          ) : (
            <div>
              <p className="text-amber-800 flex items-center gap-1.5 font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-amber-600" /> Menjalankan Kifayah Social dalam mode offline/lokal.
              </p>
              <p>Environment variable <code className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-800 font-mono">DATABASE_URL</code> belum terdeteksi. Silakan konfigurasikan koneksi string Neon PostgreSQL pada panel Vercel Anda untuk beralih ke mode cloud permanen.</p>
              
              {onMigrateToCloud && (
                <div className="mt-4 pt-4 border-t border-slate-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <span className="font-bold block text-slate-800">Sudah menambahkan database di Neon?</span>
                    <span className="text-[11px] text-slate-500">Gunakan fitur di bawah untuk memindahkan dan menyinkronkan data localStorage Anda ke database Neon.</span>
                  </div>
                  <button
                    disabled={isMigrating}
                    type="button"
                    onClick={handleMigration}
                    className="px-4 py-2 bg-teal-850 hover:bg-teal-900 duration-150 text-white font-extrabold text-[11.5px] rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    {isMigrating ? 'Mengunggah...' : 'Migrasikan Data Mandiri'}
                  </button>
                </div>
              )}

              {migrationMessage && (
                <div className={`mt-3 p-2.5 rounded-lg text-[11px] font-bold border ${
                  migrationMessage.includes('Gagal') 
                    ? 'bg-rose-50 border-rose-200 text-rose-800' 
                    : 'bg-emerald-50 border-emerald-250 text-emerald-800'
                }`}>
                  {migrationMessage}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl text-left font-sans">
        <fieldset disabled={userRole === 'warga'} className="grid grid-cols-1 md:grid-cols-2 gap-6 disabled:opacity-85">
          
          {/* Section: Organisasi & Kepengurusan */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" /> Susunan Pengurus (Penandatangan)
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nama Ketua Paguyuban / RT</label>
                <input
                  type="text"
                  value={ketuaName}
                  onChange={(e) => setKetuaName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                  placeholder="Contoh: H. Ahmad Sodik, M.Ag"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nama Sekretaris</label>
                <input
                  type="text"
                  value={sekretarisName}
                  onChange={(e) => setSekretarisName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                  placeholder="Contoh: Ahmad Fauzi"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nama Bendahara 1 (Utama)</label>
                <input
                  type="text"
                  value={bendahara1Name}
                  onChange={(e) => setBendahara1Name(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                  placeholder="Contoh: Wawan Hermawan"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nama Bendahara 2 (Pembantu)</label>
                <input
                  type="text"
                  value={bendahara2Name}
                  onChange={(e) => setBendahara2Name(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                  placeholder="Contoh: Siti Khotimah"
                />
              </div>
            </div>
          </div>

          {/* Section: Nominal Tarif & Iuran */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-teal-600" /> Tarif & Nominal Iuran (IDR)
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nominal Iuran Mingguan</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={rateWeekly}
                    onChange={(e) => setRateWeekly(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="10000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nominal Iuran Bulanan</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={rateMonthly}
                    onChange={(e) => setRateMonthly(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="50000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nominal Iuran Tahunan (1 Tahun)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={rateYearly}
                    onChange={(e) => setRateYearly(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="500000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-650 uppercase tracking-wide mb-1.55">Nominal Iuran Kematian (Per Santunan)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={rateDeath}
                    onChange={(e) => setRateDeath(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="20000"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Ditarik per kematian anggota terdaftar untuk membantu pembiayaan pemakaman luar/dalam.</p>
              </div>
            </div>
          </div>

        </fieldset>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <button
            disabled={userRole === 'warga'}
            type="button"
            onClick={handleReset}
            className={`px-4 py-2.5 border border-slate-200 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-all ${
              userRole === 'warga'
                ? 'opacity-40 bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'hover:bg-slate-100 text-slate-600 cursor-pointer'
            }`}
          >
            <RefreshCw className="w-4 h-4" /> Reset ke Bawaan
          </button>

          <div className="flex items-center gap-2">
            {saved && (
              <span className="text-xs text-emerald-600 font-bold flex items-center gap-1 animate-pulse">
                <Check className="w-4 h-4" /> Pengaturan disimpan!
              </span>
            )}
            <button
              disabled={userRole === 'warga'}
              type="submit"
              className={`px-6 py-2.5 text-xs font-bold rounded-xl inline-flex items-center gap-2 transition-all ${
                userRole === 'warga'
                  ? 'opacity-45 bg-teal-850 text-slate-300 cursor-not-allowed'
                  : 'bg-teal-800 hover:bg-teal-900 text-white cursor-pointer hover:shadow-sm'
              }`}
            >
              <Save className="w-5 h-5" /> Simpan Pengaturan
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
