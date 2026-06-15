import React from 'react';
import { Citizen, DeathService, InventoryItem, FinancialTransaction, AppSettings, Announcement } from '../types';
import { formatCurrency, formatIndonesianDate } from '../utils';
import { Users, HeartHandshake, ShieldAlert, Wallet, Plus, ArrowUpRight, ArrowDownRight, Package, AlertTriangle, Megaphone, ChevronRight, Pin } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardViewProps {
  citizens: Citizen[];
  deathServices: DeathService[];
  inventory: InventoryItem[];
  finances: FinancialTransaction[];
  onNavigate: (tab: string, arg?: string) => void;
  currentCitizen?: Citizen;
  settings?: AppSettings;
  announcements?: Announcement[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  citizens,
  deathServices,
  inventory,
  finances,
  onNavigate,
  currentCitizen,
  settings,
  announcements = [],
}) => {
  // Compute Stats
  const activeCitizens = citizens.filter(c => c.status === 'Aktif').length;
  const pendingDeathServices = deathServices.filter(s => s.status === 'Proses').length;
  
  // Calculate borrowed/used items from inventory
  const totalItemsRef = inventory.reduce((acc, item) => acc + item.totalQuantity, 0);
  const availableItemsRef = inventory.reduce((acc, item) => acc + item.availableQuantity, 0);
  const activeBorrowedItems = totalItemsRef - availableItemsRef;

  // Calculate Balance
  const totalIn = finances.filter(tx => tx.type === 'masuk').reduce((acc, tx) => acc + tx.amount, 0);
  const totalOut = finances.filter(tx => tx.type === 'keluar').reduce((acc, tx) => acc + tx.amount, 0);
  const cashBalance = totalIn - totalOut;

  // Recent transactions
  const recentTransactions = [...finances].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  // Recent Death Services
  const recentDeathServices = [...deathServices].slice(0, 2);

  // Indonesian Month List
  const INDONESIAN_MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  // Calculate monthly dues reminder if citizens is connected
  let duesReminder = null;
  if (currentCitizen) {
    const citizenFinances = finances.filter(tx => tx.payerCitizenId === currentCitizen.id && tx.type === 'masuk');
    const totalYearlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran 1 Tahun')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const yearlyRate = settings?.rateYearly ?? 500000;
    const isYearlyPaid = citizenFinances.some(tx => tx.category === 'Iuran 1 Tahun') || totalYearlyPaid >= yearlyRate;

    const totalMonthlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Bulanan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const monthlyRate = settings?.rateMonthly ?? 50000;
    const monthsPaidCount = isYearlyPaid ? 12 : Math.floor(totalMonthlyPaid / monthlyRate);

    // Get current month based on real date, default to June index (5) since system date is June 2026
    const currentDate = new Date();
    const activeMonthIndex = currentDate.getFullYear() === 2026 ? currentDate.getMonth() : 5; // index 5 is June

    const unpaidMonthsDetail: string[] = [];
    for (let i = 0; i <= activeMonthIndex; i++) {
      if (i >= monthsPaidCount) {
        unpaidMonthsDetail.push(INDONESIAN_MONTHS[i]);
      }
    }

    if (!isYearlyPaid && unpaidMonthsDetail.length > 0) {
      const unpaidAmount = unpaidMonthsDetail.length * monthlyRate;
      duesReminder = {
        unpaidMonths: unpaidMonthsDetail,
        count: unpaidMonthsDetail.length,
        amount: unpaidAmount,
        rate: monthlyRate,
        monthsPaidCount,
        isWarning: unpaidMonthsDetail.length >= 3
      };
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Monthly Contribution Reminder for Citizen */}
      {duesReminder && currentCitizen && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-left font-sans border-2 ${
            duesReminder.isWarning 
              ? 'bg-rose-50 border-rose-300 shadow-rose-100/50' 
              : 'bg-amber-50 border-amber-200'
          }`}
          id="dues-warning-banner"
        >
          <div className="flex gap-4 items-start">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
              duesReminder.isWarning
                ? 'bg-rose-500/10 text-rose-700 border-rose-200 animate-bounce'
                : 'bg-amber-500/10 text-amber-700 border-amber-200'
            }`}>
              <AlertTriangle className={`w-6 h-6 ${duesReminder.isWarning ? 'animate-pulse' : ''}`} />
            </div>
            <div className="space-y-1">
              <span className={`inline-flex items-center gap-1.5 text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${
                duesReminder.isWarning
                  ? 'bg-rose-600 text-white'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {duesReminder.isWarning ? '⚠️ ALARM SOSIAL / PERINGATAN KERAS' : 'Pengingat Iuran Bulanan'}
              </span>
              <h3 className="text-sm font-black text-slate-800">
                Hi, {currentCitizen.name}! {duesReminder.isWarning ? 'Sanksi Penangguhan Layanan Menanti' : 'Anda memiliki tunggakan iuran bulanan'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                {duesReminder.isWarning ? (
                  <>
                    <strong className="text-rose-700">Peringatan:</strong> Pembayaran iuran bulanan Anda belum terbayar selama <b className="text-rose-800 font-bold">{duesReminder.count} bulan terakhir (batas limit aman adalah 3 bulan)</b>. Mohon segera diselesaikan demi kelancaran administrasi paguyuban.
                  </>
                ) : (
                  <>
                    Berdasarkan data kas RT, pembayaran iuran Anda baru tercatat sebanyak <b className="text-teal-900 font-bold">{duesReminder.monthsPaidCount} bulan</b>. 
                    Anda belum melunasi iuran wajib untuk bulan:
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {duesReminder.unpaidMonths.map((m, idx) => (
                  <span 
                    key={idx} 
                    className={`px-2.5 py-1 font-extrabold text-[10px] rounded-lg border transition-all font-mono ${
                      duesReminder.isWarning
                        ? 'bg-rose-100 border-rose-250 text-rose-950 hover:bg-rose-200'
                        : 'bg-amber-200/60 hover:bg-amber-200 text-amber-950 border-amber-300'
                    }`}
                  >
                    📅 {m}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-end md:items-center gap-4 shrink-0 self-stretch justify-center md:justify-end">
            <div className="text-left md:text-right">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Tunggakan</p>
              <p className={`text-lg font-black ${duesReminder.isWarning ? 'text-rose-800' : 'text-amber-800'}`}>{formatCurrency(duesReminder.amount)}</p>
              <p className="text-[9px] text-slate-400 italic">Tarif: {formatCurrency(duesReminder.rate)} / bulan</p>
            </div>
            <button 
              onClick={() => onNavigate('Histori Saya')}
              className={`px-4 py-2.5 text-white font-extrabold rounded-xl text-xs transition-all shadow-sm cursor-pointer flex items-center gap-1.5 justify-center self-stretch sm:self-auto ${
                duesReminder.isWarning
                  ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 shadow-rose-600/10'
                  : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 shadow-amber-600/10'
              }`}
            >
              Rincian Iuran <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        
        {/* Metric 1 */}
        <div 
          onClick={() => onNavigate('Data Warga')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-teal-500 hover:shadow-md transition-all group"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Warga</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{activeCitizens}</h3>
            <p className="text-[11px] text-teal-600 font-medium group-hover:underline mt-1 flex items-center gap-1">
              Kelola Data Warga <ArrowUpRight className="w-3 h-3" />
            </p>
          </div>
          <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition-all">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div 
          onClick={() => onNavigate('Layanan Kematian')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-teal-500 hover:shadow-md transition-all group"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Layanan Proses</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{pendingDeathServices}</h3>
            <p className="text-[11px] text-orange-600 font-medium group-hover:underline mt-1 flex items-center gap-1">
              Selesai atau Proses <ArrowUpRight className="w-3 h-3" />
            </p>
          </div>
          <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-all">
            <HeartHandshake className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div 
          onClick={() => onNavigate('Inventaris')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-teal-500 hover:shadow-md transition-all group"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Alat Sedang Dipakai</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{activeBorrowedItems} / {totalItemsRef}</h3>
            <p className="text-[11px] text-blue-600 font-medium group-hover:underline mt-1 flex items-center gap-1">
              Inventarisasi Fasilitas <ArrowUpRight className="w-3 h-3" />
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
            <Package className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div 
          onClick={() => onNavigate('Keuangan')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-teal-500 hover:shadow-md transition-all group"
        >
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Saldo Khas Masjid</p>
            <h3 className="text-lg font-bold text-emerald-600 mt-1 tracking-tight">{formatCurrency(cashBalance)}</h3>
            <p className="text-[11px] text-emerald-600 font-medium group-hover:underline mt-1 flex items-center gap-1">
              Mutasi Kas Utama <ArrowUpRight className="w-3 h-3" />
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* Pinned & Recent Announcements Board */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left font-sans">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Papan Informasi & Pengumuman Terbaru</h2>
              <p className="text-[10px] text-slate-450">Pengumuman penting dan agenda warga paguyuban rukun kifayah</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('Informasi')}
            className="text-xs text-teal-600 font-extrabold flex items-center gap-1 hover:underline cursor-pointer bg-transparent border-0"
          >
            Lihat Semua <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-4 col-span-full text-center">Belum ada informasi yang diterbitkan.</p>
          ) : (
            [...announcements]
              .sort((a, b) => {
                if (a.isPin && !b.isPin) return -1;
                if (!a.isPin && b.isPin) return 1;
                return b.createdAt.localeCompare(a.createdAt);
              })
              .slice(0, 3)
              .map(ann => (
                <div
                  key={ann.id}
                  onClick={() => onNavigate('Informasi')}
                  className={`p-4 rounded-xl border transition-all text-left cursor-pointer hover:border-teal-400 hover:shadow-2xs relative ${
                    ann.isPin 
                      ? 'border-amber-300 bg-amber-50/10' 
                      : 'border-slate-100 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                      ann.category === 'Pengumuman' ? 'bg-amber-100 text-amber-800' :
                      ann.category === 'Kegiatan' ? 'bg-blue-100 text-blue-800' :
                      ann.category === 'Iuran' ? 'bg-emerald-100 text-emerald-800' :
                      'bg-slate-100 text-slate-800'
                    }`}>
                      {ann.category}
                    </span>
                    {ann.isPin && (
                      <span className="flex items-center gap-0.5 text-amber-605 text-[8px] font-black uppercase tracking-wider">
                        <Pin className="w-2.5 h-2.5 fill-current text-amber-500" /> PINNED
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-slate-850 line-clamp-1">{ann.title}</h4>
                  <p className="text-[11px] text-slate-600 font-medium mt-1.5 leading-relaxed line-clamp-2">{ann.content}</p>
                  <div className="text-[9px] text-slate-400 mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="truncate max-w-[120px]">Oleh: {ann.authorName}</span>
                    <span>{formatIndonesianDate(ann.date)}</span>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Two Columns Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column - Quick Actions & Services */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-md font-bold text-slate-800 mb-4">Aksi Cepat Layanan</h2>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => onNavigate('Data Warga', 'add')}
                className="flex items-center gap-3 p-4 bg-teal-50 rounded-xl border border-teal-100 hover:bg-teal-100/70 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-600/10">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">Tambah Warga</h4>
                  <p className="text-xs text-slate-500">Pendaftaran data baru</p>
                </div>
              </button>

              <button 
                onClick={() => onNavigate('Layanan Kematian')}
                className="flex items-center gap-3 p-4 bg-orange-50 rounded-xl border border-orange-100 hover:bg-orange-100/70 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/10">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">Catat Kematian</h4>
                  <p className="text-xs text-slate-500">Kifayah & ambulans</p>
                </div>
              </button>
            </div>
          </div>

          {/* Active / Pending Services Info */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h2 className="text-md font-bold text-slate-800">Pelayanan Kematian Terkini</h2>
              <span className="text-xs text-teal-600 font-bold hover:underline cursor-pointer" onClick={() => onNavigate('Layanan Kematian')}>
                Lihat Semua
              </span>
            </div>
            
            <div className="p-6 divide-y divide-slate-100">
              {recentDeathServices.length === 0 ? (
                <p className="text-center py-6 text-slate-500 text-sm">Tidak ada pelayanan kematian baru-baru ini.</p>
              ) : (
                recentDeathServices.map(service => (
                  <div key={service.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{service.citizenName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">NIK: {service.nik} — Makam: {service.graveLocation}</p>
                      <p className="text-xs text-slate-400 mt-1 italic">"{service.notes}"</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      service.status === 'Selesai' 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {service.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column - Financial ledger snippet & info cards */}
        <div className="lg:col-span-5 space-y-6">

          {/* Recent Money In/Out Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h2 className="text-md font-bold text-slate-800">Laporan Kas Terbaru</h2>
              <span className="text-xs text-emerald-600 font-bold hover:underline cursor-pointer" onClick={() => onNavigate('Keuangan')}>
                Detail Kas
              </span>
            </div>

            <div className="p-5 space-y-3">
              {recentTransactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/30">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      tx.type === 'masuk' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {tx.type === 'masuk' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{tx.description}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">{formatIndonesianDate(tx.date)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-extrabold ${
                      tx.type === 'masuk' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {tx.type === 'masuk' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                    <p className="text-[9px] text-slate-400 capitalize">{tx.category}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Notice Badge */}
          <div className="bg-teal-900 text-white rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-teal-800 rounded-full translate-x-12 -translate-y-12 opacity-50"></div>
            <div className="relative z-10 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 backdrop-blur-sm border border-teal-400/20 flex items-center justify-center text-teal-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold">Aman & Terstandarisasi</h3>
              <p className="text-[11px] text-teal-200/90 leading-relaxed">
                Seluruh data warga, permohonan kematian, inventaris ambulans, dan mutasi saldo divalidasi aman sesuai standar manajemen sosial Kifayah v2.1.
              </p>
            </div>
          </div>

        </div>

      </div>
    </motion.div>
  );
};
