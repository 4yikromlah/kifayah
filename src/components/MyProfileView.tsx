import React, { useState } from 'react';
import { Citizen, FinancialTransaction, AppSettings, FamilyMember, InventoryItem, DeathService, UserAccount } from '../types';
import { 
  User, 
  MapPin, 
  Phone, 
  Tag, 
  Users, 
  DollarSign, 
  Clock, 
  Calendar,
  CheckCircle2, 
  CreditCard,
  Heart,
  ChevronRight,
  Sparkles,
  LayoutDashboard,
  Package,
  Wallet,
  Check,
  AlertTriangle,
  Info,
  HelpCircle,
  FileText,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MyProfileViewProps {
  citizen: Citizen;
  finances: FinancialTransaction[];
  settings: AppSettings;
  inventory: InventoryItem[];
  deathServices: DeathService[];
  userAccount?: UserAccount | null;
}

export const MyProfileView: React.FC<MyProfileViewProps> = ({
  citizen,
  finances,
  settings,
  inventory = [],
  deathServices = [],
  userAccount = null,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'dasbor' | 'iuran' | 'keuangan' | 'inventaris'>('dasbor');

  // Filter all personal financial transactions
  const personalTxs = finances.filter(tx => tx.payerCitizenId === citizen.id);

  const totalContribution = personalTxs
    .filter(tx => tx.type === 'masuk')
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Helper calculation for dues status
  const getDuesInfo = () => {
    const citizenFinances = finances.filter(tx => tx.payerCitizenId === citizen.id && tx.type === 'masuk');

    // 1. Iuran 1 Tahun (Yearly)
    const totalYearlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran 1 Tahun')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const yearlyRate = settings?.rateYearly ?? 500000;
    const isYearlyPaid = citizenFinances.some(tx => tx.category === 'Iuran 1 Tahun') || totalYearlyPaid >= yearlyRate;
    const yearsPaidCount = isYearlyPaid ? Math.max(1, Math.floor(totalYearlyPaid / yearlyRate)) : 0;

    // 2. Iuran bulanan selama 1 tahun (2026/Current)
    const totalMonthlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Bulanan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const monthlyRate = settings?.rateMonthly ?? 50000;
    
    // If yearly package is paid, citizen is credited with 12 months full payment
    const monthsPaidCount = isYearlyPaid ? 12 : Math.floor(totalMonthlyPaid / monthlyRate);

    const INDONESIAN_MONTHS = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    const monthlyDues = INDONESIAN_MONTHS.map((month, idx) => {
      const isPaid = isYearlyPaid || idx < monthsPaidCount;
      return {
        month,
        isPaid,
        order: idx + 1,
      };
    });

    // 3. Iuran Mingguan
    const totalWeeklyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Mingguan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const weeklyRate = settings?.rateWeekly ?? 10000;
    const weeksPaidCount = isYearlyPaid ? 52 : Math.floor(totalWeeklyPaid / weeklyRate);

    // 4. Iuran Kematian (Takziyah/Santunan)
    const deathDues = deathServices.map(ds => {
      // Check if this citizen is deceased themselves or linked to this service
      const isSelfDeceased = citizen.nik === ds.nik || citizen.name.toLowerCase() === ds.citizenName.toLowerCase();
      
      // Look for a payment record for this specific deceased
      const hasPaid = citizenFinances.some(tx => 
        tx.category === 'Iuran Kematian' && 
        (tx.deceasedCitizenId === ds.id || tx.description.toLowerCase().includes(ds.citizenName.toLowerCase()))
      );

      const rate = settings?.rateDeath ?? 20000;

      return {
        id: ds.id,
        deceasedName: ds.citizenName,
        date: ds.date,
        isSelfDeceased,
        isPaid: isYearlyPaid || hasPaid, // If yearly paid, death services are fully covered
        amount: rate,
      };
    });

    return {
      totalMonthlyPaid,
      monthsPaidCount,
      monthlyDues,
      totalWeeklyPaid,
      weeksPaidCount,
      totalYearlyPaid,
      yearsPaidCount,
      isYearlyPaid,
      deathDues
    };
  };

  const dues = getDuesInfo();

  // Find if there is any active death service linked to this citizen or family member
  const relatedDeathServices = deathServices.filter(ds => {
    const isSelf = ds.nik === citizen.nik;
    const isFamily = citizen.familyMembers?.some(m => m.nik && m.nik === ds.nik);
    return isSelf || isFamily;
  });

  // Render Relationship Badge Helper
  const getRelationshipBadge = (rel: FamilyMember['relationship']) => {
    switch (rel) {
      case 'Bapak Kandung':
      case 'Ibu Kandung':
        return 'bg-blue-50 text-blue-700 border-blue-150';
      case 'Istri':
      case 'Suami':
        return 'bg-pink-50 text-pink-700 border-pink-150';
      case 'Anak':
        return 'bg-emerald-50 text-emerald-700 border-emerald-150';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // Calculate unpaid months in the current period (with index <= June, i.e., index 5 for 2026)
  const currentDate = new Date();
  const activeMonthIndex = currentDate.getFullYear() === 2026 ? currentDate.getMonth() : 5; // index 5 is June
  const unpaidMonthsCount = dues.isYearlyPaid ? 0 : Math.max(0, (activeMonthIndex + 1) - dues.monthsPaidCount);
  const isCriticalArrears = unpaidMonthsCount >= 3;

  return (
    <div className="space-y-6 max-w-5xl text-left font-sans">

      {/* Critical Arrears Notification Banner */}
      {isCriticalArrears && (
        <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans text-left">
          <div className="flex gap-3.5 items-start">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-700 flex items-center justify-center border border-rose-200 shrink-0">
              <AlertTriangle className="w-5.5 h-5.5 animate-pulse text-rose-600" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 bg-rose-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                🔴 BUKTI TEGURAN / PERINGATAN KERAS
              </span>
              <h4 className="text-sm font-black text-rose-950">Layanan Iuran Terbengkalai Selama {unpaidMonthsCount} Bulan Terakhir!</h4>
              <p className="text-xs text-rose-900 font-semibold leading-relaxed">
                Anda menduduki status pembayaran kritis karena belum melakukan setoran iuran bulanan wajib selama 3 bulan atau lebih. Silakan segera menghubungi bendahara utama untuk melunasi iuran Anda.
              </p>
            </div>
          </div>
          <button 
            onClick={() => setActiveSubTab('iuran')} 
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-xl transition cursor-pointer shrink-0 self-stretch sm:self-auto text-center"
          >
            Bayar / Cek Rincian
          </button>
        </div>
      )}
      
      {/* Dynamic Greetings Panel */}
      <div className="bg-gradient-to-tr from-teal-800 via-teal-900 to-emerald-900 p-6 rounded-3xl text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 transform translate-x-12 -translate-y-6 opacity-10">
          <Sparkles className="w-56 h-56 animate-pulse" />
        </div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-2xl font-black shadow-inner shrink-0">
              {citizen.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-emerald-500/30 text-emerald-200 rounded-lg text-[9px] font-black uppercase tracking-wider">
                  Portal Warga RT Mandiri
                </span>
                {dues.isYearlyPaid && (
                  <span className="px-2.5 py-0.5 bg-yellow-500/30 text-yellow-200 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1">
                    👑 VIP 1 TAHUN LUNAS
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black mt-1 leading-none">{citizen.name}</h2>
              <p className="text-xs text-teal-100/90 mt-2 font-medium flex flex-wrap items-center gap-y-1 gap-x-2.5">
                <span>NIK: <b className="font-mono">{citizen.nik}</b></span>
                <span className="w-1 h-1 bg-teal-400 rounded-full hidden sm:block"></span>
                <span>
                  Status Keanggotaan: {isCriticalArrears ? (
                    <b className="px-1.5 py-0.5 bg-rose-500 text-white rounded font-bold text-[10px] animate-pulse shadow-sm shadow-rose-500/25">⚠️ PERINGATAN: MENUNGGAK ≥ 3 BULAN</b>
                  ) : (
                    <b className="px-1.5 py-0.5 bg-teal-500/20 text-teal-300 rounded font-bold text-[10px]">{citizen.status === 'Aktif' ? 'AKTIF / TERVERIFIKASI' : 'BELUM AKTIF'}</b>
                  )}
                </span>
              </p>
            </div>
          </div>
          
          <div className="bg-white/10 p-3 rounded-2xl border border-white/10 shrink-0 text-right min-w-[140px]">
            <p className="text-[10px] text-teal-200 font-bold uppercase tracking-wider">Total Kontribusi Anda</p>
            <p className="text-lg font-black mt-0.5 text-white font-mono">Rp {totalContribution.toLocaleString('id-ID')}</p>
          </div>
        </div>
      </div>

      {/* Structured Warga Portal Tabs */}
      <div className="flex overflow-x-auto pb-1 gap-1 border-b border-slate-200 scrollbar-thin">
        <button
          onClick={() => setActiveSubTab('dasbor')}
          className={`px-4 py-2.5 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeSubTab === 'dasbor'
              ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dasbor Warga</span>
        </button>

        <button
          onClick={() => setActiveSubTab('iuran')}
          className={`px-4 py-2.5 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeSubTab === 'iuran'
              ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Detail Iuran 1 Tahun & Lainnya</span>
        </button>

        <button
          onClick={() => setActiveSubTab('keuangan')}
          className={`px-4 py-2.5 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeSubTab === 'keuangan'
              ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Histori Keuangan Saya</span>
        </button>

        <button
          onClick={() => setActiveSubTab('inventaris')}
          className={`px-4 py-2.5 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeSubTab === 'inventaris'
              ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Informasi Inventaris RT</span>
        </button>
      </div>

      {/* Render Sub View with Framer Motion Transitions */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSubTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.15 }}
          className="space-y-6"
        >
          
          {/* 1. DASBOR WARGA VIEW */}
          {activeSubTab === 'dasbor' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left & Middle columns: Profile & Family details */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Biodata Profil Saya */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                      <User className="w-4.5 h-4.5 text-teal-700" /> Profil Biodata Saya
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs font-sans">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Nama Lengkap</span>
                      <p className="font-extrabold text-slate-800 text-sm">{citizen.name}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">NOMOR INDUK KEPENDUDUKAN (NIK)</span>
                      <p className="font-mono font-bold text-slate-800 text-sm tracking-wide">{citizen.nik}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">No. Telepon / WhatsApp</span>
                      <p className="font-semibold text-slate-800 flex items-center gap-1.5">{citizen.phone || '-'}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Jenis Kelamin</span>
                      <p className="font-semibold text-slate-800">{citizen.gender || 'Laki-laki'}</p>
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Alamat Rumah RT</span>
                      <p className="font-semibold text-slate-800 flex items-start gap-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{citizen.address}</span>
                      </p>
                    </div>

                    {userAccount && (
                      <div className="sm:col-span-2 p-3 bg-teal-50/50 rounded-xl border border-teal-150 space-y-2 mt-2">
                        <p className="text-[10px] font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" /> Akun Login Terhubung (Kredensial Sesi)
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
                          <div>
                            <span className="text-slate-500 font-medium">Username:</span> <b className="font-mono text-teal-950">@{userAccount.username}</b>
                          </div>
                          <div>
                            <span className="text-slate-500 font-medium">Kategori Peran:</span> <span className="px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 font-bold uppercase text-[9px]">{userAccount.role === 'admin' ? 'ADMIN / PENGURUS' : 'WARGA / ANGGOTA'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Anggota Keluarga Terdaftar */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Users className="w-4.5 h-4.5 text-teal-700" /> Anggota Keluarga Terdaftar ({citizen.familyMembers?.length || 0})
                  </h3>

                  {!citizen.familyMembers || citizen.familyMembers.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      Tidak ada anggota keluarga yang terdaftar. Hubungi Admin RT untuk memperbarui data KK Anda.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {citizen.familyMembers.map((member, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-150 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-teal-550/10 text-teal-700 flex items-center justify-center text-xs font-bold shrink-0">
                            {member.name.charAt(0)}
                          </div>
                          <div className="overflow-hidden text-xs">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-800 truncate">{member.name}</span>
                              <span className={`px-1.5 py-0.2 rounded border text-[8px] font-bold uppercase tracking-wider shrink-0 ${getRelationshipBadge(member.relationship)}`}>
                                {member.relationship}
                              </span>
                            </div>
                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">NIK: {member.nik || '-'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 leading-relaxed pt-1.5 flex items-center gap-1 border-t border-slate-100">
                    <span>💡 <i>Santunan kematian paguyuban Kifayah otomatis melingkupi seluruh keluarga terdaftar di atas.</i></span>
                  </p>
                </div>

              </div>

              {/* Right column: Quick Status Overview Cards */}
              <div className="space-y-6">

                {/* Ringkasan Status Iuran Waktu Nyata */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <CreditCard className="w-4.5 h-4.5 text-slate-400" /> Ringkasan Status Anda
                  </h3>

                  <div className="space-y-3 font-sans text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-150 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-slate-500">Iuran Bulanan (1 Thn):</span>
                        {dues.isYearlyPaid ? (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-bold uppercase">Lunas setahun</span>
                        ) : (
                          <span className="font-extrabold text-slate-800">{dues.monthsPaidCount} / 12 Bulan Lunas</span>
                        )}
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-teal-650 h-full rounded-full transition-all duration-500"
                          style={{ width: `${(dues.monthsPaidCount / 12) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between items-center p-2.5 border-b border-slate-100">
                      <span className="text-slate-500">Iuran Mingguan:</span>
                      <span className="font-extrabold text-slate-800">{dues.weeksPaidCount} Minggu Terbayar</span>
                    </div>

                    <div className="flex justify-between items-center p-2.5 border-b border-slate-100">
                      <span className="text-slate-500">Tunggakan Takziyah Wafat:</span>
                      {dues.deathDues.filter(d => !d.isPaid && !d.isSelfDeceased).length === 0 ? (
                        <span className="text-emerald-600 font-extrabold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Bersih</span>
                      ) : (
                        <span className="text-amber-600 font-extrabold">
                          {dues.deathDues.filter(d => !d.isPaid && !d.isSelfDeceased).length} Belum Dibayur
                        </span>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={() => setActiveSubTab('iuran')} 
                    className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold border border-slate-200 transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Buka Rincian Iuran Lengkap <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Layanan Kematian Terkait */}
                {relatedDeathServices.length > 0 && (
                  <div className="bg-rose-50/50 p-5 rounded-2xl border border-rose-100 space-y-3 text-left">
                    <h4 className="text-xs font-extrabold text-rose-800 uppercase tracking-widest flex items-center gap-1.5">
                      <Heart className="w-4 h-4 text-rose-600 shrink-0" /> Status Pelayanan Duka
                    </h4>
                    <div className="space-y-2.5 text-xs">
                      {relatedDeathServices.map(service => (
                        <div key={service.id} className="p-3 bg-white border border-rose-100 rounded-xl shadow-xs space-y-1.5">
                          <p className="font-extrabold text-slate-800">{service.citizenName}</p>
                          <p className="text-[10px] text-slate-500 font-mono">Tanggal: {service.date} | Kubur: {service.graveLocation}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[10px] text-slate-400">Status Prosesi:</span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              service.status === 'Selesai' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800 animate-pulse'
                            }`}>
                              {service.status === 'Selesai' ? 'Selesai' : 'Dalam Proses'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kebijakan Bulanan */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-500 leading-relaxed">
                  <p className="font-bold text-slate-700 flex items-center gap-1 mb-1"><Info className="w-4 h-4 text-teal-600 shrink-0" /> Struktur Tarif RT:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Iuran Bulanan: <b>Rp {settings.rateMonthly.toLocaleString('id-ID')}/bulan</b></li>
                    <li>Iuran Mingguan: <b>Rp {settings.rateWeekly.toLocaleString('id-ID')}/minggu</b></li>
                    <li>Santunan Takziyah: <b>Rp {settings.rateDeath.toLocaleString('id-ID')}/kematian</b></li>
                  </ul>
                </div>

              </div>

            </div>
          )}

          {/* 2. RINCIAN IURAN PENGURUSAN (1 TAHUN & LAINNYA) */}
          {activeSubTab === 'iuran' && (
            <div className="space-y-6">

              {/* SECTION: 1 YEAR MONTHLY DUES LIST STATUS */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                      <Calendar className="w-4.5 h-4.5 text-teal-700" /> Daftar Iuran Bulanan (1 Tahun / 12 Bulan)
                    </h3>
                    <p className="text-xs text-slate-550 mt-1">Rincian status pembayaran iuran wajib bulanan Anda dari bulan Januari hingga Desember.</p>
                  </div>
                  <div className="px-3.5 py-1.5 bg-teal-50 border border-teal-150 rounded-xl text-xs text-teal-800 font-bold shrink-0">
                    Sistem Tarif Bulanan: <span className="font-extrabold text-teal-950">Rp {settings.rateMonthly.toLocaleString('id-ID')} / Bln</span>
                  </div>
                </div>

                {/* 12 Months Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {dues.monthlyDues.map((m) => (
                    <div 
                      key={m.order} 
                      className={`p-3.5 rounded-xl border transition-all text-center flex flex-col justify-between min-h-[100px] ${
                        m.isPaid 
                          ? 'bg-emerald-50/70 border-emerald-150 text-emerald-950 shadow-inner' 
                          : 'bg-white border-slate-200 text-slate-850 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Bulan {m.order}</span>
                        <h4 className="font-extrabold text-xs sm:text-sm mt-1">{m.month}</h4>
                      </div>
                      
                      <div className="mt-3">
                        {m.isPaid ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-100/80 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-md border border-emerald-200 w-full justify-center">
                            <Check className="w-3 h-3 text-emerald-700" /> LUNAS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-200 w-full justify-center">
                            BELUM LUNAS
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Summary / Explanations for Monthly payments */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-250 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                  <div className="flex items-start gap-2 max-w-xl text-slate-600 leading-relaxed">
                    <Info className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <p>Pembayaran iuran bulanan dihitung berdasarkan akumulasi nominal transaksi masuk yang didaftarkan oleh Bendahara RT dengan kategori <b>"Iuran Bulanan"</b> atau melalui kepemilikan paket lunas otomatis 1 Tahun.</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Dana Terbayar</p>
                    <p className="text-sm font-extrabold text-slate-800">Rp {dues.totalMonthlyPaid.toLocaleString('id-ID')} / Rp {(settings.rateMonthly * 12).toLocaleString('id-ID')}</p>
                  </div>
                </div>
              </div>

              {/* SECTION: OTHER DUES STATUS (Mingguan, Tahunan, Santunan Kematian) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. Weekly & Yearly Packages details */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Tag className="w-4.5 h-4.5 text-teal-700" /> Iuran Mingguan & Paket 1 Tahun
                  </h3>

                  <div className="space-y-4">
                    
                    {/* Weekly Dues Status Card */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-150 space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-xs text-slate-800">Iuran Mingguan Paguyuban</h4>
                          <p className="text-[10px] text-slate-450">Tarif: Rp {settings.rateWeekly.toLocaleString('id-ID')} / Minggu</p>
                        </div>
                        <span className="text-xs font-black text-slate-700 bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg font-mono">
                          {dues.weeksPaidCount} Minggu Lunas
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                          <span>Total Terbayar: Rp {dues.totalWeeklyPaid.toLocaleString('id-ID')}</span>
                          <span>Target: 52 Minggu (1 Thn)</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-teal-605 h-full rounded-full" 
                            style={{ width: `${Math.min(100, (dues.weeksPaidCount / 52) * 100)}%` }} 
                          />
                        </div>
                      </div>
                    </div>

                    {/* Yearly package (Iuran 1 Tahun) Status Card */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-150 space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-xs text-slate-800">Paket Iuran 1 Tahun Lunas</h4>
                          <p className="text-[10px] text-slate-450">Tarif: Rp {settings.rateYearly.toLocaleString('id-ID')} / Tahun</p>
                        </div>
                        {dues.isYearlyPaid ? (
                          <span className="text-xs font-black text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Lunas Aktif
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-lg">
                            Belum Terdaftar
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                        * Mendaftar Paket 1 Tahun otomatis melunasi seluruh iuran bulanan (12 bulan), mingguan (52 minggu), dan membebaskan segala jenis tunggakan dana takziyah kematian selama masa periode aktif setahun.
                      </p>
                    </div>

                  </div>
                </div>

                {/* 2. Death Bereavement Incident Dues Status Card (Iuran Kematian) */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Heart className="w-4.5 h-4.5 text-rose-600" /> Iuran Santunan Kematian (Takziyah Warga)
                  </h3>

                  {dues.deathDues.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl border border-dashed border-slate-150">
                      Belum ada catatan iuran musibah duka kematian di lingkungan RT sejak sistem berjalan.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                      {dues.deathDues.map((item, idx) => (
                        <div 
                          key={idx} 
                          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                            item.isSelfDeceased
                              ? 'bg-rose-50/40 border-rose-100 text-rose-950'
                              : item.isPaid
                              ? 'bg-emerald-50/40 border-emerald-100 text-slate-800'
                              : 'bg-white border-slate-150 text-slate-850'
                          }`}
                        >
                          <div>
                            <p className="font-extrabold flex items-center gap-1 text-slate-805">
                              Musibah Almarhum/ah: <span className="text-slate-900 border-b border-slate-205">{item.deceasedName}</span>
                            </p>
                            <span className="text-[10px] text-slate-450 block mt-0.5">Tanggal Peristiwa: {item.date}</span>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className="font-mono text-[11px] font-bold block mb-1">Rp {item.amount.toLocaleString('id-ID')}</span>
                            {item.isSelfDeceased ? (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-700 border border-rose-20 w-full rounded text-[9px] font-bold">Kategori Mandiri</span>
                            ) : item.isPaid ? (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-150 rounded text-[9px] font-black inline-flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" /> LUNAS
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-150 rounded text-[9px] font-black animate-pulse">
                                BELUM DISERAHKAN
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[9px] text-slate-400 leading-relaxed pt-1.5 flex items-start gap-1">
                    <span>⚠️</span>
                    <span>Iuran takziyah duka kematian berkisar Rp {settings.rateDeath.toLocaleString('id-ID')} per musibah santunan duka warga terdaftar untuk didistribusikan langsung kepada keluarga almarhum/ah yang berduka.</span>
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* 3. HISTORI KEUANGAN SAYA (TRANSAKSI DETIL) */}
          {activeSubTab === 'keuangan' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                  <Wallet className="w-4.5 h-4.5 text-teal-700" /> Pembukuan Riwayat Keuangan Anda
                </h3>
                <p className="text-xs text-slate-500 mt-1">Daftar rekapan pembayaran iuran dan infaq sukarela yang tercatat secara resmi atas nama akun Anda.</p>
              </div>

              {personalTxs.length === 0 ? (
                <div className="p-12 text-center text-slate-450 text-xs flex flex-col items-center justify-center gap-2 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <Clock className="w-10 h-10 text-slate-300" />
                  <p className="font-bold">Belum Ada Transaksi Resmi</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mt-0.5">Halaman ini akan menampilkan daftar transaksi yang valid setelah Anda menyetorkan dana ke Bendahara RT untuk dimasukkan ke sistem.</p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-150 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-extrabold select-none">
                        <th className="py-3 px-4">Tanggal Pembukuan</th>
                        <th className="py-3 px-4">Kategori Iuran</th>
                        <th className="py-3 px-4">Deskripsi Transaksi</th>
                        <th className="py-3 px-4 text-center">Status Aliran</th>
                        <th className="py-3 px-4 text-right">Jumlah Setoran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-705">
                      {personalTxs.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-3 px-4 font-mono font-medium">{tx.date}</td>
                          <td className="py-3 px-4 font-bold text-teal-800">
                            <span className="px-2 py-0.5 bg-teal-50 text-teal-800 rounded border border-teal-150 text-[10px]">
                              {tx.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium max-w-[280px] truncate" title={tx.description}>
                            {tx.description}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-black rounded-full border border-emerald-250 uppercase">
                              Masuk RT
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-black text-emerald-650">
                            +Rp {tx.amount.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 4. INFORMASI INVENTARIS RT */}
          {activeSubTab === 'inventaris' && (
            <div className="space-y-6">
              
              {/* Core assets list */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                    <Package className="w-4.5 h-4.5 text-teal-700" /> Inventaris & Aset Paguyuban Sosial Kifayah
                  </h3>
                  <p className="text-xs text-slate-550 mt-1">Kami menyediakan peralatan pemandian, rukun kifayah, ambulans jenazah, kursi, baksos, dan tenda yang siap dipinjamkan secara gratis bagi keluarga anggota yang berduka.</p>
                </div>

                {inventory.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-6 text-center">Tidak ada barang inventaris terdaftar.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {inventory.map((item) => (
                      <div key={item.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-150 space-y-3 shadow-xs">
                        <div className="flex justify-between items-start gap-3">
                          <div className="space-y-1">
                            <h4 className="font-extrabold text-xs sm:text-sm text-slate-800">{item.name}</h4>
                            <p className="text-[10px] text-slate-450 font-medium">Lokasi Penyimpanan: <span className="font-semibold text-slate-650">{item.location}</span></p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider shrink-0 ${
                            item.condition === 'Baik' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' 
                              : 'bg-rose-50 text-rose-700 border border-rose-150'
                          }`}>
                            Keadaan {item.condition}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 border-dashed text-xs text-slate-605">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">Total Stok RT</span>
                            <span className="font-black text-slate-800 text-sm mt-0.5 block">{item.totalQuantity} Unit</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold block">Tersedia Berdiri</span>
                            {item.availableQuantity > 0 ? (
                              <span className="font-black text-emerald-650 text-sm mt-0.5 block">{item.availableQuantity} Unit Tersedia</span>
                            ) : (
                              <span className="font-black text-rose-650 text-sm mt-0.5 block">Sedang Dipakai</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Informational Guidance */}
              <div className="bg-teal-50/70 border border-teal-150 rounded-2xl p-5 flex items-start gap-3.5 text-xs text-teal-800">
                <HelpCircle className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                <div className="space-y-1.5 leading-relaxed">
                  <p className="font-extrabold text-teal-950">Cara Meminjam & Pengajuan Inventaris:</p>
                  <p>Bagi warga rukun RT yang hendak meminjam peralatan sosial atau mobil ambulans untuk keperluan pemulasaran jenazah atau kemaslahatan takziyah:</p>
                  <ul className="list-decimal pl-4 space-y-1 font-semibold text-teal-900 mt-1">
                    <li>Segera koordinasikan dengan Ketua RT atau admin masjid rukun pelayanan setempat.</li>
                    <li>Sistem inventaris di data pusat akan melacak ketersediaan stok barang secara otomatis guna memitigasi tumpang tindih pemesanan.</li>
                    <li>Peralatan wajib dibersihkan dan dipulangkan tepat waktu seketika masa berkabung selesai dijalankan.</li>
                  </ul>
                </div>
              </div>

            </div>
          )}

        </motion.div>
      </AnimatePresence>

    </div>
  );
};
