import React, { useState } from 'react';
import { FinancialTransaction, Citizen, DeathService, AppSettings } from '../types';
import { Wallet, Search, PlusCircle, ArrowDownLeft, ArrowUpRight, Filter, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, formatIndonesianDate } from '../utils';

interface FinancialViewProps {
  finances: FinancialTransaction[];
  citizens: Citizen[];
  deathServices?: DeathService[];
  settings?: AppSettings;
  onAddTransaction: (tx: Omit<FinancialTransaction, 'id'>) => void;
  onDeleteTransaction?: (id: string) => void;
  userRole?: 'admin' | 'warga';
}

export const FinancialView: React.FC<FinancialViewProps> = ({
  finances,
  citizens = [],
  deathServices = [],
  settings,
  onAddTransaction,
  onDeleteTransaction,
  userRole = 'admin',
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmDeleteTransaction, setConfirmDeleteTransaction] = useState<FinancialTransaction | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'masuk' | 'keluar'>('Semua');

  // Form registration states
  const [type, setType] = useState<'masuk' | 'keluar'>('masuk');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<string>('Shadaqah');
  const [citizenId, setCitizenId] = useState('');
  const [duration, setDuration] = useState('');
  const [deceasedId, setDeceasedId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Eligible deceased services based on selected payer citizenId
  const eligibleDeceasedServices = React.useMemo(() => {
    if (!citizenId) return deathServices;

    // Retrieve all deceased IDs that this citizenId has already paid "Iuran Kematian" for
    const paidDeceasedIds = finances
      .filter(tx => tx.category === 'Iuran Kematian' && tx.payerCitizenId === citizenId)
      .map(tx => tx.deceasedCitizenId)
      .filter(Boolean) as string[];

    // Fallback name matching in description for robust protection
    const paidDeceasedDescriptions = finances
      .filter(tx => tx.category === 'Iuran Kematian' && tx.payerCitizenId === citizenId)
      .map(tx => tx.description.toLowerCase());

    return deathServices.filter(service => {
      // Rule 1: Exclude if id listed in paidDeceasedIds
      if (paidDeceasedIds.includes(service.id)) {
        return false;
      }

      // Rule 2: Exclude if name matches anywhere in descriptions of paid death fees
      const nameMatch = paidDeceasedDescriptions.some(desc => 
        desc.includes(service.citizenName.toLowerCase())
      );
      if (nameMatch) {
        return false;
      }

      return true;
    });
  }, [citizenId, deathServices, finances]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount.trim() || isNaN(Number(amount)) || Number(amount) <= 0) {
      setErrorMsg('Jumlah uang / nominal wajib berupa angka positif.');
      return;
    }

    if (category === 'Iuran Kematian') {
      if (!deceasedId) {
        setErrorMsg('Silakan pilih salah satu warga yang meninggal.');
        return;
      }
    } else {
      if (!description.trim()) {
        setErrorMsg('Keterangan kas wajib diisi.');
        return;
      }
    }

    // Build finalized description with citizen name and duration if applicable
    let finalDescription = description.trim();
    let finalPayerId: string | undefined = undefined;
    let finalDeceasedId: string | undefined = undefined;

    if (category === 'Iuran Kematian') {
      const deceased = deathServices.find(s => s.id === deceasedId);
      const payer = citizens.find(c => c.id === citizenId);
      const deceasedName = deceased ? deceased.citizenName : 'Warga';
      const payerName = payer ? payer.name : 'Umum (Non-Anggota)';
      
      finalDescription = `Iuran Kematian Alm. ${deceasedName} (Pembayar: ${payerName})`;
      finalPayerId = citizenId || undefined;
      finalDeceasedId = deceasedId;
    } else if (type === 'masuk') {
      finalPayerId = citizenId || undefined;
      const citizen = citizens.find(c => c.id === citizenId);
      if (citizen && !finalDescription.includes(citizen.name)) {
        finalDescription += ` (Warga: ${citizen.name})`;
      }
      if ((category === 'Iuran Mingguan' || category === 'Iuran Bulanan' || category === 'Iuran 1 Tahun') && duration) {
        const unit = category === 'Iuran Mingguan' ? 'minggu' : category === 'Iuran Bulanan' ? 'bulan' : 'tahun';
        if (!finalDescription.includes(`${duration} ${unit}`)) {
          finalDescription += ` - ${duration} ${unit}`;
        }
      }
    }

    onAddTransaction({
      type,
      amount: Number(amount),
      description: finalDescription,
      date,
      category: category as any,
      payerCitizenId: finalPayerId,
      deceasedCitizenId: finalDeceasedId
    });

    // Reset Form States
    setType('masuk');
    setAmount('');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setCategory('Shadaqah');
    setCitizenId('');
    setDuration('');
    setDeceasedId('');
    setErrorMsg('');
    setShowAddForm(false);
  };

  // Compile calculations
  const totalIn = finances.filter(tx => tx.type === 'masuk').reduce((acc, tx) => acc + tx.amount, 0);
  const totalOut = finances.filter(tx => tx.type === 'keluar').reduce((acc, tx) => acc + tx.amount, 0);
  const runningBalance = totalIn - totalOut;

  // Render filters
  const filteredTransactions = finances.filter(tx => {
    const matchesSearch = tx.description.toLowerCase().includes(search.toLowerCase()) || 
                          tx.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'Semua' || tx.category === categoryFilter;
    const matchesType = typeFilter === 'Semua' || tx.type === typeFilter;
    return matchesSearch && matchesCategory && matchesType;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Manajemen Keuangan / Buku Kas</h1>
          <p className="text-xs text-slate-500 mt-0.5">Pantau mutasi saldo, dana shadaqah koperatif, bantuan iuran bulanan warga, dan pengeluaran bantuan darurat.</p>
        </div>
        <button 
          disabled={userRole === 'warga'}
          onClick={() => setShowAddForm(true)}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0 ${
            userRole === 'warga'
              ? 'opacity-40 bg-slate-100 border border-slate-205 text-slate-400 cursor-not-allowed'
              : 'bg-teal-900 hover:bg-teal-850 text-white cursor-pointer'
          }`}
          title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat mendaftarkan transaksi kas baru' : ''}
        >
          <PlusCircle className="w-4 h-4" /> Catat Kas Masuk/Keluar
        </button>
      </div>

      {/* Stats Cards Ledger */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Balance Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-205 shadow-sm">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Saldo Tersisa (Kas Utama)</p>
          <h3 className="text-2xl font-bold text-teal-800 mt-1 tracking-tight">{formatCurrency(runningBalance)}</h3>
          <div className="mt-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-[10px] text-slate-500 font-medium font-mono">Status Rekening: Aktif</span>
          </div>
        </div>

        {/* Sum Masuk */}
        <div className="bg-white p-6 rounded-2xl border border-slate-205 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Akumulasi Kas Masuk</p>
            <h3 className="text-xl font-bold text-emerald-600 mt-1 tracking-tight">{formatCurrency(totalIn)}</h3>
            <span className="text-[10px] text-slate-500 mt-1.5 block">Dari iuran bulanan & shadaqah</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </div>

        {/* Sum Keluar */}
        <div className="bg-white p-6 rounded-2xl border border-slate-205 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Akumulasi Pengeluaran</p>
            <h3 className="text-xl font-bold text-rose-600 mt-1 tracking-tight">{formatCurrency(totalOut)}</h3>
            <span className="text-[10px] text-slate-500 mt-1.5 block">Biaya ambulans, perlengkapan & makam</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Dynamic Filters Ledger */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input 
            type="text" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keterangan mutasi kas..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 bg-white"
          />
        </div>

        {/* Categories Tab-bar */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold mr-1">
            <Filter className="w-3.5 h-3.5" /> Kategori:
          </div>
          {['Semua', 'Iuran Mingguan', 'Iuran Bulanan', 'Iuran 1 Tahun', 'Iuran Kematian', 'Shadaqah', 'Infaq', 'Operasional'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                categoryFilter === cat 
                  ? 'bg-teal-50 text-teal-850 border border-teal-600/20 font-bold' 
                  : 'bg-white border border-slate-200 text-slate-505 hover:bg-slate-50'
              }`}
            >
              {cat === 'Shadaqah' ? 'Shodaqoh' : cat}
            </button>
          ))}
        </div>

        {/* In / Out select options */}
        <div className="flex items-center gap-2 text-xs">
          <label className="text-slate-450 font-bold">Arus:</label>
          <select 
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
          >
            <option value="Semua">All Transaction</option>
            <option value="masuk">Kas Masuk (+)</option>
            <option value="keluar">Kas Keluar (-)</option>
          </select>
        </div>

      </div>

      {/* Mobile Ledger Cards (Shown only on small screens) */}
      <div className="md:hidden space-y-3">
        {filteredTransactions.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-slate-400 border border-slate-200">
            Tidak ada mutasi transaksi yang sesuai dengan filter pencarian.
          </div>
        ) : (
          filteredTransactions.map(tx => (
            <div key={tx.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold text-[9px] uppercase tracking-wider">
                  {tx.category === 'Shadaqah' ? 'Shodaqoh' : tx.category}
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-medium">
                  {formatIndonesianDate(tx.date)}
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-bold text-slate-900 text-sm leading-snug">{tx.description}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] inline-flex items-center gap-1 ${
                  tx.type === 'masuk' 
                    ? 'bg-emerald-50 text-emerald-850 border border-emerald-200' 
                    : 'bg-rose-55 text-rose-850 border border-rose-220'
                }`}>
                  Kas {tx.type === 'masuk' ? 'Masuk' : 'Keluar'}
                </span>
                <div className="flex items-center gap-2">
                  {userRole === 'admin' && (
                    <button
                      onClick={() => setConfirmDeleteTransaction(tx)}
                      className="p-1 py-0.5 text-rose-600 hover:bg-rose-50 rounded border border-slate-200 hover:border-rose-100 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                      title="Hapus Transaksi"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  )}
                  <span className={`font-extrabold text-sm ${
                    tx.type === 'masuk' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {tx.type === 'masuk' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Ledger Book View (Shown only on desktop screens) */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-4 px-6">Tanggal</th>
                <th className="py-4 px-6">Kategori</th>
                <th className="py-4 px-6">Keterangan Transaksi</th>
                <th className="py-4 px-6">Pengaliran</th>
                <th className="py-4 px-6 text-right">Nominal</th>
                {userRole === 'admin' && <th className="py-4 px-6 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={userRole === 'admin' ? 6 : 5} className="py-12 text-center text-slate-400">
                    Tidak ada mutasi transaksi yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-slate-50/40 transition-all">
                    <td className="py-4 px-6 font-mono font-medium text-slate-500">
                      {formatIndonesianDate(tx.date)}
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">
                        {tx.category === 'Shadaqah' ? 'Shodaqoh' : tx.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      {tx.description}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1 ${
                        tx.type === 'masuk' 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                          : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}>
                        {tx.type === 'masuk' ? '+' : '-'} Kas {tx.type === 'masuk' ? 'Masuk' : 'Keluar'}
                      </span>
                    </td>
                    <td className={`py-4 px-6 text-right font-extrabold text-sm ${
                      tx.type === 'masuk' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {tx.type === 'masuk' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                    {userRole === 'admin' && (
                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => setConfirmDeleteTransaction(tx)}
                          className="p-1 px-2.5 rounded border border-slate-200 hover:bg-rose-50 text-rose-600 hover:border-rose-150 inline-flex items-center gap-1.5 hover:text-rose-700 font-bold text-[10px] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD LEDGER LOG DIALOG */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-250 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800">Recording Kas Keuangan</h2>
                <button 
                  onClick={() => setShowAddForm(false)}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {errorMsg && (
                  <p className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold p-3 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                {/* Flow Selection Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Tipe Arus Dana</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      type="button"
                      onClick={() => {
                        setType('masuk');
                        setCategory('Shadaqah');
                        setCitizenId('');
                        setDuration('');
                        setDescription('Pembayaran Shodaqoh');
                      }}
                      className={`py-3.5 rounded-xl border font-bold text-xs transition-all ${
                        type === 'masuk'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-605'
                      }`}
                    >
                      (+) Kas MASUK
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        setType('keluar');
                        setCategory('Operasional');
                        setCitizenId('');
                        setDuration('');
                        setDescription('Biaya Operasional');
                      }}
                      className={`py-3.5 rounded-xl border font-bold text-xs transition-all ${
                        type === 'keluar'
                          ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-605'
                      }`}
                    >
                      (-) Kas KELUAR
                    </button>
                  </div>
                </div>

                {/* Dropdown Nama Warga (Only shown for Kas Masuk) */}
                {type === 'masuk' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Nama Warga Pembayar *</label>
                    <select
                      value={citizenId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setCitizenId(id);
                        const citizen = citizens.find(c => c.id === id);
                        let displayCat = category === 'Shadaqah' ? 'Shodaqoh' : category;
                        let desc = `Pembayaran ${displayCat}`;
                        if (citizen) {
                          desc += ` a.n ${citizen.name}`;
                        }
                        if (category === 'Iuran Kematian') {
                          const deceased = deathServices.find(s => s.id === deceasedId);
                          const deceasedName = deceased ? deceased.citizenName : 'Warga';
                          const payerName = citizen ? citizen.name : 'Umum';
                          desc = `Iuran Kematian Alm. ${deceasedName} (Pembayar: ${payerName})`;
                        } else if ((category === 'Iuran Mingguan' || category === 'Iuran Bulanan' || category === 'Iuran 1 Tahun') && duration) {
                          const unit = category === 'Iuran Mingguan' ? 'minggu' : category === 'Iuran Bulanan' ? 'bulan' : 'tahun';
                          desc += ` - ${duration} ${unit}`;
                        }
                        setDescription(desc);
                      }}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value="">-- Pilih Warga (Opsional / Umum) --</option>
                      {citizens.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} - {c.nik}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Dropdown Warga yang Meninggal (Shown only for Kas Masuk & Iuran Kematian) */}
                {type === 'masuk' && category === 'Iuran Kematian' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5"
                  >
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Warga yang Meninggal (Pilih Alm/Almh) *</label>
                    <select
                      value={deceasedId}
                      required
                      onChange={(e) => {
                        const sId = e.target.value;
                        setDeceasedId(sId);
                        const deceasedService = deathServices.find(s => s.id === sId);
                        const payer = citizens.find(c => c.id === citizenId);
                        const deceasedName = deceasedService ? deceasedService.citizenName : 'Warga';
                        const payerName = payer ? payer.name : 'Umum';
                        setDescription(`Iuran Kematian Alm. ${deceasedName} (Pembayar: ${payerName})`);
                      }}
                      className="w-full px-4 py-2.5 rounded-lg border border-teal-500 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value="">-- Pilih Warga yang Meninggal --</option>
                      {eligibleDeceasedServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.citizenName} (Wafat: {formatIndonesianDate(s.date)})
                        </option>
                      ))}
                    </select>
                    {eligibleDeceasedServices.length === 0 && (
                      <p className="text-[10px] text-rose-500 font-bold italic">
                        {citizenId 
                          ? "Semua warga meninggal sudah dibayar iurannya oleh warga ini." 
                          : "Silakan pilih pembayar terlebih dahulu."}
                      </p>
                    )}
                    {eligibleDeceasedServices.length > 0 && (
                      <p className="text-[10px] text-emerald-600 font-bold italic">
                        Nama warga yg meninggal tampil sisa yang belum terbayar oleh warga ini ({eligibleDeceasedServices.length} data).
                      </p>
                    )}
                  </motion.div>
                )}

                {/* Amount / Nominal */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nominal Uang (Rupiah) *</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">IDR</span>
                    <input 
                      type="number" 
                      min={0}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Contoh: 150000"
                      className="w-full pl-12 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                </div>

                {/* Date & Category */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Tanggal Mutasi</label>
                    <input 
                      type="date" 
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-205 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Kategori Kas</label>
                    <select 
                      value={category}
                      onChange={(e) => {
                        const selectedVal = e.target.value;
                        setCategory(selectedVal);
                        const citizen = citizens.find(c => c.id === citizenId);
                        
                        let displayCat = selectedVal === 'Shadaqah' ? 'Shodaqoh' : selectedVal;
                        let desc = `Pembayaran ${displayCat}`;
                        if (citizen) {
                          desc += ` a.n ${citizen.name}`;
                        }
                        
                        // Set standard initial duration and amount if weekly/monthly/yearly dues
                        if (selectedVal === 'Iuran Mingguan' || selectedVal === 'Iuran Bulanan' || selectedVal === 'Iuran 1 Tahun') {
                          setDuration('1');
                          const unit = selectedVal === 'Iuran Mingguan' ? 'minggu' : selectedVal === 'Iuran Bulanan' ? 'bulan' : 'tahun';
                          const defaultRate = selectedVal === 'Iuran Mingguan' 
                            ? (settings?.rateWeekly ?? 10000) 
                            : selectedVal === 'Iuran Bulanan' 
                              ? (settings?.rateMonthly ?? 50000) 
                              : (settings?.rateYearly ?? 500000);
                          setAmount(defaultRate.toString());
                          desc += ` - 1 ${unit}`;
                        } else if (selectedVal === 'Iuran Kematian') {
                          setDuration('');
                          setAmount((settings?.rateDeath ?? 20000).toString()); // Default amount for death fee contribution
                          setDeceasedId('');
                          desc = "Pembayaran Iuran Kematian";
                        } else {
                          setDuration('');
                        }
                        setDescription(desc);
                      }}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-205 text-sm bg-white"
                    >
                      {type === 'masuk' ? (
                        <>
                          <option value="Iuran Mingguan">Iuran Mingguan</option>
                          <option value="Iuran Bulanan">Iuran Bulanan</option>
                          <option value="Iuran 1 Tahun">Iuran 1 Tahun</option>
                          <option value="Iuran Kematian">Iuran Kematian</option>
                          <option value="Shadaqah">Shodaqoh</option>
                          <option value="Infaq">Infaq</option>
                        </>
                      ) : (
                        <>
                          <option value="Operasional">Operasional</option>
                          <option value="Layanan">Layanan Kematian</option>
                          <option value="Kas Utama">Lain-lain</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {/* Duration as number input (Conditional for Weekly/Monthly/Yearly) */}
                {type === 'masuk' && (category === 'Iuran Mingguan' || category === 'Iuran Bulanan' || category === 'Iuran 1 Tahun') && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-1.5"
                  >
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Jumlah {category === 'Iuran Mingguan' ? 'Minggu' : category === 'Iuran Bulanan' ? 'Bulan' : 'Tahun'} yang Dibayar *
                    </label>
                    <input 
                      type="number" 
                      min={1}
                      value={duration}
                      onChange={(e) => {
                        const dur = e.target.value;
                        setDuration(dur);
                        
                        // auto adjust the amount
                        const rate = category === 'Iuran Mingguan' 
                          ? (settings?.rateWeekly ?? 10000) 
                          : category === 'Iuran Bulanan' 
                            ? (settings?.rateMonthly ?? 50000) 
                            : (settings?.rateYearly ?? 500000);
                        const qty = parseInt(dur) || 1;
                        setAmount((qty * rate).toString());

                        // update desc
                        const citizen = citizens.find(c => c.id === citizenId);
                        let displayCat = category === 'Shadaqah' ? 'Shodaqoh' : category;
                        let desc = `Pembayaran ${displayCat}`;
                        if (citizen) {
                          desc += ` a.n ${citizen.name}`;
                        }
                        const unit = category === 'Iuran Mingguan' ? 'minggu' : category === 'Iuran Bulanan' ? 'bulan' : 'tahun';
                        desc += ` - ${qty} ${unit}`;
                        setDescription(desc);
                      }}
                      placeholder={`Contoh: 3 ${category === 'Iuran Mingguan' ? 'minggu' : category === 'Iuran Bulanan' ? 'bulan' : 'tahun'}`}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </motion.div>
                )}

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Keterangan Transaksi *</label>
                  <input 
                    type="text" 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Contoh: Pembelian kain kafan, Infaq Hamba Allah"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                  />
                </div>

                {/* Buttons */}
                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowAddForm(false)}
                    className="px-5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-650 rounded-lg text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit" 
                    className="px-6 py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700"
                  >
                    Catat Ledger
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Transaction Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteTransaction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 text-left font-sans"
            >
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-600 mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800 mb-2">Hapus Mutasi Transaksi?</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Apakah Anda yakin ingin menghapus transaksi <span className="font-bold text-slate-700">"{confirmDeleteTransaction.description}"</span> senilai <span className="font-bold text-slate-700">{formatCurrency(confirmDeleteTransaction.amount)}</span>? Pembukuan kas utama akan disesuaikan kembali secara otomatis.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTransaction(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteTransaction?.(confirmDeleteTransaction.id);
                    setConfirmDeleteTransaction(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-500/10 cursor-pointer transition-all text-center"
                >
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};
