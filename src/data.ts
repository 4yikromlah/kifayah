import { Citizen, DeathService, InventoryItem, FinancialTransaction, Announcement } from './types';

export const INITIAL_CITIZENS: Citizen[] = [
  {
    id: 'citizen-1',
    name: 'Ahmad Subarjo',
    nik: '3201021204780001',
    phone: '+62 8123456789',
    address: 'Jl. Melati No. 45, RT 03/RW 04, Kelurahan Mekarjaya, Cimanggis, Depok',
    status: 'Aktif',
    gender: 'Laki-laki',
    createdAt: '2026-01-15',
    familyMembers: [
      { name: 'Kusmiati Subarjo', relationship: 'Istri', nik: '3201026508820005', phone: '+62 8122223334' },
      { name: 'Gilang Subarjo', relationship: 'Anak', nik: '3201020409120008' }
    ]
  },
  {
    id: 'citizen-2',
    name: 'Siti Aminah',
    nik: '3201025508820003',
    phone: '+62 85698765432',
    address: 'Jl. Mawar No. 12, RT 01/RW 04, Kelurahan Mekarjaya, Cimanggis, Depok',
    status: 'Aktif',
    gender: 'Perempuan',
    createdAt: '2026-02-10'
  },
  {
    id: 'citizen-3',
    name: 'Budi Santoso',
    nik: '3201022109650002',
    phone: '+62 81388776655',
    address: 'Jl. Kamboja No. 8, RT 02/RW 04, Kelurahan Mekarjaya, Depok',
    status: 'Aktif',
    gender: 'Laki-laki',
    createdAt: '2026-03-05'
  },
  {
    id: 'citizen-4',
    name: 'Hj. Fatimah Yahya',
    nik: '3201026011450001',
    phone: '+62 81211223344',
    address: 'Jl. Dahlia No. 17, RT 05/RW 04, Kelurahan Mekarjaya, Depok',
    status: 'Non-Aktif', // e.g. Deceased but record exists / or moved
    gender: 'Perempuan',
    createdAt: '2026-01-20'
  },
  {
    id: 'citizen-5',
    name: 'Rian Hidayat',
    nik: '3201020405900005',
    phone: '+62 87812345678',
    address: 'Gang Kelinci II, RT 04/RW 04, Kelurahan Mekarjaya, Depok',
    status: 'Aktif',
    gender: 'Laki-laki',
    createdAt: '2026-05-18'
  }
];

export const INITIAL_DEATH_SERVICES: DeathService[] = [
  {
    id: 'service-1',
    citizenName: 'Hj. Fatimah Yahya',
    nik: '3201026011450001',
    date: '2026-05-24',
    graveLocation: 'TPU Grogol Blok A2 No. 14',
    status: 'Selesai',
    notes: 'Prosesi berjalan lancar. Peralatan tenda dan memandikan telah dikembalikan dalam kondisi bersih.',
    allocatedInventory: ['inv-1', 'inv-2']
  },
  {
    id: 'service-2',
    citizenName: 'Alm. Suparman Budiman',
    nik: '3201021410500002',
    date: '2026-06-12',
    graveLocation: 'TPU Grogol Blok B1 No. 3',
    status: 'Proses',
    notes: 'Pemakaman dijadwalkan besok pagi jam 09:00 WIB. Tenda dan mobil jenazah sudah dipersiapkan.',
    allocatedInventory: ['inv-3', 'inv-4']
  }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Set Alat Mandi Jenazah',
    totalQuantity: 3,
    availableQuantity: 2,
    condition: 'Baik',
    location: 'Gudang Utama Masjid Kifayah'
  },
  {
    id: 'inv-2',
    name: 'Keranda Jenazah Stainless',
    totalQuantity: 2,
    availableQuantity: 1,
    condition: 'Baik',
    location: 'Selasar Barat Masjid Kifayah'
  },
  {
    id: 'inv-3',
    name: 'Tenda Sarnafil Layanan (4x4)',
    totalQuantity: 4,
    availableQuantity: 3,
    condition: 'Baik',
    location: 'Gudang Utama Masjid Kifayah'
  },
  {
    id: 'inv-4',
    name: 'Mobil Ambulans / Jenazah Suzuki APV',
    totalQuantity: 1,
    availableQuantity: 0,
    condition: 'Baik',
    location: 'Garasi Depan Masjid Kifayah'
  },
  {
    id: 'inv-5',
    name: 'Kursi Lipat Plastik',
    totalQuantity: 100,
    availableQuantity: 70,
    condition: 'Baik',
    location: 'Gudang Utama Masjid Kifayah'
  }
];

export const INITIAL_FINANCES: FinancialTransaction[] = [
  {
    id: 'tx-un-1',
    type: 'masuk',
    amount: 150000,
    description: 'Setoran Iuran Bulanan (Januari, Februari, Maret) - Ahmad Subarjo',
    date: '2026-02-05',
    category: 'Iuran Bulanan',
    payerCitizenId: 'citizen-1'
  },
  {
    id: 'tx-un-2',
    type: 'masuk',
    amount: 50000,
    description: 'Setoran Iuran Mingguan (Minggu 1-5) - Ahmad Subarjo',
    date: '2026-02-15',
    category: 'Iuran Mingguan',
    payerCitizenId: 'citizen-1'
  },
  {
    id: 'tx-un-3',
    type: 'masuk',
    amount: 20000,
    description: 'Santunan kematian Kifayah Almh. Fatimah Yahya - Ahmad Subarjo',
    date: '2020-05-26',
    category: 'Iuran Kematian',
    payerCitizenId: 'citizen-1'
  },
  {
    id: 'tx-1',
    type: 'masuk',
    amount: 1500000,
    description: 'Donasi Shadaqah dari H. Ramlan',
    date: '2026-06-01',
    category: 'Shadaqah'
  },
  {
    id: 'tx-2',
    type: 'masuk',
    amount: 2450000,
    description: 'Akumulasi Iuran Bulanan Warga RT 03',
    date: '2026-06-05',
    category: 'Iuran Bulanan'
  },
  {
    id: 'tx-3',
    type: 'keluar',
    amount: 500000,
    description: 'Santunan kematian Kifayah Almh. Fatimah Yahya',
    date: '2026-05-25',
    category: 'Operasional'
  },
  {
    id: 'tx-4',
    type: 'keluar',
    amount: 350000,
    description: 'Biaya BBM Ambulans & Cuci Karpet Masjid',
    date: '2026-06-10',
    category: 'Operasional'
  },
  {
    id: 'tx-5',
    type: 'masuk',
    amount: 1200000,
    description: 'Sumbangan Donatur Hamba Allah',
    date: '2026-06-11',
    category: 'Shadaqah'
  }
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Gotong Royong Kebersihan Wilayah RT 03/RW 04',
    content: 'Dihimbau kepada seluruh warga RT 03/RW 04 se-Kecamatan Sejahtera untuk menghadiri kegiatan gotong royong kerja bakti membersihkan lingkungan sekitar dan mengecek drainase menyambut musim hujan. Mohon membawa peralatan masing-masing.',
    date: '2026-06-14',
    category: 'Kegiatan',
    authorName: 'H. Ahmad Sodik, M.Ag',
    isPin: true,
    createdAt: '2026-06-14T08:00:00Z'
  },
  {
    id: 'ann-2',
    title: 'Penyesuaian Tarif Iuran Bulanan Paguyuban',
    content: 'Berdasarkan keputusan rapat koordinasi pengurus Paguyuban Rukun Kifayah, iuran bulanan warga dimulai bulan depan disesuaikan menjadi Rp 50.000 per bulan untuk pemeliharaan fasilitas mobil ambulans jenazah dan kelengkapan peralatan makam.',
    date: '2026-06-10',
    category: 'Iuran',
    authorName: 'Ahmad Fauzi',
    isPin: false,
    createdAt: '2026-06-10T11:30:00Z'
  },
  {
    id: 'ann-3',
    title: 'Laporan Donasi / Shadaqah Masuk Juni 2026',
    content: 'Kami ucapkan ribuan terima kasih atas shadaqah hamba Allah sebesar Rp 1.200.000 dan sumbangan donatur Rp 1.500.000 yang disalurkan melalui Kas Utama Kifayah Masjid. Semoga menjadi amal jariyah yang berlipat ganda.',
    date: '2026-06-12',
    category: 'Pengumuman',
    authorName: 'Wawan Hermawan',
    isPin: false,
    createdAt: '2026-06-12T15:20:00Z'
  }
];

