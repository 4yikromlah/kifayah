import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Citizen, DeathService, FinancialTransaction, AppSettings, FamilyMember } from '../types';
import { Search, UserPlus, Trash2, Edit3, X, Image as ImageIcon, CheckCircle, Info, ArrowLeft, Eye, Wallet, Calendar, AlertTriangle, Check, Users, Plus, Sparkles, Download, Camera, FlipHorizontal, RefreshCw, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, formatIndonesianDate } from '../utils';

interface CitizensViewProps {
  citizens: Citizen[];
  finances?: FinancialTransaction[];
  deathServices?: DeathService[];
  settings?: AppSettings;
  onAddCitizen: (citizen: Omit<Citizen, 'id' | 'createdAt'>, credentials?: { username?: string; password?: string }) => void;
  onUpdateCitizen: (citizen: Citizen) => void;
  onDeleteCitizen: (id: string) => void;
  initialSubTab?: 'list' | 'add';
  userRole?: 'admin' | 'warga';
}

export const CitizensView: React.FC<CitizensViewProps> = ({
  citizens,
  finances = [],
  deathServices = [],
  settings,
  onAddCitizen,
  onUpdateCitizen,
  onDeleteCitizen,
  initialSubTab = 'list',
  userRole = 'admin',
}) => {
  const [subTab, setSubTab] = useState<'list' | 'add'>(initialSubTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Non-Aktif'>('Semua');

  // Form states (Tambah warga)
  const [formData, setFormData] = useState({
    name: '',
    nik: '',
    phone: '',
    address: '',
    gender: 'Laki-laki' as 'Laki-laki' | 'Perempuan',
    status: 'Aktif' as 'Aktif' | 'Non-Aktif',
    photoUrl: '',
    username: '',
    password: ''
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const [cameraTarget, setCameraTarget] = useState<'add' | 'edit'>('add');

  // Device Camera States
  const [showCamera, setShowCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [cameraError, setCameraError] = useState<string>('');
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  // Start Camera Stream
  const startCamera = async (useFront: boolean = true, specificDeviceId?: string) => {
    try {
      setCameraError('');
      // Stop existing stream first
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }

      let constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: useFront ? 'user' : 'environment'
        }
      };

      if (specificDeviceId) {
        constraints = {
          video: {
            deviceId: { exact: specificDeviceId },
            width: { ideal: 640 },
            height: { ideal: 480 }
          }
        };
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Enumerate available video inputs
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      setCameraDevices(videoDevices);
      
      if (videoDevices.length > 0 && !selectedCameraId) {
        const activeTrack = stream.getVideoTracks()[0];
        const activeTrackId = activeTrack?.getSettings()?.deviceId;
        if (activeTrackId) {
          setSelectedCameraId(activeTrackId);
        }
      }
    } catch (err: any) {
      console.error('Error starting camera:', err);
      setCameraError('Tidak dapat mengakses kamera. Pastikan izin kamera di browser Anda diizinkan.');
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // Capture Base64 Photo from Video
  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (cameraTarget === 'edit') {
          setEditingCitizen(prev => prev ? ({ ...prev, photoUrl: dataUrl }) : null);
        } else {
          setFormData(prev => ({ ...prev, photoUrl: dataUrl }));
        }
        stopCamera();
      }
    }
  };

  // Toggle Camera Facing Mode (Front vs Back)
  const toggleCameraFacing = async () => {
    const nextFront = !isFrontCamera;
    setIsFrontCamera(nextFront);
    await startCamera(nextFront);
  };

  // Handle specific camera device change
  const handleCameraChange = async (deviceId: string) => {
    setSelectedCameraId(deviceId);
    await startCamera(isFrontCamera, deviceId);
  };

  // Edit states
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [confirmDeleteCitizen, setConfirmDeleteCitizen] = useState<Citizen | null>(null);
  const [viewingDuesCitizen, setViewingDuesCitizen] = useState<Citizen | null>(null);
  const [selectedDuesMonth, setSelectedDuesMonth] = useState<number | null>(null);
  const [viewingFamilyCitizen, setViewingFamilyCitizen] = useState<Citizen | null>(null);

  // Family Member inputs for ADD
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [famName, setFamName] = useState('');
  const [famRelation, setFamRelation] = useState<FamilyMember['relationship']>('Anak');
  const [famNik, setFamNik] = useState('');
  const [famPhone, setFamPhone] = useState('');

  // Family Member inputs for EDIT (inside modal)
  const [editFamName, setEditFamName] = useState('');
  const [editFamRelation, setEditFamRelation] = useState<FamilyMember['relationship']>('Anak');
  const [editFamNik, setEditFamNik] = useState('');
  const [editFamPhone, setEditFamPhone] = useState('');

  // Filter citizens
  const filteredCitizens = citizens.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || 
                          c.nik.includes(search) || 
                          c.address.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'Semua' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Handle Photo selection simulation
  const handlePhotoUploadSim = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, photoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleEditPhotoUploadSim = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditingCitizen(prev => prev ? ({ ...prev, photoUrl: reader.result as string }) : null);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerEditFileSelect = () => {
    editFileInputRef.current?.click();
  };

  const handleDownloadTemplate = () => {
    const headers = [
      {
        'Nama Lengkap': 'Ahmad Subarjo',
        'NIK': '3201012345678901',
        'Nomor HP/WA': '081234567890',
        'Jenis Kelamin': 'Laki-laki',
        'Alamat Domisili': 'Jl. Kenari No. 12, RT 01/RW 02',
        'Nama Bapak Kandung': 'Suparjo',
        'Nama Ibu Kandung': 'Suminah',
        'Istri': 'Siti Aminah',
        'Anak': 'Budi Subarjo, Rani Subarjo',
        'Username': 'ahmadsubarjo',
        'Password': 'password123',
        'Peran (admin/warga)': 'warga'
      }
    ];
    
    const worksheet = XLSX.utils.json_to_sheet(headers);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template Warga');
    
    // Custom column widths
    const max_width = [25, 20, 15, 15, 35, 20, 20, 20, 30, 15, 15, 20];
    worksheet['!cols'] = max_width.map(w => ({ wch: w }));
    
    XLSX.writeFile(workbook, 'Template_Tambah_Warga.xlsx');
  };

  const handleExportCSV = () => {
    // CSV Header row
    const headers = [
      'No',
      'NIK',
      'Nama Lengkap',
      'Jenis Kelamin',
      'No. Telepon',
      'Status',
      'Alamat',
      'Tanggal Terdaftar',
      'Jumlah Anggota Keluarga',
      'Detail Anggota Keluarga'
    ];

    // CSV Rows
    const rows = citizens.map((c, index) => {
      const familyDetail = c.familyMembers
        ?.map(m => `${m.name} (${m.relationship}${m.nik ? ` - NIK: ${m.nik}` : ''})`)
        .join('; ') || '-';
      
      const cleanField = (field: string | number | undefined) => {
        if (field === undefined || field === null) return '""';
        const str = String(field);
        // Escape double quotes and wrap in quotes
        return `"${str.replace(/"/g, '""')}"`;
      };

      return [
        index + 1,
        cleanField(c.nik),
        cleanField(c.name),
        cleanField(c.gender || 'Laki-laki'),
        cleanField(c.phone || '-'),
        cleanField(c.status),
        cleanField(c.address),
        cleanField(c.createdAt),
        c.familyMembers?.length || 0,
        cleanField(familyDetail)
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Create a Blob with UTF-8 BOM
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `data_warga_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportXLSX = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json<any>(worksheet);
        
        if (data.length === 0) {
          alert('File XLSX kosong atau tidak dapat dibaca.');
          return;
        }
        
        let importedCount = 0;
        let skippedCount = 0;
        
        data.forEach((row: any) => {
          // Find properties case-insensitively or exact matching
          const findVal = (keys: string[]) => {
            for (const key of keys) {
              const foundKey = Object.keys(row).find(k => k.toLowerCase().replace(/\s/g, '') === key.toLowerCase().replace(/\s/g, ''));
              if (foundKey) return row[foundKey];
            }
            return undefined;
          };
          
          const name = findVal(['Nama Lengkap', 'Nama', 'name']);
          const nik = findVal(['NIK', 'Nomor Induk Kependudukan', 'nik']);
          const phone = findVal(['Nomor HP/WA', 'No HP', 'Phone', 'HP', 'WA']);
          const gender = findVal(['Jenis Kelamin', 'Gender', 'kelamin']);
          const address = findVal(['Alamat Domisili', 'Alamat', 'address']);
          
          // Family members columns
          const bapak = findVal(['Nama Bapak Kandung', 'Bapak', 'Ayah']);
          const ibu = findVal(['Nama Ibu Kandung', 'Ibu']);
          const istri = findVal(['Istri', 'Suami', 'Pasangan']);
          const anak = findVal(['Anak', 'Anak-anak']);
          
          // Credentials
          const username = findVal(['Username', 'User']);
          const password = findVal(['Password', 'Sandi', 'Pass']);
          const roleVal = findVal(['Peran (admin/warga)', 'Peran', 'Status', 'Role', 'Status (admin/warga)']);
          
          if (!name || !nik) {
            skippedCount++;
            return;
          }
          
          const cleanNIK = String(nik).trim();
          const cleanName = String(name).trim();
          const cleanPhone = phone ? String(phone).trim() : '-';
          const cleanAddress = address ? String(address).trim() : 'Alamat belum diatur';
          const cleanGender = (gender && String(gender).toLowerCase().startsWith('p')) ? 'Perempuan' : 'Laki-laki';
          
          // Build Family Members list
          const famList: FamilyMember[] = [];
          if (bapak) {
            famList.push({ name: String(bapak).trim(), relationship: 'Bapak Kandung' });
          }
          if (ibu) {
            famList.push({ name: String(ibu).trim(), relationship: 'Ibu Kandung' });
          }
          if (istri) {
            famList.push({ name: String(istri).trim(), relationship: 'Istri' });
          }
          if (anak) {
            // Split multiple names by comma/semicolon/and
            const childNames = String(anak).split(/[,;&]/);
            childNames.forEach(cName => {
              const cleanCName = cName.trim();
              if (cleanCName) {
                famList.push({ name: cleanCName, relationship: 'Anak' });
              }
            });
          }
          
          // Determine Role specified
          const parsedRole: 'admin' | 'warga' = (roleVal && String(roleVal).trim().toLowerCase() === 'admin') ? 'admin' : 'warga';
          
          // Credentials
          const creds = username && password ? {
            username: String(username).trim(),
            password: String(password).trim(),
            role: parsedRole
          } : undefined;
          
          onAddCitizen({
            name: cleanName,
            nik: cleanNIK,
            phone: cleanPhone,
            address: cleanAddress,
            gender: cleanGender,
            status: 'Aktif',
            familyMembers: famList
          }, creds);
          
          importedCount++;
        });
        
        alert(`Berhasil mengimpor ${importedCount} data warga Kifayah. ${skippedCount > 0 ? `(${skippedCount} dilewati karena NIK/Nama kosong)` : ''}`);
        setSubTab('list');
      } catch (err) {
        console.error(err);
        alert('Gagal mengimpor file XLSX. Pastikan format kolom sesuai dengan template.');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = ''; // Reset file input
  };

  // Submit new citizen
  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Nama lengkap wajib diisi';
    if (!formData.nik.trim()) {
      errors.nik = 'NIK wajib diisi';
    } else if (formData.nik.length !== 16 || isNaN(Number(formData.nik))) {
      errors.nik = 'NIK harus berupa 16 digit angka';
    }
    if (!formData.address.trim()) errors.address = 'Alamat domisili wajib diisi';

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const creds = formData.username.trim() && formData.password.trim() ? {
      username: formData.username.trim(),
      password: formData.password.trim()
    } : undefined;

    onAddCitizen({
      name: formData.name,
      nik: formData.nik,
      phone: formData.phone || '-',
      address: formData.address,
      gender: formData.gender,
      status: formData.status,
      photoUrl: formData.photoUrl || undefined,
      familyMembers: familyMembers
    }, creds);

    // Reset Form
    setFormData({
      name: '',
      nik: '',
      phone: '',
      address: '',
      gender: 'Laki-laki',
      status: 'Aktif',
      photoUrl: '',
      username: '',
      password: ''
    });
    setFamilyMembers([]);
    setFamName('');
    setFamNik('');
    setFamPhone('');
    setFormErrors({});
    setSuccessMsg('Data warga berhasil ditambahkan ke sistem Kifayah!');
    setTimeout(() => {
      setSuccessMsg('');
      setSubTab('list');
    }, 2000);
  };

  // Submit edit
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCitizen) return;

    if (!editingCitizen.name.trim() || !editingCitizen.nik.trim() || !editingCitizen.address.trim()) {
      alert('Mohon lengkapi seluruh field wajib (*)');
      return;
    }

    onUpdateCitizen(editingCitizen);
    setEditingCitizen(null);
  };

  // Dues calculation helper for a selected citizen
  const getDuesInfo = (citizen: Citizen) => {
    const citizenFinances = finances.filter(tx => tx.payerCitizenId === citizen.id && tx.type === 'masuk');

    // 3. Iuran 1 Tahun (Yearly)
    const totalYearlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran 1 Tahun')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const yearlyRate = settings?.rateYearly ?? 500000;
    const isYearlyPaid = citizenFinances.some(tx => tx.category === 'Iuran 1 Tahun') || totalYearlyPaid >= yearlyRate;
    const yearsPaidCount = isYearlyPaid ? Math.max(1, Math.floor(totalYearlyPaid / yearlyRate)) : 0;

    // 1. Iuran bulanan selama 1 tahun (2026)
    const totalMonthlyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Bulanan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const monthlyRate = settings?.rateMonthly ?? 50000;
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

    // 2. Iuran Mingguan
    const totalWeeklyPaid = citizenFinances
      .filter(tx => tx.category === 'Iuran Mingguan')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const weeklyRate = settings?.rateWeekly ?? 10000;
    const weeksPaidCount = isYearlyPaid ? 52 : Math.floor(totalWeeklyPaid / weeklyRate);

    // 4. Iuran Kematian
    const deathDues = deathServices.map(ds => {
      // Check if this citizen is deceased themselves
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
        isPaid: hasPaid,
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

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Title & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Manajemen Data Warga</h1>
          <p className="text-xs text-slate-500 mt-0.5">Kelola seluruh data penduduk yang terintegrasi dengan layanan sosial Kifayah.</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {subTab === 'list' && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 border border-emerald-500/20"
            >
              <Download className="w-3.5 h-3.5" /> Ekspor CSV
            </button>
          )}
          <button 
            onClick={() => setSubTab('list')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              subTab === 'list' 
                ? 'bg-teal-900 text-white shadow-sm' 
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Daftar Warga
          </button>
          <button 
            disabled={userRole === 'warga'}
            onClick={() => setSubTab('add')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              userRole === 'warga'
                ? 'opacity-40 bg-slate-100 border border-slate-205 text-slate-400 cursor-not-allowed'
                : subTab === 'add' 
                  ? 'bg-teal-900 text-white shadow-sm' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer'
            }`}
            title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat mendaftarkan warga baru' : ''}
          >
            <UserPlus className="w-3.5 h-3.5" /> Tambah Warga Baru
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        
        {/* LIST SUBTAB */}
        {subTab === 'list' && (
          <motion.div 
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Filters Row */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
              
              {/* Search Bar */}
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input 
                  type="text" 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari NIK, nama lengkap warga, alamat..."
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all bg-white"
                />
              </div>

              {/* Status Filter */}
              <div className="flex gap-2 w-full md:w-auto overflow-x-auto self-stretch md:self-auto">
                {(['Semua', 'Aktif', 'Non-Aktif'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      statusFilter === tab 
                        ? 'bg-teal-50 text-teal-800 border-2 border-teal-600/30 font-bold' 
                        : 'bg-slate-55 border border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {tab} ({tab === 'Semua' ? citizens.length : citizens.filter(c => c.status === tab).length})
                  </button>
                ))}
              </div>

            </div>

            {/* Mobile Card Layout (Shown only on small screens) */}
            <div className="md:hidden space-y-3">
              {filteredCitizens.length === 0 ? (
                <div className="bg-white rounded-xl p-8 text-center text-slate-400 border border-slate-200">
                  Tidak ada data warga ditemukan yang cocok dengan filter pencarian.
                </div>
              ) : (
                filteredCitizens.map(citizen => {
                  const citizenDues = getDuesInfo(citizen);
                  const curDate = new Date();
                  const curMonthIndex = curDate.getFullYear() === 2026 ? curDate.getMonth() : 5; // index 5 is June
                  const unMonthsCount = citizenDues.isYearlyPaid ? 0 : Math.max(0, (curMonthIndex + 1) - citizenDues.monthsPaidCount);
                  const isCritical = citizen.status === 'Aktif' && unMonthsCount >= 3;

                  return (
                    <div 
                      key={citizen.id} 
                      className={`bg-white rounded-xl p-4 border shadow-xs space-y-3 transition-colors ${
                        isCritical 
                          ? 'border-rose-300 bg-rose-50/25 shadow-xs' 
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 overflow-hidden shrink-0 flex items-center justify-center">
                          {citizen.photoUrl ? (
                            <img src={citizen.photoUrl} alt={citizen.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <span className="font-bold text-teal-700 text-xs">{citizen.name.charAt(0)}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 truncate text-sm flex items-center gap-1">
                            <span>{citizen.name}</span>
                            {isCritical && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>}
                          </p>
                          <p className="text-[10px] text-slate-400">{citizen.gender || 'Laki-laki'}</p>
                        </div>
                        {isCritical ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black shrink-0 bg-rose-100 text-rose-700 border border-rose-300 animate-pulse text-center leading-none" title="Tunggakan ≥ 3 Bulan">
                            🚨 PERINGATAN
                          </span>
                        ) : (
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            citizen.status === 'Aktif' 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                            {citizen.status}
                          </span>
                        )}
                      </div>

                    <div className="text-xs space-y-2 pt-2 border-t border-slate-100 text-slate-600">
                      <div className="flex justify-between">
                        <span className="text-slate-405">NIK:</span>
                        <span className="font-mono font-medium">{citizen.nik}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-405">No. HP:</span>
                        <span className="font-medium text-slate-700">{citizen.phone}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 pt-0.5">
                        <span className="text-slate-410">Alamat Lengkap:</span>
                        <span className="text-slate-500 leading-relaxed">{citizen.address}</span>
                      </div>
                      
                       {/* Family members section in mobile */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-left">
                        <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wide">Rincian Keluarga:</span>
                        {citizen.familyMembers && citizen.familyMembers.length > 0 ? (
                          <button 
                            onClick={() => setViewingFamilyCitizen(citizen)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/60 font-bold transition-all text-[10px] cursor-pointer"
                          >
                            <Users className="w-3 h-3 text-teal-600 shrink-0" />
                            <span>Lihat ({citizen.familyMembers.length})</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">Belum diatur</span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                      <button 
                        onClick={() => {
                          setViewingDuesCitizen(citizen);
                          setSelectedDuesMonth(new Date().getMonth() + 1);
                        }}
                        className="p-1 px-3 rounded-md hover:bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-bold inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3 h-3" /> Cek Iuran
                      </button>
                      {userRole === 'admin' && (
                        <>
                          <button 
                            onClick={() => setEditingCitizen(citizen)}
                            className="p-1 px-3 rounded-md hover:bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 hover:text-teal-700 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button 
                            onClick={() => setConfirmDeleteCitizen(citizen)}
                            className="p-1 px-3 rounded-md hover:bg-rose-50 text-rose-600 border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  );
                })
              )}
            </div>

             {/* Citizens Directory Table Card (Shown only on desktop screens) */}
            <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-6">Identitas Warga</th>
                      <th className="py-3 px-6">NIK</th>
                      <th className="py-3 px-6">Anggota Keluarga (Rincian)</th>
                      <th className="py-3 px-6">No. HP / WhatsApp</th>
                      <th className="py-3 px-6">Alamat Lengkap</th>
                      <th className="py-3 px-6">Status</th>
                      <th className="py-3 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {filteredCitizens.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          Tidak ada data warga ditemukan yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredCitizens.map(citizen => {
                        const citizenDues = getDuesInfo(citizen);
                        const curDate = new Date();
                        const curMonthIndex = curDate.getFullYear() === 2026 ? curDate.getMonth() : 5; // index 5 is June
                        const unMonthsCount = citizenDues.isYearlyPaid ? 0 : Math.max(0, (curMonthIndex + 1) - citizenDues.monthsPaidCount);
                        const isCritical = citizen.status === 'Aktif' && unMonthsCount >= 3;

                        return (
                          <tr 
                            key={citizen.id} 
                            className={`transition-colors ${
                              isCritical 
                                ? 'bg-rose-50/10 hover:bg-rose-50/35 text-rose-950 font-medium' 
                                : 'hover:bg-slate-50/50'
                            }`}
                          >
                            <td className="py-4 px-6 flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 overflow-hidden shrink-0 flex items-center justify-center relative">
                                {citizen.photoUrl ? (
                                  <img src={citizen.photoUrl} alt={citizen.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : (
                                  <span className="font-bold text-teal-700 text-sm">{citizen.name.charAt(0)}</span>
                                )}
                                {isCritical && (
                                  <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-rose-650 border border-white rounded-full flex items-center justify-center animate-pulse shadow-sm">
                                    <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                                  </span>
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900">{citizen.name}</p>
                                <p className="text-[10px] text-slate-400">{citizen.gender || 'Laki-laki'}</p>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-mono font-medium text-slate-600">{citizen.nik}</td>
                             <td className="py-4 px-6">
                              {citizen.familyMembers && citizen.familyMembers.length > 0 ? (
                                <button 
                                  onClick={() => setViewingFamilyCitizen(citizen)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/60 font-bold transition-all text-[11px] active:scale-95 cursor-pointer"
                                  title="Klik untuk rincian keluarga"
                                >
                                  <Users className="w-3.5 h-3.5 text-teal-650 shrink-0" />
                                  <span>{citizen.familyMembers.length} Anggota</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 italic text-[10px]">Belum diatur</span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-slate-600">{citizen.phone}</td>
                            <td className="py-4 px-6 max-w-xs truncate text-slate-500">{citizen.address}</td>
                            <td className="py-4 px-6 font-semibold">
                              {isCritical ? (
                                <span className="px-2.5 py-1 rounded-full text-[9px] font-black shrink-0 bg-rose-100 text-rose-700 border border-rose-300 animate-pulse inline-flex items-center gap-1" title="Tunggakan ≥ 3 Bulan">
                                  ⚠️ PERINGATAN
                                </span>
                              ) : (
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  citizen.status === 'Aktif' 
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}>
                                  {citizen.status}
                                </span>
                              )}
                            </td>
                          <td className="py-4 px-6 text-right space-x-2 shrink-0">
                            <button 
                              onClick={() => {
                                setViewingDuesCitizen(citizen);
                                setSelectedDuesMonth(new Date().getMonth() + 1);
                              }}
                              className="p-1 px-2.5 rounded-md hover:bg-teal-50 text-teal-700 border border-teal-200 font-semibold inline-flex items-center gap-1.5 focus:outline-none"
                            >
                              <Eye className="w-3.5 h-3.5" /> Detail Iuran
                            </button>
                            {userRole === 'admin' && (
                              <>
                                <button 
                                  onClick={() => setEditingCitizen(citizen)}
                                  className="p-1 px-2.5 rounded-md hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold inline-flex items-center gap-1.5 hover:text-teal-700 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" /> Edit
                                </button>
                                <button 
                                  onClick={() => setConfirmDeleteCitizen(citizen)}
                                  className="p-1 px-2.5 rounded-md hover:bg-rose-50 text-rose-600 border border-rose-250 hover:border-rose-100 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" /> Hapus
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* ADD SUBTAB (SLEEK INTERFACE FORM DESIGN) */}
        {subTab === 'add' && (
          <motion.div 
            key="add"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col justify-center items-center"
          >
            {/* Confirmation Banner */}
            <AnimatePresence>
              {successMsg && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="w-full max-w-3xl mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm font-semibold flex items-center gap-3"
                >
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* XLSX Import & Template Section */}
            <div className="w-full max-w-3xl mb-6 bg-gradient-to-r from-teal-50 to-cyan-50 border border-teal-100 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-600/10 flex items-center justify-center text-teal-700 shrink-0">
                  <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="text-left font-sans">
                  <h3 className="text-xs font-black text-teal-950 uppercase tracking-widest">Impor Banyak Warga Sekaligus</h3>
                  <p className="text-[11px] text-teal-850 mt-1 max-w-sm">Hemat waktu dengan mengunduh template Excel kami, isi seluruh data warga, nama bapak/ibu kandung, istri, anak, dan kredensial login, lalu unggah kembali.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto mt-2 sm:mt-0">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-black bg-white hover:bg-slate-50 text-teal-800 border border-teal-200/60 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                >
                  Unduh Template XLSX
                </button>
                <label className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-black bg-teal-700 hover:bg-teal-800 text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 shadow-sm">
                  <span>Unggah File XLSX</span>
                  <input
                    type="file"
                    accept=".xlsx, .xls"
                    onChange={handleImportXLSX}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <form onSubmit={handleSubmitNew} className="w-full max-w-3xl bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {/* Form Header */}
              <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50">
                <h2 className="text-xl font-bold text-slate-800">Tambah Data Warga</h2>
                <p className="text-sm text-slate-500 mt-1">Silakan lengkapi formulir di bawah ini untuk mendaftarkan data warga baru ke sistem Kifayah.</p>
              </div>

              {/* Form Body */}
              <div className="p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
                {/* Left Column: Photo Upload */}
                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-3">Foto Warga</label>
                  
                  {/* File Upload Box */}
                  <div 
                    className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center bg-slate-50 relative h-[180px] overflow-hidden group mb-3 shadow-2xs"
                  >
                    {formData.photoUrl ? (
                      <div className="absolute inset-0 w-full h-full">
                        <img src={formData.photoUrl} alt="Preview Upload" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(prev => ({ ...prev, photoUrl: '' }));
                          }}
                          className="absolute top-2 right-2 bg-slate-850 hover:bg-slate-900 bg-opacity-70 p-1.5 rounded-full text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center mb-2">
                          <ImageIcon className="w-6 h-6 text-slate-400 group-hover:text-teal-500 transition-colors" />
                        </div>
                        <p className="text-xs text-slate-650 text-center font-bold">Belum Ada Foto</p>
                        <p className="text-[10px] text-slate-400 text-center mt-1">Silakan pilih opsi di bawah</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-center mb-1">
                    <button 
                      type="button"
                      onClick={triggerFileSelect}
                      className="px-2.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 active:bg-slate-100 rounded-xl text-[10.5px] font-black text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-slate-500" /> Pilih Berkas
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        setShowCamera(true);
                        startCamera(true);
                      }}
                      className="px-2.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 active:bg-slate-100 rounded-xl text-[10.5px] font-black text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                    >
                      <Camera className="w-3.5 h-3.5 text-slate-500" /> Ambil Foto
                    </button>
                  </div>
                  
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef}
                    onChange={handlePhotoUploadSim}
                    className="hidden" 
                  />
                </div>

                {/* Right Column: Text Inputs */}
                <div className="md:col-span-8 space-y-5">
                  
                  {/* Nama */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nama Lengkap <span className="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      value={formData.name}
                      onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                      onFocus={() => setFormErrors(p => ({ ...p, name: '' }))}
                      className={`w-full px-4 py-2.5 rounded-lg border ${
                        formErrors.name ? 'border-red-500 focus:ring-red-500/10' : 'border-slate-200 focus:ring-teal-500/20 focus:border-teal-500'
                      } bg-white focus:outline-none focus:ring-2 transition-all text-sm`} 
                      placeholder="Contoh: Ahmad Subarjo" 
                    />
                    {formErrors.name && <p className="text-red-500 text-[11px] mt-1 font-semibold">{formErrors.name}</p>}
                  </div>

                  {/* NIK and HP */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">NIK (16 Digit) <span className="text-red-500">*</span></label>
                      <input 
                        type="text" 
                        maxLength={16}
                        value={formData.nik}
                        onChange={(e) => setFormData(p => ({ ...p, nik: e.target.value }))}
                        onFocus={() => setFormErrors(p => ({ ...p, nik: '' }))}
                        className={`w-full px-4 py-2.5 rounded-lg border ${
                          formErrors.nik ? 'border-red-500 focus:ring-red-500/10' : 'border-slate-200 focus:ring-teal-500/20 focus:border-teal-500'
                        } bg-white focus:outline-none focus:ring-2 transition-all text-sm`} 
                        placeholder="3201xxxxxxxxxxxx" 
                      />
                      {formErrors.nik && <p className="text-red-500 text-[11px] mt-1 font-semibold">{formErrors.nik}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nomor HP / WhatsApp</label>
                      <input 
                        type="tel" 
                        value={formData.phone}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm" 
                        placeholder="+62 8123456789" 
                      />
                    </div>
                  </div>

                  {/* Gender and Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Jenis Kelamin</label>
                      <select 
                        value={formData.gender}
                        onChange={(e) => setFormData(p => ({ ...p, gender: e.target.value as 'Laki-laki' | 'Perempuan' }))}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Status Keanggotaan</label>
                      <select 
                        value={formData.status}
                        onChange={(e) => setFormData(p => ({ ...p, status: e.target.value as 'Aktif' | 'Non-Aktif' }))}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Non-Aktif">Non-Aktif</option>
                      </select>
                    </div>
                  </div>

                  {/* Alamat */}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Alamat Domisili <span className="text-red-500">*</span></label>
                    <textarea 
                      value={formData.address}
                      onChange={(e) => setFormData(p => ({ ...p, address: e.target.value }))}
                      onFocus={() => setFormErrors(p => ({ ...p, address: '' }))}
                      className={`w-full px-4 py-2.5 rounded-lg border ${
                        formErrors.address ? 'border-red-500 focus:ring-red-500/10' : 'border-slate-200 focus:ring-teal-500/20 focus:border-teal-500'
                      } bg-white focus:outline-none focus:ring-2 transition-all text-sm resize-none h-24`} 
                      placeholder="Alamat Lengkap"
                    />
                    {formErrors.address && <p className="text-red-500 text-[11px] mt-1 font-semibold">{formErrors.address}</p>}
                  </div>

                  {/* Kredensial Login (Opsional) */}
                  <div className="border-t border-slate-100 pt-5 space-y-4">
                    <div className="flex items-center gap-1.5 text-teal-800 font-bold text-sm">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                      <span>Kredensial Akses Login Warga/Anggota (Opsional)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-teal-50/25 p-4 rounded-xl border border-teal-100/50">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Username Login</label>
                        <input 
                          type="text" 
                          value={formData.username}
                          onChange={(e) => setFormData(p => ({ ...p, username: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm" 
                          placeholder="Contoh: ahmad123" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Password / Kata Sandi</label>
                        <input 
                          type="text" 
                          value={formData.password}
                          onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all text-sm" 
                          placeholder="Kata sandi unik" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Anggota Keluarga Section */}
                  <div className="border-t border-slate-100 pt-5 space-y-4">
                    <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
                      <Users className="w-4 h-4 text-teal-600" />
                      <span>Rincian Anggota Keluarga (Bapak/Ibu Kandung, Mertua, Istri, Anak)</span>
                    </div>

                    <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Hubungan</label>
                          <select
                            value={famRelation}
                            onChange={(e) => setFamRelation(e.target.value as FamilyMember['relationship'])}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs font-semibold"
                          >
                            <option value="Bapak Kandung">Bapak Kandung</option>
                            <option value="Ibu Kandung">Ibu Kandung</option>
                            <option value="Bapak Mertua">Bapak Mertua</option>
                            <option value="Ibu Mertua">Ibu Mertua</option>
                            <option value="Istri">Istri</option>
                            <option value="Suami">Suami</option>
                            <option value="Anak">Anak</option>
                            <option value="Lainnya">Lainnya</option>
                          </select>
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Lengkap</label>
                          <input
                            type="text"
                            value={famName}
                            onChange={(e) => setFamName(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs"
                            placeholder="Contoh: Aminah"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">NIK (Opsional)</label>
                          <input
                            type="text"
                            maxLength={16}
                            value={famNik}
                            onChange={(e) => setFamNik(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 text-xs font-mono"
                            placeholder="NIK 16 digit"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!famName.trim()) return;
                              setFamilyMembers(prev => [
                                ...prev,
                                { name: famName, relationship: famRelation, nik: famNik || undefined }
                              ]);
                              setFamName('');
                              setFamNik('');
                            }}
                            className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 shadow-sm transition-all active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" /> Tambah
                          </button>
                        </div>
                      </div>

                      {/* Display added family members table/list */}
                      {familyMembers.length > 0 ? (
                        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white divide-y divide-slate-100">
                          {familyMembers.map((fam, idx) => (
                            <div key={idx} className="p-2.5 px-3 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  fam.relationship === 'Istri' || fam.relationship === 'Suami'
                                    ? 'bg-rose-50 text-rose-700 border-rose-100'
                                    : fam.relationship === 'Anak'
                                      ? 'bg-sky-50 text-sky-700 border-sky-100'
                                      : 'bg-purple-50 text-purple-700 border-purple-100'
                                }`}>
                                  {fam.relationship}
                                </span>
                                <span className="font-bold text-slate-800">{fam.name}</span>
                                {fam.nik && <span className="text-[10px] font-mono text-slate-400 font-medium">(NIK: {fam.nik})</span>}
                              </div>
                              <button
                                type="button"
                                onClick={() => setFamilyMembers(prev => prev.filter((_, i) => i !== idx))}
                                className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic text-center py-1">Belum ada rincian anggota keluarga ditambahkan.</p>
                      )}
                    </div>
                  </div>

                </div>
              </div>

              {/* Form Footer */}
              <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <p className="text-xs text-slate-400 font-medium"><span className="text-red-500">*</span> Wajib diisi</p>
                <div className="flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => {
                      setFormData({
                        name: '',
                        nik: '',
                        phone: '',
                        address: '',
                        gender: 'Laki-laki',
                        status: 'Aktif',
                        photoUrl: ''
                      });
                      setFormErrors({});
                      setSubTab('list');
                    }}
                    className="px-6 py-2.5 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit"
                    className="px-8 py-2.5 rounded-lg text-sm font-bold bg-teal-600 text-white shadow-lg shadow-teal-600/20 hover:bg-teal-700 transition-all active:scale-95"
                  >
                    Simpan Data
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Stats / Helper under the form */}
            <div className="mt-8 flex gap-6">
              <div className="flex items-center gap-2 text-slate-400">
                <CheckCircle className="w-4 h-4 text-slate-400" />
                <span className="text-xs">Data terenkripsi secara aman</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Info className="w-4 h-4 text-slate-400" />
                <span className="text-xs">Sesuai standar operasional Kifayah v2.1</span>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* EDIT MODAL DIALOG */}
      <AnimatePresence>
        {editingCitizen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl border border-slate-250 overflow-hidden my-8"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800">Edit Data Warga</h2>
                <button 
                  onClick={() => setEditingCitizen(null)}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Column: Photo Upload */}
                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5">Foto Warga</label>
                    
                    {/* File Upload Box */}
                    <div 
                      className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center bg-slate-50 relative h-[180px] overflow-hidden group mb-3 shadow-2xs"
                    >
                      {editingCitizen.photoUrl ? (
                        <div className="absolute inset-0 w-full h-full">
                          <img src={editingCitizen.photoUrl} alt="Preview Upload" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCitizen(prev => prev ? ({ ...prev, photoUrl: '' }) : null);
                            }}
                            className="absolute top-2 right-2 bg-slate-850 hover:bg-slate-900 bg-opacity-70 p-1.5 rounded-full text-white cursor-pointer select-none"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center mb-2">
                            <ImageIcon className="w-6 h-6 text-slate-400 group-hover:text-teal-500 transition-colors" />
                          </div>
                          <p className="text-xs text-slate-650 text-center font-bold">Belum Ada Foto</p>
                          <p className="text-[10px] text-slate-400 text-center mt-1">Silakan pilih opsi di bawah</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 text-center mb-1">
                      <button 
                        type="button"
                        onClick={triggerEditFileSelect}
                        className="px-2.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 active:bg-slate-100 rounded-xl text-[10.5px] font-black text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-slate-500" /> Pilih Berkas
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setCameraTarget('edit');
                          setShowCamera(true);
                          startCamera(true);
                        }}
                        className="px-2.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 active:bg-slate-100 rounded-xl text-[10.5px] font-black text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      >
                        <Camera className="w-3.5 h-3.5 text-slate-500" /> Ambil Foto
                      </button>
                    </div>
                    
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={editFileInputRef}
                      onChange={handleEditPhotoUploadSim}
                      className="hidden"
                    />
                  </div>

                  {/* Right Column: Text inputs */}
                  <div className="md:col-span-8 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">Nama Lengkap *</label>
                      <input 
                        type="text" 
                        value={editingCitizen.name}
                        onChange={(e) => setEditingCitizen(p => p ? ({ ...p, name: e.target.value }) : null)}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-sans font-semibold text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">NIK (16 Digit) *</label>
                        <input 
                          type="text" 
                          maxLength={16}
                          value={editingCitizen.nik}
                          onChange={(e) => setEditingCitizen(p => p ? ({ ...p, nik: e.target.value }) : null)}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-mono font-bold text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">No. HP / WhatsApp</label>
                        <input 
                          type="text" 
                          value={editingCitizen.phone}
                          onChange={(e) => setEditingCitizen(p => p ? ({ ...p, phone: e.target.value }) : null)}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-sans font-semibold text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">Jenis Kelamin</label>
                        <select 
                          value={editingCitizen.gender || 'Laki-laki'}
                          onChange={(e) => setEditingCitizen(p => p ? ({ ...p, gender: e.target.value as 'Laki-laki' | 'Perempuan' }) : null)}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 font-sans font-semibold text-slate-800"
                        >
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">Status</label>
                        <select 
                          value={editingCitizen.status}
                          onChange={(e) => setEditingCitizen(p => p ? ({ ...p, status: e.target.value as 'Aktif' | 'Non-Aktif' }) : null)}
                          className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-sans font-semibold text-slate-800"
                        >
                          <option value="Aktif">Aktif</option>
                          <option value="Non-Aktif">Non-Aktif</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-sans">Alamat Domisili *</label>
                      <textarea 
                        value={editingCitizen.address}
                        onChange={(e) => setEditingCitizen(p => p ? ({ ...p, address: e.target.value }) : null)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none h-20 focus:outline-none focus:ring-2 font-sans font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                </div>

                {/* Edit Family Members Section */}
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex items-center gap-2 text-teal-800 font-bold text-xs uppercase tracking-wider">
                    <Users className="w-3.5 h-3.5 text-teal-600" />
                    <span>Rincian Anggota Keluarga (Bapak/Ibu Kandung, Mertua, Istri, Anak)</span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 space-y-2 text-left">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Hubungan</label>
                        <select
                          value={editFamRelation}
                          onChange={(e) => setEditFamRelation(e.target.value as FamilyMember['relationship'])}
                          className="w-full px-2 py-1.5 rounded bg-white border border-slate-200 text-xs font-semibold"
                        >
                          <option value="Bapak Kandung">Bapak Kandung</option>
                          <option value="Ibu Kandung">Ibu Kandung</option>
                          <option value="Bapak Mertua">Bapak Mertua</option>
                          <option value="Ibu Mertua">Ibu Mertua</option>
                          <option value="Istri">Istri</option>
                          <option value="Suami">Suami</option>
                          <option value="Anak">Anak</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Nama Lengkap</label>
                        <input
                          type="text"
                          value={editFamName}
                          onChange={(e) => setEditFamName(e.target.value)}
                          className="w-full px-2 py-1.5 rounded bg-white border border-slate-200 text-xs"
                          placeholder="Nama"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">NIK (Ops.)</label>
                        <input
                          type="text"
                          maxLength={16}
                          value={editFamNik}
                          onChange={(e) => setEditFamNik(e.target.value)}
                          className="w-full px-2 py-1.5 rounded bg-white border border-slate-200 text-xs font-mono"
                          placeholder="NIK"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!editFamName.trim()) return;
                            setEditingCitizen(prev => {
                              if (!prev) return null;
                              const current = prev.familyMembers || [];
                              return {
                                ...prev,
                                familyMembers: [...current, { name: editFamName, relationship: editFamRelation, nik: editFamNik || undefined }]
                              };
                            });
                            setEditFamName('');
                            setEditFamNik('');
                          }}
                          className="w-full py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold inline-flex items-center justify-center gap-1 active:scale-95 transition-transform"
                        >
                          <Plus className="w-3 h-3" /> Tambah
                        </button>
                      </div>
                    </div>

                    {/* Display current editing family members list */}
                    {editingCitizen.familyMembers && editingCitizen.familyMembers.length > 0 ? (
                      <div className="border border-slate-200 rounded divide-y divide-slate-100 bg-white max-h-[140px] overflow-y-auto">
                        {editingCitizen.familyMembers.map((fam, idx) => (
                          <div key={idx} className="p-2 px-3 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${
                                fam.relationship === 'Istri' || fam.relationship === 'Suami'
                                  ? 'bg-rose-50 text-rose-700 border-rose-100'
                                  : fam.relationship === 'Anak'
                                    ? 'bg-sky-50 text-sky-700 border-sky-100'
                                    : 'bg-purple-50 text-purple-700 border-purple-100'
                              }`}>
                                {fam.relationship}
                              </span>
                              <span className="font-semibold text-slate-700">{fam.name}</span>
                              {fam.nik && <span className="text-[9px] font-mono text-slate-400 font-medium ml-1">(NIK: {fam.nik})</span>}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCitizen(prev => {
                                  if (!prev) return null;
                                  const current = prev.familyMembers || [];
                                  return {
                                    ...prev,
                                    familyMembers: current.filter((_, i) => i !== idx)
                                  };
                                });
                              }}
                              className="text-red-500 hover:text-red-700 p-0.5 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic text-center py-1 bg-white border border-slate-150 rounded">Belum ada rincian anggota keluarga ditambahkan.</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setEditingCitizen(null)}
                    className="px-5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-650 rounded-lg text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit" 
                    className="px-6 py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 shadow-md shadow-teal-500/10"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CITIZEN DUES DETAIL MODAL */}
      <AnimatePresence>
        {viewingDuesCitizen && (() => {
          const info = getDuesInfo(viewingDuesCitizen);
          return (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-250 overflow-hidden flex flex-col max-h-[90vh]"
              >
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 overflow-hidden flex items-center justify-center shrink-0">
                      {viewingDuesCitizen.photoUrl ? (
                        <img src={viewingDuesCitizen.photoUrl} alt={viewingDuesCitizen.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="font-bold text-teal-700 text-sm">{viewingDuesCitizen.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="text-left">
                      <h2 className="text-sm sm:text-base font-bold text-slate-800">{viewingDuesCitizen.name}</h2>
                      <p className="text-[10px] text-slate-500 font-mono">NIK: {viewingDuesCitizen.nik} | Status: {viewingDuesCitizen.status}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setViewingDuesCitizen(null);
                      setSelectedDuesMonth(null);
                    }}
                    className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Scrollable Body */}
                <div className="p-6 space-y-6 overflow-y-auto text-left">
                  
                  {/* Part 1: Iuran Bulanan 1 Tahun */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-teal-600" /> Iuran Bulanan 1 Tahun (2026)
                      </h3>
                      <span className="text-[10px] sm:text-[11px] font-bold text-teal-850 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-100 w-fit">
                        {info.isYearlyPaid ? (
                          `Lunas via Paket 1 Thn (${formatCurrency(info.totalYearlyPaid)})`
                        ) : (
                          `Lunas: ${info.monthsPaidCount} / 12 Bulan (${formatCurrency(info.totalMonthlyPaid)})`
                        )}
                      </span>
                    </div>
                    
                    {/* 4x3 Grid for Months */}
                    <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {info.monthlyDues.map((m) => {
                        const isSelected = selectedDuesMonth === m.order;
                        return (
                          <div 
                            key={m.month}
                            onClick={() => setSelectedDuesMonth(m.order)}
                            className={`p-2.5 rounded-xl border text-center transition-all flex flex-col justify-between h-[72px] shadow-xs cursor-pointer select-none ring-offset-2 hover:scale-[1.03] duration-150 ${
                              isSelected 
                                ? 'ring-2 ring-teal-500 border-teal-500 bg-teal-50/20 font-bold' 
                                : m.isPaid 
                                  ? 'bg-emerald-50/60 border-emerald-250 text-emerald-800 hover:bg-emerald-50' 
                                  : 'bg-slate-50/50 border-slate-200 text-slate-500 hover:bg-slate-100/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold text-slate-400">#0{m.order}</span>
                              {m.isPaid ? (
                                <span className={`rounded-full p-0.5 ${isSelected ? 'bg-teal-600 text-white' : 'bg-emerald-600 text-white'}`}>
                                  <Check className="w-2 h-2 stroke-[4.5px]" />
                                </span>
                              ) : (
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                              )}
                            </div>
                            <div>
                              <p className="text-[11px] font-extrabold leading-none">{m.month}</p>
                              <p className="text-[9px] opacity-75 mt-1 font-semibold">{formatCurrency(settings?.rateMonthly ?? 50000)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Interactive Month-specific Dues breakdown */}
                    {selectedDuesMonth && (() => {
                      const INDONESIAN_MONTHS = [
                        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
                      ];
                      const selectedMonthName = INDONESIAN_MONTHS[selectedDuesMonth - 1];
                      const isMonthPaid = selectedDuesMonth <= info.monthsPaidCount;
                      const isCoveredByYearly = info.yearsPaidCount >= 1;
                      const hasPaidAnyContribution = isMonthPaid || isCoveredByYearly;

                      // Filter death services occurred in this selected month
                      const monthDeathDues = info.deathDues.filter((due) => {
                        const dateParts = due.date.split('-');
                        if (dateParts.length >= 2) {
                          const year = parseInt(dateParts[0]);
                          const month = parseInt(dateParts[1]);
                          return year === 2026 && month === selectedDuesMonth;
                        }
                        return false;
                      });

                      return (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-3 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                            <h4 className="text-[11px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                              Rincian Kewajiban Bulan: <span className="text-teal-850 font-black">{selectedMonthName} 2026</span>
                            </h4>
                            <span className="text-[10px] font-semibold text-slate-400 font-mono">
                              Klik bulan lain untuk beralih
                            </span>
                          </div>

                          <div className="space-y-2 text-xs">
                            {/* Row 1: Iuran Bulanan */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 bg-white rounded-lg border border-slate-150">
                              <div className="flex items-center gap-2">
                                <CheckCircle className={`w-4 h-4 shrink-0 ${hasPaidAnyContribution ? 'text-emerald-500' : 'text-slate-400'}`} />
                                <div className="text-left">
                                  <p className="font-bold text-slate-800 leading-tight">1. Iuran Bulanan Wajib</p>
                                  <p className="text-[9px] text-slate-400">Dasar pelayanan rukun kematian / iuran kels</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 font-semibold text-[11px]">
                                <span className="font-mono text-slate-600">{formatCurrency(settings?.rateMonthly ?? 50000)}</span>
                                {isCoveredByYearly ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[9px] border border-emerald-250 animate-pulse">
                                    Lunas via Paket 1 Thn
                                  </span>
                                ) : isMonthPaid ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[9px] border border-emerald-200">
                                    Lunas
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[9px] border border-rose-200">
                                    Belum Terbayar
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Row 2: Iuran Mingguan */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2 bg-white rounded-lg border border-slate-150">
                              <div className="flex items-center gap-2">
                                <Wallet className="w-4 h-4 text-teal-600 shrink-0" />
                                <div className="text-left">
                                  <p className="font-bold text-slate-800 leading-tight">2. Simulasi Iuran Mingguan</p>
                                  <p className="text-[9px] text-slate-400">Akumulasi tarif: {formatCurrency(settings?.rateWeekly ?? 10000)}/mgg</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 self-start sm:self-auto shrink-0 font-semibold text-[11px] text-left sm:text-right">
                                <div>
                                  <p className="font-bold text-slate-700 font-mono text-[11px]">
                                    {formatCurrency((settings?.rateWeekly ?? 10000) * 4)} <span className="text-[9px] font-normal text-slate-450 font-sans">(Est. 4 Minggu)</span>
                                  </p>
                                  <span className="text-[9px] text-teal-800 font-bold bg-teal-50/70 border border-teal-100 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                                    {isCoveredByYearly ? 'Status: Lunas 52 Minggu' : `Total bayar warga: ${info.weeksPaidCount} mgg (${formatCurrency(info.totalWeeklyPaid)})`}
                                  </span>
                                </div>
                                {isCoveredByYearly && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold text-[9px] border border-emerald-250 shrink-0">
                                    Lunas via Paket 1 Thn
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Row 3: Sumbangan Kematian */}
                            <div className="p-2 bg-white rounded-lg border border-slate-150 space-y-2">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                <div className="flex items-center gap-2">
                                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                                  <div className="text-left">
                                    <p className="font-bold text-slate-800 leading-tight">3. Sumbangan Wajib Solidaritas Kematian</p>
                                    <p className="text-[9px] text-slate-400">Uang duka wajib atas meninggalnya warga di bulan ini</p>
                                  </div>
                                </div>
                                <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded">
                                  Duka: {monthDeathDues.length} Peristiwa
                                </span>
                              </div>

                              {monthDeathDues.length === 0 ? (
                                <p className="text-[10px] text-slate-400 italic text-center py-1">
                                  Nihil. Tidak ada berita duka/warga wafat tercatat di bulan {selectedMonthName}.
                                </p>
                              ) : (
                                <div className="space-y-1.5 pl-2 border-l-2 border-amber-350">
                                  {monthDeathDues.map((due) => (
                                    <div key={due.id} className="flex items-center justify-between text-[11px]">
                                      <span className="text-slate-600 font-bold">Alm/Almh. {due.deceasedName} ({formatIndonesianDate(due.date)})</span>
                                      <div className="flex items-center gap-2 font-mono shrink-0">
                                        <span className="text-slate-500 text-[10px]">{formatCurrency(due.amount)}</span>
                                        {due.isSelfDeceased ? (
                                          <span className="px-1.5 py-0.2 bg-slate-100 text-slate-500 rounded text-[9px] font-bold border">Bebas</span>
                                        ) : due.isPaid ? (
                                          <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded text-[9px] font-bold border border-emerald-100">Lunas</span>
                                        ) : (
                                          <span className="px-1.5 py-0.2 bg-rose-50 text-rose-700 rounded text-[9px] font-bold border border-rose-100 animate-pulse">Belum Bayar</span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                          </div>
                        </motion.div>
                      );
                    })()}

                  </div>

                  {/* Part 2: Iuran Mingguan & Iuran Tahunan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    {/* Iuran Mingguan Card */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                      <h4 className="text-xs font-bold text-slate-750 flex items-center gap-1.5 uppercase tracking-wide">
                        <Wallet className="w-3.5 h-3.5 text-teal-600" /> Iuran Mingguan
                      </h4>
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2">
                          <p className="text-base font-extrabold text-slate-900">
                            {formatCurrency(info.totalWeeklyPaid)}
                          </p>
                          <p className="text-[11px] text-teal-700 font-extrabold">
                            ({info.isYearlyPaid ? 'Lunas 1 Thn' : `${info.weeksPaidCount} Minggu`})
                          </p>
                        </div>
                        {info.isYearlyPaid && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">
                            Paket Lunas
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal">
                        Tarif mingguan warga terdaftar sebesar <span className="font-semibold">{formatCurrency(settings?.rateWeekly ?? 10000)}/minggu</span>.
                      </p>
                    </div>

                    {/* Iuran Tahunan Card */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                      <h4 className="text-xs font-bold text-slate-750 flex items-center gap-1.5 uppercase tracking-wide">
                        <CheckCircle className="w-3.5 h-3.5 text-teal-600" /> Paket Iuran 1 Tahun
                      </h4>
                      <div className="flex items-baseline gap-2">
                        <p className="text-base font-extrabold text-slate-900">
                          {formatCurrency(info.totalYearlyPaid)}
                        </p>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                          info.yearsPaidCount >= 1 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {info.yearsPaidCount >= 1 ? 'Sudah Paket 1 Tahun' : 'Belum Berpaket'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-normal">
                        Nominal iuran alternatif paket 1 tahun sekaligus senilai <span className="font-semibold">{formatCurrency(settings?.rateYearly ?? 500000)}</span>.
                      </p>
                    </div>

                  </div>

                  {/* Part 3: Iuran Kematian (Solidaritas) */}
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-teal-600" /> Iuran Kematian Warga (Sumbangan Wajib)
                    </h3>
                    
                    {info.deathDues.length === 0 ? (
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center text-xs text-slate-400">
                        Belum ada data kematian tercatat dalam sistem rukun Kifayah.
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs text-slate-705 bg-white">
                        {info.deathDues.map((due) => (
                           <div key={due.id} className="p-3 flex items-center justify-between hover:bg-slate-50/50">
                             <div>
                               <p className="font-bold text-slate-800">Alm/Almh. {due.deceasedName}</p>
                               <p className="text-[10px] text-slate-400">Tanggal Wafat: {formatIndonesianDate(due.date)}</p>
                             </div>
                             
                             <div className="flex items-center gap-2 shrink-0">
                               <span className="text-[11px] font-semibold text-slate-400 mr-1">{formatCurrency(due.amount)}</span>
                               {due.isSelfDeceased ? (
                                 <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 font-bold text-[9px]">
                                   Wafat (Bebas Iuran)
                                 </span>
                               ) : due.isPaid ? (
                                 <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-255 font-bold text-[10px] inline-flex items-center gap-0.5">
                                   <Check className="w-3 h-3 stroke-[3px]" /> Lunas
                                 </span>
                               ) : (
                                 <span className="px-2.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10px]">
                                   Belum Bayar
                                 </span>
                               )}
                             </div>
                           </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Part 4: Anggota Keluarga Terdaftar */}
                  <div className="space-y-3 pt-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Users className="w-4 h-4 text-teal-600" /> Rincian Anggota Keluarga Terdaftar ({viewingDuesCitizen.familyMembers?.length || 0})
                    </h3>
                    
                    {!viewingDuesCitizen.familyMembers || viewingDuesCitizen.familyMembers.length === 0 ? (
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center text-xs text-slate-400">
                        Belum ada data anggota keluarga (bapak/ibu kandung, bapak/ibu mertua, istri, anak) yang terdaftar untuk warga ini.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {viewingDuesCitizen.familyMembers.map((fam, idx) => (
                          <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs flex items-center justify-between">
                            <div className="space-y-1">
                              <p className="font-bold text-slate-800 text-xs">{fam.name}</p>
                              {fam.nik && <p className="text-[10px] text-slate-400 font-mono">NIK: {fam.nik}</p>}
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              fam.relationship === 'Istri' || fam.relationship === 'Suami'
                                ? 'bg-rose-50 text-rose-700 border-rose-100'
                                : fam.relationship === 'Anak'
                                  ? 'bg-sky-50 text-sky-700 border-sky-100'
                                  : 'bg-purple-50 text-purple-700 border-purple-100'
                            }`}>
                              {fam.relationship}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

                 {/* Modal Footer */}
                <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <p className="text-[10px] text-slate-400 leading-relaxed text-center sm:text-left max-w-sm">
                    * Info iuran berdasarkan pencocokan data riwayat **Keuangan**. Untuk merubah status iuran, harap masukan transaksi pembayaran baru di menu panel **Keuangan**.
                  </p>
                  <button 
                    onClick={() => {
                      setViewingDuesCitizen(null);
                      setSelectedDuesMonth(null);
                    }}
                    className="px-5 py-2.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold shadow-xs transition-colors shrink-0"
                  >
                    Tutup Detail
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* CITIZEN FAMILY DETAILS MODAL */}
      <AnimatePresence>
        {viewingFamilyCitizen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* Modal Header */}
              <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-teal-600" />
                  <h2 className="text-sm sm:text-base font-bold text-slate-800">Rincian Anggota Keluarga</h2>
                </div>
                <button 
                  onClick={() => setViewingFamilyCitizen(null)}
                  className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal scroll contents */}
              <div className="p-6 space-y-4 overflow-y-auto text-left">
                <div className="py-2.5 px-3.5 bg-teal-50/50 border border-teal-100 rounded-xl space-y-1">
                  <p className="text-[10px] uppercase font-bold text-teal-800 tracking-wider">Warga Utama / Penanggung Jawab</p>
                  <p className="font-extrabold text-slate-905 text-sm">{viewingFamilyCitizen.name}</p>
                  <p className="text-[10px] font-mono text-slate-450">NIK: {viewingFamilyCitizen.nik} | No. HP: {viewingFamilyCitizen.phone || '-'}</p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Daftar Anggota Keluarga ({viewingFamilyCitizen.familyMembers?.length || 0})</h3>
                  
                  {!viewingFamilyCitizen.familyMembers || viewingFamilyCitizen.familyMembers.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center text-xs text-slate-400">
                      Belum ada data rincian anggota keluarga yang dimasukkan untuk warga ini.
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
                      {viewingFamilyCitizen.familyMembers.map((fam, idx) => (
                        <div key={idx} className="p-3 hover:bg-slate-50/30 flex items-center justify-between text-xs transition-colors">
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-800">{fam.name}</p>
                            {fam.nik && <p className="text-[10px] text-slate-400 font-mono">NIK: {fam.nik}</p>}
                          </div>
                          
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                            fam.relationship === 'Istri' || fam.relationship === 'Suami'
                              ? 'bg-rose-50 text-rose-700 border-rose-100'
                              : fam.relationship === 'Anak'
                                ? 'bg-sky-50 text-sky-700 border-sky-100'
                                : 'bg-purple-50 text-purple-700 border-purple-100'
                          }`}>
                            {fam.relationship}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setViewingFamilyCitizen(null)}
                  className="px-4.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm"
                >
                  Tutup Rincian
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Citizen Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteCitizen && (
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
              <h3 className="text-base font-extrabold text-slate-800 mb-2">Hapus Data Warga?</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Apakah Anda yakin ingin menghapus warga <span className="font-bold text-slate-700">"{confirmDeleteCitizen.name}"</span>? Seluruh data yang berkaitan dengan warga ini akan terpengaruh.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCitizen(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCitizen(confirmDeleteCitizen.id);
                    setConfirmDeleteCitizen(null);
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

      {/* CAMERA capture MODAL */}
      <AnimatePresence>
        {showCamera && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 z-55">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden text-left"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-700 flex items-center justify-center">
                    <Camera className="w-5 h-5 text-teal-600 animate-pulse" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-800">Ambil Foto Warga</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Kamera Perangkat</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={stopCamera}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                {/* Camera Feed Screen */}
                <div className="relative bg-slate-950 rounded-xl overflow-hidden aspect-[4/3] flex items-center justify-center border border-slate-800">
                  {cameraError ? (
                    <div className="p-6 text-center text-red-400 flex flex-col items-center justify-center space-y-2">
                      <AlertTriangle className="w-8 h-8" />
                      <p className="text-xs font-bold leading-normal">{cameraError}</p>
                    </div>
                  ) : (
                    <>
                      <video 
                        ref={videoRef}
                        autoPlay 
                        playsInline
                        muted
                        className={`w-full h-full object-cover ${isFrontCamera ? 'scale-x-[-1]' : ''}`}
                      />
                      <div className="absolute top-3 left-3 bg-slate-950/60 backdrop-blur-xs px-2.5 py-1 rounded-md border border-white/10 text-[9px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Kamera Aktif
                      </div>
                    </>
                  )}
                </div>

                {/* Camera controls */}
                {!cameraError && (
                  <div className="flex flex-col gap-3">
                    {/* Device Selector */}
                    {cameraDevices.length > 1 && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Pilih Kamera</label>
                        <select 
                          value={selectedCameraId}
                          onChange={(e) => handleCameraChange(e.target.value)}
                          className="w-full text-xs font-bold text-slate-700 p-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                        >
                          {cameraDevices.map((device, index) => (
                            <option key={device.deviceId} value={device.deviceId}>
                              📸 {device.label || `Kamera ${index + 1}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Camera Action buttons */}
                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={toggleCameraFacing}
                        className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-200/50"
                      >
                        <FlipHorizontal className="w-4 h-4 text-slate-600" /> Balik Arah
                      </button>
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="flex-1 py-3 bg-teal-650 hover:bg-teal-700 active:bg-teal-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer border border-teal-550"
                      >
                        <Video className="w-4 h-4" /> Ambil Foto
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
};
