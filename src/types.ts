export interface FamilyMember {
  name: string;
  relationship: 'Bapak Kandung' | 'Ibu Kandung' | 'Bapak Mertua' | 'Ibu Mertua' | 'Istri' | 'Suami' | 'Anak' | 'Lainnya';
  nik?: string;
  phone?: string;
}

export interface Citizen {
  id: string;
  photoUrl?: string;
  name: string;
  nik: string;
  phone: string;
  address: string;
  status: 'Aktif' | 'Non-Aktif';
  gender?: 'Laki-laki' | 'Perempuan';
  createdAt: string;
  familyMembers?: FamilyMember[];
}

export interface DeathService {
  id: string;
  citizenName: string;
  nik: string;
  date: string;
  graveLocation: string;
  status: 'Proses' | 'Selesai';
  notes: string;
  allocatedInventory?: string[]; // inventory item IDs
}

export interface InventoryItem {
  id: string;
  name: string;
  totalQuantity: number;
  availableQuantity: number;
  condition: 'Baik' | 'Perlu Perbaikan';
  location: string;
}

export interface FinancialTransaction {
  id: string;
  type: 'masuk' | 'keluar';
  amount: number;
  description: string;
  date: string;
  category: 'Kas Utama' | 'Shadaqah' | 'Iuran Bulanan' | 'Layanan' | 'Operasional' | 'Iuran Mingguan' | 'Iuran 1 Tahun' | 'Infaq' | 'Iuran Kematian';
  payerCitizenId?: string;
  deceasedCitizenId?: string;
}

export interface AppSettings {
  ketuaName: string;
  sekretarisName: string;
  bendahara1Name: string;
  bendahara2Name: string;
  rateWeekly: number;
  rateMonthly: number;
  rateYearly: number;
  rateDeath: number;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  password?: string;
  role: 'admin' | 'warga';
  linkedCitizenId?: string; // ID of the citizen they represent, if role is warga
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: 'Pengumuman' | 'Kegiatan' | 'Iuran' | 'Lainnya';
  authorName: string;
  isPin: boolean;
  createdAt: string;
}


