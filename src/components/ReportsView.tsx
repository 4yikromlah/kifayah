import React, { useState, useMemo, useEffect } from 'react';
import { FinancialTransaction, InventoryItem, AppSettings, Citizen, DeathService } from '../types';
import { FileText, Printer, FileDown, Calendar, UserCheck, ShieldAlert, CheckCircle, Package, Wallet, ArrowDownRight, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatIndonesianDate } from '../utils';

interface ReportsViewProps {
  finances: FinancialTransaction[];
  inventory: InventoryItem[];
  settings?: AppSettings;
  citizens?: Citizen[];
  deathServices?: DeathService[];
  userRole?: string;
  currentCitizenId?: string;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ 
  finances = [], 
  inventory = [], 
  settings,
  citizens = [],
  deathServices = [],
  userRole,
  currentCitizenId
}) => {
  const [reportType, setReportType] = useState<'keuangan' | 'inventaris' | 'tunggakan' | 'perorangan'>('keuangan');
  const [selectedCitizenId, setSelectedCitizenId] = useState<string>('');

  // Sync selected Citizen with currentCitizenId or default to first citizen
  useEffect(() => {
    if (citizens && citizens.length > 0) {
      if (currentCitizenId && citizens.some(c => c.id === currentCitizenId)) {
        setSelectedCitizenId(currentCitizenId);
      } else if (!selectedCitizenId) {
        setSelectedCitizenId(citizens[0]?.id || '');
      }
    }
  }, [citizens, currentCitizenId]);
  
  // Custom names for the signees
  const [ketuaName, setKetuaName] = useState(settings?.ketuaName || 'H. Ahmad Sodik, M.Ag');
  const [bendaharaName, setBendaharaName] = useState(settings?.bendahara1Name || 'Wawan Hermawan');
  const [sekretarisName, setSekretarisName] = useState(settings?.sekretarisName || 'Ahmad Fauzi');
  const [bendahara2Name, setBendahara2Name] = useState(settings?.bendahara2Name || 'Siti Khotimah');
  
  // Sync state if settings prop changes
  useEffect(() => {
    if (settings) {
      setKetuaName(settings.ketuaName);
      setBendaharaName(settings.bendahara1Name);
      setSekretarisName(settings.sekretarisName);
      setBendahara2Name(settings.bendahara2Name);
    }
  }, [settings]);
  
  // Date range filters for financial report
  const today = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [filterCategory, setFilterCategory] = useState<string>('Semua');

  // Date formatter without day name for official signatures
  const formatIndonesianDateNoDay = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      
      const day = date.getDate();
      const monthName = months[date.getMonth()];
      const year = date.getFullYear();
      
      return `${day} ${monthName} ${year}`;
    } catch {
      return dateString;
    }
  };

  // Print function
  const handlePrint = () => {
    try {
      const content = document.getElementById('printable-report-area')?.innerHTML;
      if (!content) return;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html lang="id">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Laporan Kifayah Social - Cetak</title>
            <!-- Load Tailwind CSS -->
            <script src="https://cdn.tailwindcss.com"></script>
            <!-- Google Fonts: Inter -->
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700;800&display=swap" rel="stylesheet">
            <style>
              body {
                font-family: 'Inter', sans-serif;
                background-color: #f8fafc;
                color: #1e293b;
                margin: 0;
                padding: 2rem;
              }
              @media print {
                body {
                  background-color: transparent !important;
                  color: #000 !important;
                  padding: 0 !important;
                }
                .no-print {
                  display: none !important;
                }
                #printable {
                  border: none !important;
                  box-shadow: none !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  padding: 0 !important;
                }
              }
              .font-mono {
                font-family: 'JetBrains Mono', monospace;
              }
            </style>
          </head>
          <body>
            <div class="no-print max-w-4xl mx-auto mb-6 bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <p class="font-bold">📄 Dokumen Laporan Siap Cetak</p>
                <p class="mt-1">Gunakan kombinasi tombol <kbd class="px-1.5 py-0.5 bg-amber-100 border border-amber-300 rounded font-mono">Ctrl + P</kbd> or <kbd class="px-1.5 py-0.5 bg-amber-100 border border-amber-300 rounded font-mono">Cmd + P</kbd> untuk mencetak atau menyimpannya sebagai file PDF standar.</p>
              </div>
              <button onclick="window.print()" class="px-3.5 py-1.5 bg-teal-850 hover:bg-teal-900 text-white font-bold rounded-lg transition-all text-xs cursor-pointer">
                Cetak Sekarang / Simpan PDF
              </button>
            </div>
            <div id="printable" class="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto text-slate-800">
              ${content}
            </div>
            <script>
              window.onload = function() {
                setTimeout(function() {
                  window.print();
                }, 400);
              };
            </script>
          </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
      } else {
        // Fallback if blocked
        window.focus();
        window.print();
      }
    } catch (e) {
      window.focus();
      window.print();
    }
  };

  // Download HTML function for iframe safety
  const handleDownloadHtml = () => {
    const content = document.getElementById('printable-report-area')?.innerHTML;
    if (!content) return;

    const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Laporan Kifayah Social - ${reportType === 'keuangan' ? 'Keuangan' : reportType === 'inventaris' ? 'Inventaris' : reportType === 'tunggakan' ? 'Tunggakan' : 'Perorangan'}</title>
  <!-- Load Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Google Fonts: Inter -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700;800&display=swap" rel="stylesheet font-sans">
  <style>
    body {
      font-family: 'Inter', sans-serif;
      background-color: #f8fafc;
      color: #1e293b;
      margin: 0;
      padding: 2rem;
    }
    @media print {
      body {
        background-color: transparent !important;
        color: #000 !important;
        padding: 0 !important;
      }
      .no-print {
        display: none !important;
      }
      #printable {
        border: none !important;
        box-shadow: none !important;
        max-width: 100% !important;
        width: 100% !important;
        padding: 0 !important;
      }
    }
    .font-mono {
      font-family: 'JetBrains Mono', monospace;
    }
  </style>
</head>
<body>
  <div class="no-print max-w-4xl mx-auto mb-6 bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
    <div>
      <p class="font-bold">📄 Dokumen Laporan Siap Cetak</p>
      <p class="mt-1">Gunakan kombinasi tombol <kbd class="px-1.5 py-0.5 bg-amber-100 border border-amber-300 rounded font-mono">Ctrl + P</kbd> atau <kbd class="px-1.5 py-0.5 bg-amber-100 border border-amber-300 rounded font-mono">Cmd + P</kbd> untuk mencetak atau menyimpannya sebagai file PDF standar.</p>
    </div>
    <button onclick="window.print()" class="px-3.5 py-1.5 bg-teal-850 hover:bg-teal-900 text-white font-bold rounded-lg transition-all text-xs cursor-pointer">
      Cetak Sekarang / Simpan PDF
    </button>
  </div>
  <div id="printable" class="bg-white p-12 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto text-slate-800">
    ${content}
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cleanName = reportType === 'perorangan' && selectedCitizen ? selectedCitizen.name.replace(/[^a-zA-Z0-9]/g, '_') : (startDate || 'Kifayah');
    link.setAttribute('download', `Laporan_${reportType}_${cleanName}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Financial statistics and filtered transactions
  const filteredFinances = useMemo(() => {
    return finances.filter(tx => {
      const matchDate = tx.date >= startDate && tx.date <= endDate;
      const matchCategory = filterCategory === 'Semua' || tx.category === filterCategory;
      return matchDate && matchCategory;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [finances, startDate, endDate, filterCategory]);

  const financeSummary = useMemo(() => {
    let totalMasuk = 0;
    let totalKeluar = 0;
    
    filteredFinances.forEach(tx => {
      if (tx.type === 'masuk') {
        totalMasuk += tx.amount;
      } else {
        totalKeluar += tx.amount;
      }
    });

    return {
      totalMasuk,
      totalKeluar,
      saldoAkhir: totalMasuk - totalKeluar
    };
  }, [filteredFinances]);

  // Calculation of citizens' dues & arrears
  const citizensArrears = useMemo(() => {
    return citizens.map(citizen => {
      const citizenFinances = finances.filter(tx => tx.payerCitizenId === citizen.id && tx.type === 'masuk');

      // 3. Iuran 1 Tahun (Yearly)
      const totalYearlyPaid = citizenFinances
        .filter(tx => tx.category === 'Iuran 1 Tahun')
        .reduce((sum, tx) => sum + tx.amount, 0);
      const yearlyRate = settings?.rateYearly ?? 500000;
      const isYearlyPaid = citizenFinances.some(tx => tx.category === 'Iuran 1 Tahun') || totalYearlyPaid >= yearlyRate;
      const yearsPaidCount = isYearlyPaid ? Math.max(1, Math.floor(totalYearlyPaid / yearlyRate)) : 0;

      // 1. Iuran bulanan paid (total)
      const totalMonthlyPaid = citizenFinances
        .filter(tx => tx.category === 'Iuran Bulanan')
        .reduce((sum, tx) => sum + tx.amount, 0);
      const monthlyRate = settings?.rateMonthly ?? 50000;
      const monthsPaid = isYearlyPaid ? 12 : Math.floor(totalMonthlyPaid / monthlyRate);
      const unpaidMonths = isYearlyPaid ? 0 : Math.max(0, 12 - monthsPaid);
      const monthlyArrears = isYearlyPaid ? 0 : unpaidMonths * monthlyRate;

      // 2. Iuran kematian paid (details)
      const totalDeathServices = deathServices.length;
      let unpaidDeathCount = 0;
      const deathRate = settings?.rateDeath ?? 20000;

      deathServices.forEach(ds => {
        const isSelfDeceased = citizen.nik === ds.nik || citizen.name.toLowerCase() === ds.citizenName.toLowerCase();
        if (isSelfDeceased) return;

        const hasPaid = citizenFinances.some(tx => 
          tx.category === 'Iuran Kematian' && 
          (tx.deceasedCitizenId === ds.id || tx.description.toLowerCase().includes(ds.citizenName.toLowerCase()))
        );

        if (!hasPaid) {
          unpaidDeathCount++;
        }
      });

      const deathArrears = unpaidDeathCount * deathRate;
      const totalArrears = monthlyArrears + deathArrears;

      return {
        ...citizen,
        monthsPaid,
        unpaidMonths,
        monthlyArrears,
        unpaidDeathCount,
        deathArrears,
        totalArrears,
        isYearlyPaid
      };
    }).sort((a, b) => b.totalArrears - a.totalArrears); // Sort by highest outstanding balance
  }, [citizens, finances, deathServices, settings]);

  const totalAllArrears = useMemo(() => {
    return citizensArrears.reduce((sum, c) => sum + c.totalArrears, 0);
  }, [citizensArrears]);

  const selectedCitizen = useMemo(() => {
    if (!citizens || citizens.length === 0) return null;
    return citizens.find(c => c.id === selectedCitizenId) || citizens[0];
  }, [citizens, selectedCitizenId]);

  const selectedCitizenArrears = useMemo(() => {
    if (!selectedCitizen) return null;
    
    const citizenFinances = finances.filter(tx => tx.payerCitizenId === selectedCitizen.id && tx.type === 'masuk');

    // Yearly
    const totalYearlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran 1 Tahun')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const yearlyRate = settings?.rateYearly ?? 500000;
    const isYearlyPaid = citizenFinances.some(tx => tx.category === 'Iuran 1 Tahun') || totalYearlyPaid >= yearlyRate;

    // Monthly
    const totalMonthlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Bulanan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const monthlyRate = settings?.rateMonthly ?? 50000;
    const monthsPaid = isYearlyPaid ? 12 : Math.floor(totalMonthlyPaid / monthlyRate);
    const unpaidMonths = isYearlyPaid ? 0 : Math.max(0, 12 - monthsPaid);
    const monthlyArrears = isYearlyPaid ? 0 : unpaidMonths * monthlyRate;

    // Death contribution details
    let unpaidDeathCount = 0;
    const deathRate = settings?.rateDeath ?? 20000;

    const deathDetailList = deathServices.map(ds => {
      const isSelfDeceased = selectedCitizen.nik === ds.nik || selectedCitizen.name.toLowerCase() === ds.citizenName.toLowerCase();
      
      const payment = citizenFinances.find(tx => 
        tx.category === 'Iuran Kematian' && 
        (tx.deceasedCitizenId === ds.id || tx.description.toLowerCase().includes(ds.citizenName.toLowerCase()))
      );

      const hasPaid = !!payment;
      if (!hasPaid && !isSelfDeceased) {
        unpaidDeathCount++;
      }

      return {
        ...ds,
        isSelfDeceased,
        hasPaid,
        payment
      };
    });

    const deathArrears = unpaidDeathCount * deathRate;
    const totalArrears = monthlyArrears + deathArrears;
    const totalPaid = citizenFinances.reduce((sum, tx) => sum + tx.amount, 0);

    return {
      totalMonthlyPaid,
      monthsPaid,
      unpaidMonths,
      monthlyArrears,
      unpaidDeathCount,
      deathArrears,
      totalArrears,
      isYearlyPaid,
      deathDetailList,
      citizenFinances,
      totalPaid
    };
  }, [selectedCitizen, finances, deathServices, settings]);

  const INDONESIAN_MONTHS = useMemo(() => [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ], []);

  // Inventory statistics
  const totalItems = inventory.reduce((acc, curr) => acc + curr.totalQuantity, 0);
  const availableItems = inventory.reduce((acc, curr) => acc + curr.availableQuantity, 0);
  const damagedItems = inventory.filter(item => item.condition === 'Perlu Perbaikan').length;

  return (
    <div className="space-y-6">
      
      {/* Inject professional print styles dynamically to hide everything else on the screen */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* hide all application UI elements */
          body * {
            visibility: hidden;
            background-color: transparent !important;
            color: #000 !important;
            box-shadow: none !important;
          }
          /* display only the report container */
          #printable-report-area, #printable-report-area * {
            visibility: visible;
          }
          #printable-report-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}} />

      {/* Control Panel (no-print) */}
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600" /> Pusat Laporan Kifayah Social
            </h2>
            <p className="text-xs text-slate-500 mt-1">Cetak dan ekspor laporan keuangan serta status aset kepengurusan Anda.</p>
          </div>
          
          <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 shrink-0 self-start md:self-auto flex-wrap">
            <button
              onClick={() => setReportType('keuangan')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                reportType === 'keuangan'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan Keuangan
            </button>
            <button
              onClick={() => setReportType('inventaris')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                reportType === 'inventaris'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan Inventaris
            </button>
            <button
              onClick={() => setReportType('tunggakan')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                reportType === 'tunggakan'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan Tunggakan Warga
            </button>
            <button
              onClick={() => setReportType('perorangan')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                reportType === 'perorangan'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan Perorangan
            </button>
          </div>
        </div>

        {/* Dynamic filter forms representing custom signatures & dates */}
        <div className="space-y-4 pt-3 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-600">
              ✍️ <strong className="text-slate-800">Penandatangan Laporan</strong>: Susunan pengurus di bawah ini bersifat tetap dan hanya dapat diubah oleh Admin melalui menu <strong className="text-teal-700">Pengaturan</strong>.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Ketua RT (Penandatangan)</label>
              <input 
                type="text"
                value={ketuaName}
                readOnly
                disabled
                placeholder="Nama Ketua RT"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-100/70 text-slate-500 cursor-not-allowed focus:outline-none select-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Sekretaris (Penandatangan)</label>
              <input 
                type="text"
                value={sekretarisName}
                readOnly
                disabled
                placeholder="Nama Sekretaris"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-100/70 text-slate-500 cursor-not-allowed focus:outline-none select-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Bendahara 1 (Penandatangan)</label>
              <input 
                type="text"
                value={bendaharaName}
                readOnly
                disabled
                placeholder="Nama Bendahara 1"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-100/70 text-slate-500 cursor-not-allowed focus:outline-none select-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Bendahara 2 (Penandatangan)</label>
              <input 
                type="text"
                value={bendahara2Name}
                readOnly
                disabled
                placeholder="Nama Bendahara 2"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-slate-100/70 text-slate-500 cursor-not-allowed focus:outline-none select-none"
              />
            </div>
          </div>

          {reportType === 'keuangan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Mulai Tanggal</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input 
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-650 uppercase tracking-wider mb-1">Hingga Tanggal</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input 
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {reportType === 'inventaris' && (
            <div className="pt-1">
              <span className="text-[10px] text-slate-400 italic">Mencakup semua aset kelengkapan layanan kematian rukun kematian Kifayah.</span>
            </div>
          )}

          {reportType === 'tunggakan' && (
            <div className="pt-1">
              <span className="text-[10px] text-slate-400 italic">Mencakup daftar semua warga beserta sisa tunggakan iuran bulanan 1 tahun dan iuran kematian.</span>
            </div>
          )}

          {reportType === 'perorangan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 font-sans">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1">Pilih Anggota Warga</label>
                <select
                  value={selectedCitizenId}
                  onChange={(e) => setSelectedCitizenId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 bg-slate-50 hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-500/20 font-bold"
                >
                  {citizens.length === 0 ? (
                    <option value="">Tidak ada data warga</option>
                  ) : (
                    citizens.map(c => (
                      <option key={c.id} value={c.id}>
                        👤 {c.name} (NIK: {c.nik})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="flex items-end">
                <span className="text-[10px] text-slate-400 italic pb-2 font-medium">
                  Mencakup rincian lengkap pembayaran bulanan dan kontribusi sumbangan kematian bagi warga terpilih.
                </span>
              </div>
            </div>
          )}
        </div>

        {reportType === 'keuangan' && (
          <div className="flex flex-wrap gap-2 pt-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase py-1">Kategori:</span>
            {['Semua', 'Iuran Mingguan', 'Iuran Bulanan', 'Iuran 1 Tahun', 'Iuran Kematian', 'Shadaqah', 'Infaq', 'Operasional'].map(cat => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                  filterCategory === cat
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {cat === 'Shadaqah' ? 'Shodaqoh' : cat}
              </button>
            ))}
          </div>
        )}

        {/* Tips / Warning for Sandbox Iframe Environment */}
        {userRole !== 'warga' && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-850 flex items-start gap-3 mt-4">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-extrabold flex items-center gap-1.5">Info Cetak & Ekspor PDF:</p>
              <p>Dikarenakan sistem keamanan pratinjau studio, proses cetak langsung lewat tombol browser di bawah terkadang tidak dapat merespon secara langsung.</p>
              <p className="font-semibold text-amber-900 mt-1">Gunakan salah satu metode alternatif berikut:</p>
              <ul className="list-disc pl-4 space-y-1 mt-1 font-medium">
                <li>Klik tombol <span className="font-bold text-amber-950">"Unduh Dokumen Laporan (.html)"</span> di bawah untuk mengunduh laporan interaktif, lalu klik berkas tersebut di komputer Anda untuk langsung melakukan print/cetak PDF dengan sempurna.</li>
                <li>Serta, Anda dapat mengeklik ikon <span className="font-bold text-amber-950">"Buka di Tab Baru"</span> (di pojok kanan atas halaman pratinjau ini) agar semua tombol cetak bawaan browser Anda dapat terbuka langsung.</li>
              </ul>
            </div>
          </div>
        )}

        {userRole !== 'warga' && (
          <div className="flex flex-col sm:flex-row justify-end gap-3 pt-3 border-t border-slate-100 mt-4">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer justify-center"
            >
              <FileDown className="w-4 h-4" /> Unduh Dokumen Laporan (.html)
            </button>
            
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer justify-center"
            >
              <Printer className="w-4 h-4" /> Cetak Sekarang / Ekspor PDF
            </button>
          </div>
        )}
      </div>

      {/* Printable Area */}
      <div 
        id="printable-report-area" 
        className="bg-white p-8 md:p-12 rounded-2xl shadow-sm border border-slate-200 max-w-4xl mx-auto text-slate-800"
      >
        {/* Kop Surat (Header) */}
        <div className="border-b-4 border-double border-slate-900 pb-5 text-center relative">
          <div className="inline-block p-1 bg-slate-100 rounded border border-slate-300 absolute left-0 top-0 hidden sm:block h-12 w-12 text-center text-xs font-black pt-3">KIF</div>
          
          <h2 className="text-xl font-black uppercase text-slate-950 tracking-wider">PAGUYUBAN RUKUN KIFAYAH</h2>
          <p className="text-xs font-bold text-slate-600 mt-1 uppercase tracking-wide">RUKUN WARGA (RW) 001 Kelurahan Nangkaan</p>
          <p className="text-[10px] text-slate-500 mt-1 italic">Jalan BRIGPOL. Sudarlan Kel. Nangkaan Kec. Bondowoso Kab. Bondowoso</p>
        </div>

        {/* Description Header */}
        <div className="my-6 text-center">
          <h3 className="text-base font-extrabold uppercase text-slate-900 tracking-wide underline underline-offset-4">
            {reportType === 'keuangan' 
              ? 'LAPORAN REALISASI KEUANGAN KAS' 
              : reportType === 'inventaris' 
                ? 'LAPORAN EVALUASI & PERSIDANGAN INVENTARIS' 
                : reportType === 'tunggakan'
                  ? 'LAPORAN DAFTAR TUNGGAKAN IURAN WARGA (1 TAHUN)'
                  : 'LAPORAN HISTORI PEMBAYARAN IURAN PERORANGAN'
            }
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 font-medium">
            {reportType === 'keuangan' ? (
              <>Periode : <strong>{formatIndonesianDate(startDate)}</strong> s.d. <strong>{formatIndonesianDate(endDate)}</strong></>
            ) : reportType === 'perorangan' ? (
              <>Nama Anggota Warga : <strong className="text-slate-950 text-sm underline underline-offset-2">{selectedCitizen?.name}</strong> (NIK: <span className="font-mono text-slate-700 font-bold">{selectedCitizen?.nik}</span>)</>
            ) : (
              <>Per Keadaan Keberadaan : <strong>{formatIndonesianDate(new Date().toISOString().split('T')[0])}</strong></>
            )}
          </p>
        </div>

        {/* 1. FINANCIAL REPORT LAYOUT */}
        {reportType === 'keuangan' && (
          <div className="space-y-6">
            
            {/* Quick Summary Widgets inside printable report */}
            <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Total Kas Masuk (+)</p>
                <p className="text-xs font-extrabold text-emerald-700 mt-1">{formatCurrency(financeSummary.totalMasuk)}</p>
              </div>
              <div className="border-x border-slate-200">
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Total Kas Keluar (-)</p>
                <p className="text-xs font-extrabold text-rose-650 mt-1">{formatCurrency(financeSummary.totalKeluar)}</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Saldo Akhir Bersih</p>
                <p className={`text-xs font-black mt-1 ${financeSummary.saldoAkhir >= 0 ? 'text-teal-700' : 'text-rose-700'}`}>
                  {formatCurrency(financeSummary.saldoAkhir)}
                </p>
              </div>
            </div>

            {/* Main Statement Table */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10">No</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-24">Tanggal</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-24">Kategori</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Deskripsi / Uraian Transaksi</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-right w-28">Pemasukan</th>
                    <th className="py-2.5 px-3 text-right w-28">Pengeluaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-250">
                  {filteredFinances.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">Beberapa mutasi tidak terdeteksi pada filter di atas.</td>
                    </tr>
                  ) : (
                    filteredFinances.map((tx, idx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 border-r border-slate-250 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 border-r border-slate-250 font-mono text-slate-600">{formatIndonesianDate(tx.date)}</td>
                        <td className="py-2 px-3 border-r border-slate-250 font-bold text-slate-700">{tx.category === 'Shadaqah' ? 'Shodaqoh' : tx.category}</td>
                        <td className="py-2 px-3 border-r border-slate-250 text-slate-700 font-medium">{tx.description}</td>
                        <td className="py-2 px-3 border-r border-slate-250 text-right text-emerald-700 font-mono font-bold">
                          {tx.type === 'masuk' ? formatCurrency(tx.amount) : '-'}
                        </td>
                        <td className="py-2 px-3 text-right text-rose-750 font-mono font-bold">
                          {tx.type === 'keluar' ? formatCurrency(tx.amount) : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                  {/* Totals Row */}
                  <tr className="bg-slate-100 font-black text-slate-900 border-t-2 border-slate-350">
                    <td colSpan={4} className="py-3 px-3 text-right border-r border-slate-300 uppercase tracking-wider text-[10px]">TOTAL REALISASI</td>
                    <td className="py-3 px-3 text-right border-r border-slate-300 font-mono text-emerald-800">{formatCurrency(financeSummary.totalMasuk)}</td>
                    <td className="py-3 px-3 text-right font-mono text-rose-800">{formatCurrency(financeSummary.totalKeluar)}</td>
                  </tr>
                  {/* Balance Row */}
                  <tr className="bg-slate-200 font-black text-slate-950">
                    <td colSpan={4} className="py-3 px-3 text-right border-r border-slate-300 uppercase tracking-wider text-[10px]">SALDO AKHIR (KAS BERSIH APPS)</td>
                    <td colSpan={2} className="py-3 px-3 text-right font-mono text-teal-850 text-sm">
                      {formatCurrency(financeSummary.saldoAkhir)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <p className="text-[10px] text-slate-500 leading-relaxed italic border-l-2 border-emerald-500 pl-2">
              * Laporan keuangan di atas ditarik langsung secara digital dari sistem pelaporan kas "Kifayah Social Admin" yang diverifikasi berdasar mutasi rukun warga yang tervalidasi.
            </p>
          </div>
        )}

        {/* 2. INVENTORY REPORT LAYOUT */}
        {reportType === 'inventaris' && (
          <div className="space-y-6">
            
            {/* Inventory Quick Status Overview */}
            <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Total Kuantitas Alat</p>
                <p className="text-xs font-extrabold text-slate-800 mt-1">{totalItems} Unit</p>
              </div>
              <div className="border-x border-slate-200">
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Siap Dipakai (Available)</p>
                <p className="text-xs font-extrabold text-emerald-700 mt-1">{availableItems} Unit</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Perlu Perbaikan / Rusak</p>
                <p className="text-xs font-extrabold text-amber-700 mt-1">{damagedItems} Jenis Barang</p>
              </div>
            </div>

            {/* Inventory Items Detail Table */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-800 uppercase tracking-wider font-mono">
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10">No</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Nama Barang / Fasilitas</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-28 text-center">Total Ketersediaan</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-28 text-center">Siap Pakai</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-28 text-center">Sedang Dipinjam</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-28 text-center">Kondisi Fisik</th>
                    <th className="py-2.5 px-3">Gudang / Lokasi Penyimpanan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-250">
                  {inventory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">Belum ada item inventaris yang dimasukkan ke basis data.</td>
                    </tr>
                  ) : (
                    inventory.map((item, idx) => {
                      const borrowed = item.totalQuantity - item.availableQuantity;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 border-r border-slate-250 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-2.5 px-3 border-r border-slate-250 font-bold text-slate-900">{item.name}</td>
                          <td className="py-2.5 px-3 border-r border-slate-250 text-center font-mono">{item.totalQuantity} unit</td>
                          <td className="py-2.5 px-3 border-r border-slate-250 text-center font-mono text-emerald-800 font-bold">{item.availableQuantity} unit</td>
                          <td className="py-2.5 px-3 border-r border-slate-250 text-center font-mono text-amber-700 font-bold">{borrowed} unit</td>
                          <td className="py-2.5 px-3 border-r border-slate-250 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              item.condition === 'Baik' 
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-250' 
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}>
                              {item.condition}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 font-medium">{item.location}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed italic border-l-2 border-slate-400 pl-2">
              * Seluruh peralatan kober (tenda, kain kafan, pemandian jenazah) berada di bawah tanggung jawab koordinator rukun kematian dan harus disesuaikan stoknya di dalam sistem setiap kali terjadi kepengurusan atau evisi.
            </p>
          </div>
        )}

        {/* 3. CITIZENS ARREARS REPORT LAYOUT */}
        {reportType === 'tunggakan' && (
          <div className="space-y-6">
            
            {/* Quick Summary Widgets inside printable report */}
            <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider font-mono">Total Warga Terdaftar</p>
                <p className="text-xs font-extrabold text-slate-850 mt-1">{citizens.length} Orang</p>
              </div>
              <div className="border-x border-slate-200">
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider font-mono">Warga Menunggak</p>
                <p className="text-xs font-extrabold text-rose-650 mt-1">
                  {citizensArrears.filter(c => c.totalArrears > 0).length} Warga
                </p>
              </div>
              <div>
                <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider font-mono">Total Est. Piutang Tunggakan</p>
                <p className="text-xs font-black text-rose-700 mt-1">
                  {formatCurrency(totalAllArrears)}
                </p>
              </div>
            </div>

            {/* Main Statement Table */}
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-800 uppercase tracking-wider">
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10">No</th>
                    <th className="py-2.5 px-3 border-r border-slate-300">Nama Lengkap Warga</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 w-24 text-center">Status Keaktifan</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center">Iuran Bulanan (2026)</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-right">Tunggakan Bulanan</th>
                    <th className="py-2.5 px-3 border-r border-slate-300 text-center font-bold">Tunggakan Kematian</th>
                    <th className="py-2.5 px-3 text-right">Total Tunggakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-250">
                  {citizensArrears.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">Data warga tidak ditemukan.</td>
                    </tr>
                  ) : (
                    citizensArrears.map((c, idx) => (
                      <tr key={c.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 border-r border-slate-250 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 border-r border-slate-250 font-bold text-slate-900">{c.name}</td>
                        <td className="py-2 px-3 border-r border-slate-250 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            c.status === 'Aktif' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-slate-150 text-slate-500'
                          }`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-250 text-center font-medium text-slate-600">
                          {c.isYearlyPaid ? (
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 text-[9px]">
                              Lunas Paket 1 Thn
                            </span>
                          ) : (
                            `${c.monthsPaid} / 12 Bulan Terbayar`
                          )}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-250 text-right font-mono text-slate-700">
                          {c.monthlyArrears > 0 ? formatCurrency(c.monthlyArrears) : '-'}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-250 text-center font-medium text-slate-650">
                          {c.unpaidDeathCount > 0 ? `${c.unpaidDeathCount} Kematian` : '-'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-black text-rose-750">
                          {c.totalArrears > 0 ? formatCurrency(c.totalArrears) : <span className="text-emerald-700">Lunas/Nihil</span>}
                        </td>
                      </tr>
                    ))
                  )}
                  {/* Grand Arrears Totals row */}
                  <tr className="bg-rose-50/40 font-black text-rose-950 border-t-2 border-slate-350">
                    <td colSpan={6} className="py-3 px-3 text-right border-r border-slate-300 uppercase tracking-wider text-[10px]">TOTAL SELURUH PIUTANG WAJIB WARGA (BELUM TERBAYAR)</td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-rose-800">{formatCurrency(totalAllArrears)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed italic border-l-2 border-rose-500 pl-2">
              * Laporan tunggakan iuran bulanan ini mencakup sisa bulan yang belum terbayar dalam siklus 1 tahun (12 bulan) serta sumbangan kematian yang harus dibayarkan wajib sesuai ketentuan Paguyuban Rukun Kematian.
            </p>
          </div>
        )}

        {/* 4. INDIVIDUAL PAYMENT REPORT LAYOUT */}
        {reportType === 'perorangan' && selectedCitizen && selectedCitizenArrears && (
          <div className="space-y-6">
            
            {/* Citizen info summary block */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
              {/* Profile details */}
              <div className="space-y-2 text-xs">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">INFORMASI PROFIL WARGA</span>
                <table className="w-full text-left">
                  <tbody>
                    <tr className="align-top">
                      <td className="font-bold text-slate-500 w-28 py-1.5">Nama Lengkap</td>
                      <td className="text-slate-900 font-extrabold py-1.5">: {selectedCitizen.name}</td>
                    </tr>
                    <tr className="align-top">
                      <td className="font-bold text-slate-500 py-1.5">NIK (16 Digit)</td>
                      <td className="text-slate-800 font-mono font-bold py-1.5">: {selectedCitizen.nik}</td>
                    </tr>
                    <tr className="align-top">
                      <td className="font-bold text-slate-500 py-1.5">No. HP / WA</td>
                      <td className="text-slate-800 font-semibold py-1.5">: {selectedCitizen.phone || '-'}</td>
                    </tr>
                    <tr className="align-top">
                      <td className="font-bold text-slate-500 py-1.5">Status Keaktifan</td>
                      <td className="py-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedCitizen.status === 'Aktif' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-200 text-slate-600'}`}>
                          {selectedCitizen.status}
                        </span>
                      </td>
                    </tr>
                    <tr className="align-top">
                      <td className="font-bold text-slate-500 py-1.5">Alamat Domisili</td>
                      <td className="text-slate-700 font-semibold py-1.5 leading-relaxed">: {selectedCitizen.address}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Statistics & dues */}
              <div className="space-y-4 text-xs border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">REKAPITULASI IURAN KAS</span>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-3xs">
                    <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Total Terbayar</p>
                    <p className="text-xs font-black text-emerald-700 mt-1">{formatCurrency(selectedCitizenArrears.totalPaid)}</p>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-3xs">
                    <p className="text-[9px] text-slate-450 uppercase font-bold tracking-wider">Sisa Tunggakan</p>
                    <p className="text-xs font-black text-rose-700 mt-1">{formatCurrency(selectedCitizenArrears.totalArrears)}</p>
                  </div>
                </div>
                <table className="w-full text-[11px] leading-relaxed">
                  <tbody>
                    <tr className="border-b border-slate-100/70">
                      <td className="py-1.5 text-slate-500 font-medium">Iuran Bulanan (2026)</td>
                      <td className="py-1.5 text-right font-bold text-slate-800">
                        {selectedCitizenArrears.isYearlyPaid ? (
                          <span className="text-emerald-700 font-extrabold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 text-[9.5px]">Lunas Paket 1 Tahun</span>
                        ) : (
                          `${selectedCitizenArrears.monthsPaid} / 12 Bulan Terbayar`
                        )}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-100/70">
                      <td className="py-1.5 text-slate-500 font-medium">Nilai Tunggakan Bulanan</td>
                      <td className="py-1.5 text-right font-black text-slate-800">
                        {selectedCitizenArrears.monthlyArrears > 0 ? formatCurrency(selectedCitizenArrears.monthlyArrears) : 'Nihil / Lunas'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-505 font-medium">Nilai Tunggakan Kematian</td>
                      <td className="py-1.5 text-right font-black text-slate-800">
                        {selectedCitizenArrears.deathArrears > 0 ? (
                          <span className="text-rose-750">{formatCurrency(selectedCitizenArrears.deathArrears)} ({selectedCitizenArrears.unpaidDeathCount} Kematian)</span>
                        ) : (
                          <span className="text-emerald-700">Nihil / Lunas</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monthly dues split grid */}
            <div className="space-y-2 mb-6">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">STATUS DETIL BULANAN (IURAN WAJIB RT 2026)</span>
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2 text-center text-xs font-sans">
                {INDONESIAN_MONTHS.map((m, idx) => {
                  const isPaid = selectedCitizenArrears.isYearlyPaid || idx < selectedCitizenArrears.monthsPaid;
                  return (
                    <div 
                      key={idx} 
                      className={`p-2 rounded-xl border text-center transition-all ${
                        isPaid 
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                          : 'bg-rose-50/45 border-rose-200 text-rose-800'
                      }`}
                    >
                      <p className="text-[9px] font-extrabold uppercase tracking-wider truncate">{m.substring(0, 3)}</p>
                      <p className="text-[9px] font-black mt-0.5 whitespace-nowrap">
                        {isPaid ? '✓ Lunas' : '✗ Belum'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sub-table: Financial mutasi receipts list */}
            <div className="space-y-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">MUTASI BUKTI RIWAYAT PEMBAYARAN KAS MASUK</span>
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-800 uppercase tracking-wider font-mono">
                      <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10 font-sans">No</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 w-24 font-sans">Tanggal</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 w-32 font-sans">Kategori</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 font-sans">Deskripsi Transaksi</th>
                      <th className="py-2.5 px-3 text-right w-36 font-sans">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-250">
                    {selectedCitizenArrears.citizenFinances.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 font-bold">Warga ini belum memiliki catatan riwayat pembayaran lunas dalam kas rukun kematian.</td>
                      </tr>
                    ) : (
                      selectedCitizenArrears.citizenFinances.map((tx, idx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/40">
                          <td className="py-2 px-3 border-r border-slate-250 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-2 px-3 border-r border-slate-250 font-mono text-slate-600">{formatIndonesianDate(tx.date)}</td>
                          <td className="py-2 px-3 border-r border-slate-250 font-bold text-slate-700">{tx.category}</td>
                          <td className="py-2 px-3 border-r border-slate-250 text-slate-700 font-medium">{tx.description}</td>
                          <td className="py-2 px-3 text-right text-emerald-700 font-mono font-bold">
                            {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                    <tr className="bg-slate-50 font-extrabold text-slate-900 border-t-2 border-slate-350">
                      <td colSpan={4} className="py-3 px-3 text-right border-r border-slate-300 uppercase tracking-wider text-[10px]">TOTAL REALISASI DANA DITERIMA (PAID)</td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-800 font-black">{formatCurrency(selectedCitizenArrears.totalPaid)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Sub-table: Death Service contributions list */}
            <div className="space-y-2 pb-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">KONTRIBUSI SUMBANGAN KEMATIAN SOSIAL</span>
              <div className="border border-slate-350 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold text-slate-800 uppercase tracking-wider font-mono">
                      <th className="py-2.5 px-3 border-r border-slate-300 text-center w-10 font-sans">No</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 font-sans">Data Peristiwa Kematian Warga</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 w-28 text-center font-sans">Tanggal Wafat</th>
                      <th className="py-2.5 px-3 border-r border-slate-300 w-32 text-center font-sans">Kepesertaan</th>
                      <th className="py-2.5 px-3 text-right w-32 font-bold font-sans">Realisasi Iuran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-250">
                    {selectedCitizenArrears.deathDetailList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-400 font-medium">Belum ada peristiwa kematian warga terdaftar dalam kepengurusan Kifayah.</td>
                      </tr>
                    ) : (
                      selectedCitizenArrears.deathDetailList.map((dt, idx) => (
                        <tr key={dt.id} className="hover:bg-slate-50/40">
                          <td className="py-2 px-3 border-r border-slate-250 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-2 px-3 border-r border-slate-250 text-slate-850 font-bold">
                            Alm/Almah. {dt.citizenName} {dt.address ? `(Blok ${dt.address})` : ''}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-250 text-center font-mono text-slate-600">{formatIndonesianDate(dt.deathDate)}</td>
                          <td className="py-2 px-3 border-r border-slate-250 text-center">
                            {dt.isSelfDeceased ? (
                              <span className="text-slate-400 font-black bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Warga Tsb Meninggal</span>
                            ) : dt.hasPaid ? (
                              <span className="text-emerald-700 font-black bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">✔ Terbayar</span>
                            ) : (
                              <span className="text-rose-750 font-black bg-rose-50 px-2 py-0.5 rounded border border-rose-100">✘ Belum Bayar</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-black">
                            {dt.isSelfDeceased ? (
                              '-'
                            ) : dt.hasPaid ? (
                              <span className="text-emerald-700">{formatCurrency(dt.payment?.amount || settings?.rateDeath || 20000)}</span>
                            ) : (
                              <span className="text-rose-700">({formatCurrency(settings?.rateDeath || 20000)})</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed italic border-l-2 border-slate-400 pl-2">
              * Riwayat iuran perorangan di atas ditarik langsung secara digital sbg bukti sah lunas pembayaran paguyuban yang tersinkronasi dalam sistem Rukun Kifayah RT setempat.
            </p>
          </div>
        )}

        {/* Dynamic Signature Area - 4 Columns */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-6 text-center text-[10px] sm:text-xs">
          <div>
            <p className="text-slate-500 font-semibold">Telah Diperiksa,</p>
            <p className="font-extrabold text-slate-900 mt-1">Ketua Paguyuban</p>
            <div className="h-16 flex items-center justify-center font-mono text-[9px] text-slate-350 italic">
              [ Ruang Tanda Tangan ]
            </div>
            <p className="font-bold text-slate-900 underline underline-offset-2">{ketuaName}</p>
            <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-1">NIP/NIK KEPENGURUSAN</p>
          </div>

          <div>
            <p className="text-slate-500 font-semibold">Mengetahui,</p>
            <p className="font-extrabold text-slate-900 mt-1">Sekretaris Paguyuban</p>
            <div className="h-16 flex items-center justify-center font-mono text-[9px] text-slate-350 italic">
              [ Ruang Tanda Tangan ]
            </div>
            <p className="font-bold text-slate-900 underline underline-offset-2">{sekretarisName}</p>
            <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-1">SEKRETARIS AMIN</p>
          </div>

          <div>
            <p className="text-slate-500 font-semibold">Bondowoso, {formatIndonesianDateNoDay(today)}</p>
            <p className="font-extrabold text-slate-900 mt-1">Bendahara 1 (Utama)</p>
            <div className="h-16 flex items-center justify-center font-mono text-[9px] text-slate-350 italic">
              [ Ruang Tanda Tangan ]
            </div>
            <p className="font-bold text-slate-900 underline underline-offset-2">{bendaharaName}</p>
            <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-1">BENDAHARA UTAMA</p>
          </div>

          <div>
            <p className="text-slate-500 font-semibold">Dibuat Oleh,</p>
            <p className="font-extrabold text-slate-900 mt-1">Bendahara 2 (Pembantu)</p>
            <div className="h-16 flex items-center justify-center font-mono text-[9px] text-slate-350 italic">
              [ Ruang Tanda Tangan ]
            </div>
            <p className="font-bold text-slate-900 underline underline-offset-2">{bendahara2Name}</p>
            <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-1">BENDAHARA HARIAN</p>
          </div>
        </div>

      </div>
    </div>
  );
};
