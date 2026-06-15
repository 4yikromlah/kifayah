import { useState, useEffect } from 'react';
import { Citizen, DeathService, InventoryItem, FinancialTransaction, AppSettings, UserAccount, Announcement } from './types';
import { 
  INITIAL_CITIZENS, 
  INITIAL_DEATH_SERVICES, 
  INITIAL_INVENTORY, 
  INITIAL_FINANCES,
  INITIAL_ANNOUNCEMENTS
} from './data';
import { formatIndonesianDate } from './utils';
import {
  getCloudStatus,
  pullCloudData,
  seedDatabase,
  saveCloudCitizen,
  deleteCloudCitizen,
  saveCloudService,
  deleteCloudService,
  saveCloudInventory,
  deleteCloudInventory,
  saveCloudFinance,
  deleteCloudFinance,
  saveCloudSettings,
  saveCloudAccount,
  deleteCloudAccount,
  saveCloudAnnouncement,
  deleteCloudAnnouncement
} from './syncClient';

// Import Views
import { DashboardView } from './components/DashboardView';
import { CitizensView } from './components/CitizensView';
import { DeathServicesView } from './components/DeathServicesView';
import { InventoryView } from './components/InventoryView';
import { FinancialView } from './components/FinancialView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { UserLoginsView } from './components/UserLoginsView';
import { LoginView } from './components/LoginView';
import { MyProfileView } from './components/MyProfileView';
import { AnnouncementsView } from './components/AnnouncementsView';

// Lucide Icons for Navigation
import { 
  Users, 
  HeartHandshake, 
  Package, 
  Wallet, 
  LayoutDashboard, 
  Bell, 
  ChevronRight,
  Menu,
  X,
  FileText,
  Settings,
  Shield,
  User,
  Lock,
  LogOut,
  UserCheck,
  Megaphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';


const SEED_ACCOUNTS: UserAccount[] = [
  {
    id: 'user-admin',
    name: 'Admin Kifayah',
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    createdAt: '2026-01-01'
  },
  {
    id: 'user-warga',
    name: 'Ahmad Subarjo',
    username: 'warga',
    password: 'warga123',
    role: 'warga',
    linkedCitizenId: 'citizen-1',
    createdAt: '2026-01-01'
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [citizensSubTab, setCitizensSubTab] = useState<'list' | 'add'>('list');

  // Cloud Mode & DB Sync indicator states
  const [isCloudMode, setIsCloudMode] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  // User Access Role State (Admin vs. Warga / Anggota)
  const [userRole, setUserRole] = useState<'admin' | 'warga'>('admin');

  // Persistent User Session Core States
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'warga'] },
    { name: 'Informasi', icon: Megaphone, label: 'Informasi', roles: ['admin', 'warga'] },
    { name: 'Histori Saya', icon: UserCheck, roles: ['warga'], forceWargaLinked: true },
    { name: 'Data Warga', icon: Users, roles: ['admin'] },
    { name: 'Layanan Kematian', icon: HeartHandshake, roles: ['admin', 'warga'] },
    { name: 'Inventaris', icon: Package, roles: ['admin', 'warga'] },
    { name: 'Keuangan', icon: Wallet, roles: ['admin', 'warga'] },
    { name: 'Laporan', icon: FileText, label: 'Laporan', roles: ['admin', 'warga'] },
    { name: 'Akses Login', icon: Lock, label: 'Kredensial Login', roles: ['admin'] },
    { name: 'Pengaturan', icon: Settings, roles: ['admin'] },
  ];

  const handleSetUserRole = (role: 'admin' | 'warga') => {
    setUserRole(role);
    localStorage.setItem('kifayah_user_role', role);

    // Sync any change back to current user account of the same role if appropriate
    if (currentUser && currentUser.role !== role) {
      const match = userAccounts.find(acc => acc.role === role);
      if (match) {
        setCurrentUser(match);
        localStorage.setItem('kifayah_logged_in_user', JSON.stringify(match));
      }
    }
  };

  // Core States
  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [deathServices, setDeathServices] = useState<DeathService[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [finances, setFinances] = useState<FinancialTransaction[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    ketuaName: 'H. Ahmad Sodik, M.Ag',
    sekretarisName: 'Ahmad Fauzi',
    bendahara1Name: 'Wawan Hermawan',
    bendahara2Name: 'Siti Khotimah',
    rateWeekly: 10000,
    rateMonthly: 50000,
    rateYearly: 500000,
    rateDeath: 20000,
  });

  // Time & Date State for Header representation
  const [currentTime, setCurrentTime] = useState(new Date());

  // Initialize States from localStorage or Seed Data
  useEffect(() => {
    const cachedCitizens = localStorage.getItem('kifayah_citizens');
    const cachedServices = localStorage.getItem('kifayah_services');
    const cachedInventory = localStorage.getItem('kifayah_inventory');
    const cachedFinances = localStorage.getItem('kifayah_finances');
    const cachedSettings = localStorage.getItem('kifayah_settings');
    const cachedAccounts = localStorage.getItem('kifayah_user_accounts');
    const cachedLoggedInUser = localStorage.getItem('kifayah_logged_in_user');

    if (cachedCitizens) {
      let parsed = JSON.parse(cachedCitizens);
      const c1 = parsed.find((c: any) => c.id === 'citizen-1');
      if (c1 && (!c1.familyMembers || c1.familyMembers.length === 0)) {
        c1.familyMembers = [
          { name: 'Kusmiati Subarjo', relationship: 'Istri', nik: '3201026508820005', phone: '+62 8122223334' },
          { name: 'Gilang Subarjo', relationship: 'Anak', nik: '3201020409120008' }
        ];
        localStorage.setItem('kifayah_citizens', JSON.stringify(parsed));
      }
      setCitizens(parsed);
    } else {
      setCitizens(INITIAL_CITIZENS);
      localStorage.setItem('kifayah_citizens', JSON.stringify(INITIAL_CITIZENS));
    }

    if (cachedServices) setDeathServices(JSON.parse(cachedServices));
    else {
      setDeathServices(INITIAL_DEATH_SERVICES);
      localStorage.setItem('kifayah_services', JSON.stringify(INITIAL_DEATH_SERVICES));
    }

    if (cachedInventory) setInventory(JSON.parse(cachedInventory));
    else {
      setInventory(INITIAL_INVENTORY);
      localStorage.setItem('kifayah_inventory', JSON.stringify(INITIAL_INVENTORY));
    }

    if (cachedFinances) {
      let parsed = JSON.parse(cachedFinances);
      if (!parsed.some((tx: any) => tx.payerCitizenId === 'citizen-1')) {
        const seeded = [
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
            date: '2026-05-26',
            category: 'Iuran Kematian',
            payerCitizenId: 'citizen-1'
          }
        ];
        parsed = [...seeded, ...parsed];
        localStorage.setItem('kifayah_finances', JSON.stringify(parsed));
      }
      setFinances(parsed);
    } else {
      setFinances(INITIAL_FINANCES);
      localStorage.setItem('kifayah_finances', JSON.stringify(INITIAL_FINANCES));
    }

    const cachedAnnouncements = localStorage.getItem('kifayah_announcements');
    if (cachedAnnouncements) {
      setAnnouncements(JSON.parse(cachedAnnouncements));
    } else {
      setAnnouncements(INITIAL_ANNOUNCEMENTS);
      localStorage.setItem('kifayah_announcements', JSON.stringify(INITIAL_ANNOUNCEMENTS));
    }

    if (cachedSettings) {
      setSettings(JSON.parse(cachedSettings));
    }

    if (cachedAccounts) {
      setUserAccounts(JSON.parse(cachedAccounts));
    } else {
      setUserAccounts(SEED_ACCOUNTS);
      localStorage.setItem('kifayah_user_accounts', JSON.stringify(SEED_ACCOUNTS));
    }

    if (cachedLoggedInUser) {
      const parsedUser = JSON.parse(cachedLoggedInUser);
      setCurrentUser(parsedUser);
      setUserRole(parsedUser.role);
      if (parsedUser.role === 'warga') {
        setActiveTab('Histori Saya');
      }
    } else {
      setCurrentUser(null);
    }
  }, []);

  // Check Neon connection and pull data
  useEffect(() => {
    async function loadCloud() {
      try {
        const status = await getCloudStatus();
        if (status.connected) {
          setIsCloudMode(true);
          setIsSyncingCloud(true);
          const cloudData = await pullCloudData();
          if (cloudData) {
            if (cloudData.citizens && cloudData.citizens.length > 0) {
              setCitizens(cloudData.citizens);
              localStorage.setItem('kifayah_citizens', JSON.stringify(cloudData.citizens));
            }
            if (cloudData.deathServices) {
              setDeathServices(cloudData.deathServices);
              localStorage.setItem('kifayah_services', JSON.stringify(cloudData.deathServices));
            }
            if (cloudData.inventory) {
              setInventory(cloudData.inventory);
              localStorage.setItem('kifayah_inventory', JSON.stringify(cloudData.inventory));
            }
            if (cloudData.finances) {
              setFinances(cloudData.finances);
              localStorage.setItem('kifayah_finances', JSON.stringify(cloudData.finances));
            }
            if (cloudData.settings) {
              setSettings(cloudData.settings);
              localStorage.setItem('kifayah_settings', JSON.stringify(cloudData.settings));
            }
            if (cloudData.userAccounts && cloudData.userAccounts.length > 0) {
              setUserAccounts(cloudData.userAccounts);
              localStorage.setItem('kifayah_user_accounts', JSON.stringify(cloudData.userAccounts));
            }
            if (cloudData.announcements && cloudData.announcements.length > 0) {
              setAnnouncements(cloudData.announcements);
              localStorage.setItem('kifayah_announcements', JSON.stringify(cloudData.announcements));
            }
          }
        }
      } catch (e) {
        console.error('Failed to init cloud mode:', e);
      } finally {
        setIsSyncingCloud(false);
      }
    }
    loadCloud();
  }, []);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync Helpers
  const syncCitizens = (data: Citizen[]) => {
    setCitizens(data);
    localStorage.setItem('kifayah_citizens', JSON.stringify(data));
  };

  const syncServices = (data: DeathService[]) => {
    setDeathServices(data);
    localStorage.setItem('kifayah_services', JSON.stringify(data));
  };

  const syncInventory = (data: InventoryItem[]) => {
    setInventory(data);
    localStorage.setItem('kifayah_inventory', JSON.stringify(data));
  };

  const syncFinances = (data: FinancialTransaction[]) => {
    setFinances(data);
    localStorage.setItem('kifayah_finances', JSON.stringify(data));
  };

  const syncAnnouncements = (data: Announcement[]) => {
    setAnnouncements(data);
    localStorage.setItem('kifayah_announcements', JSON.stringify(data));
  };

  const handleAddAnnouncement = (newAnn: Omit<Announcement, 'id'>) => {
    const ann: Announcement = {
      ...newAnn,
      id: `ann-${Date.now()}`,
    };
    const updated = [ann, ...announcements];
    syncAnnouncements(updated);
    if (isCloudMode) {
      saveCloudAnnouncement(ann);
    }
  };

  const handleUpdateAnnouncement = (updatedAnn: Announcement) => {
    const updated = announcements.map(a => a.id === updatedAnn.id ? updatedAnn : a);
    syncAnnouncements(updated);
    if (isCloudMode) {
      saveCloudAnnouncement(updatedAnn);
    }
  };

  const handleDeleteAnnouncement = (id: string) => {
    const updated = announcements.filter(a => a.id !== id);
    syncAnnouncements(updated);
    if (isCloudMode) {
      deleteCloudAnnouncement(id);
    }
  };

  const syncSettings = (data: AppSettings) => {
    setSettings(data);
    localStorage.setItem('kifayah_settings', JSON.stringify(data));
    if (isCloudMode) {
      saveCloudSettings(data);
    }
  };

  const handleResetSettings = () => {
    const defaultSettings: AppSettings = {
      ketuaName: 'H. Ahmad Sodik, M.Ag',
      sekretarisName: 'Ahmad Fauzi',
      bendahara1Name: 'Wawan Hermawan',
      bendahara2Name: 'Siti Khotimah',
      rateWeekly: 10000,
      rateMonthly: 50000,
      rateYearly: 500000,
      rateDeath: 20000,
    };
    syncSettings(defaultSettings);
  };

  const handleMigrateToCloud = async () => {
    setIsSyncingCloud(true);
    try {
      const dataToSeed = {
        citizens,
        deathServices,
        inventory,
        finances,
        settings,
        userAccounts,
        announcements,
      };
      await seedDatabase(dataToSeed);
      setIsCloudMode(true);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // User Accounts CRUD and Login Handlers
  const syncAccounts = (data: UserAccount[]) => {
    setUserAccounts(data);
    localStorage.setItem('kifayah_user_accounts', JSON.stringify(data));
  };

  const handleAddAccount = (newAcc: Omit<UserAccount, 'id' | 'createdAt'>) => {
    const account: UserAccount = {
      ...newAcc,
      id: `acc-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    syncAccounts([...userAccounts, account]);
    if (isCloudMode) {
      saveCloudAccount(account);
    }
  };

  const handleUpdateAccount = (updated: UserAccount) => {
    const updatedList = userAccounts.map(a => a.id === updated.id ? updated : a);
    syncAccounts(updatedList);
    if (currentUser && currentUser.id === updated.id) {
      setCurrentUser(updated);
      localStorage.setItem('kifayah_logged_in_user', JSON.stringify(updated));
      setUserRole(updated.role);
    }
    if (isCloudMode) {
      saveCloudAccount(updated);
    }
  };

  const handleDeleteAccount = (id: string) => {
    const updatedList = userAccounts.filter(a => a.id !== id);
    syncAccounts(updatedList);
    if (isCloudMode) {
      deleteCloudAccount(id);
    }
  };

  const handleLoginSuccess = (account: UserAccount) => {
    setCurrentUser(account);
    setUserRole(account.role);
    localStorage.setItem('kifayah_logged_in_user', JSON.stringify(account));
    if (account.role === 'warga') {
      setActiveTab('Histori Saya');
    } else {
      setActiveTab('Dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('kifayah_logged_in_user');
  };


  // citizen operations
  const handleAddCitizen = (
    newCit: Omit<Citizen, 'id' | 'createdAt'>, 
    credentials?: { username?: string; password?: string; role?: 'admin' | 'warga' }
  ) => {
    const citizen: Citizen = {
      ...newCit,
      id: `citizen-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    
    setCitizens(prev => {
      const updated = [...prev, citizen];
      localStorage.setItem('kifayah_citizens', JSON.stringify(updated));
      return updated;
    });

    if (isCloudMode) {
      saveCloudCitizen(citizen);
    }

    if (credentials && credentials.username && credentials.password) {
      setUserAccounts(prev => {
        const usernameExists = prev.some(
          acc => acc.username.toLowerCase() === credentials.username!.trim().toLowerCase()
        );
        if (!usernameExists) {
          const newAcc: UserAccount = {
            id: `acc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: citizen.name,
            username: credentials.username.trim(),
            password: credentials.password,
            role: credentials.role || 'warga',
            linkedCitizenId: citizen.id,
            createdAt: new Date().toISOString().split('T')[0]
          };
          const updatedAccs = [...prev, newAcc];
          localStorage.setItem('kifayah_user_accounts', JSON.stringify(updatedAccs));
          if (isCloudMode) {
            saveCloudAccount(newAcc);
          }
          return updatedAccs;
        }
        return prev;
      });
    }

    return citizen;
  };

  const handleUpdateCitizen = (updated: Citizen) => {
    const updatedList = citizens.map(c => c.id === updated.id ? updated : c);
    syncCitizens(updatedList);
    if (isCloudMode) {
      saveCloudCitizen(updated);
    }
  };

  const handleDeleteCitizen = (id: string) => {
    const updatedList = citizens.filter(c => c.id !== id);
    syncCitizens(updatedList);
    if (isCloudMode) {
      deleteCloudCitizen(id);
    }
  };

  // death service operations (with cascading inventory lock)
  const handleAddDeathService = (newServ: Omit<DeathService, 'id'>) => {
    const service: DeathService = {
      ...newServ,
      id: `service-${Date.now()}`
    };

    let updatedInventory = inventory;
    // Cascading updates: Lock requested inventory count
    if (newServ.allocatedInventory && newServ.allocatedInventory.length > 0) {
      updatedInventory = inventory.map(item => {
        if (newServ.allocatedInventory?.includes(item.id)) {
          return {
            ...item,
            availableQuantity: Math.max(0, item.availableQuantity - 1)
          };
        }
        return item;
      });
      syncInventory(updatedInventory);
    }

    // Adjust citizen status if linked
    let matchedCit = citizens.find(c => c.name === newServ.citizenName || c.nik === newServ.nik);
    if (matchedCit) {
      const updatedList = citizens.map(c => c.id === matchedCit.id ? { ...c, status: 'Non-Aktif' as const } : c);
      syncCitizens(updatedList);
      matchedCit = { ...matchedCit, status: 'Non-Aktif' as const };
    }

    syncServices([...deathServices, service]);

    if (isCloudMode) {
      saveCloudService(service);
      if (matchedCit) {
        saveCloudCitizen(matchedCit);
      }
      if (newServ.allocatedInventory && newServ.allocatedInventory.length > 0) {
        const affectedItems = updatedInventory.filter(item => newServ.allocatedInventory?.includes(item.id));
        affectedItems.forEach(saveCloudInventory);
      }
    }
  };

  const handleUpdateServiceStatus = (id: string, newStatus: 'Proses' | 'Selesai') => {
    const service = deathServices.find(s => s.id === id);
    if (!service) return;

    let updatedInventory = inventory;
    // Cascading update: If marked complete, release items back into stash
    if (newStatus === 'Selesai' && service.allocatedInventory && service.allocatedInventory.length > 0) {
      updatedInventory = inventory.map(item => {
        if (service.allocatedInventory?.includes(item.id)) {
          return {
            ...item,
            availableQuantity: Math.min(item.totalQuantity, item.availableQuantity + 1)
          };
        }
        return item;
      });
      syncInventory(updatedInventory);
    }

    const updatedServices = deathServices.map(s => s.id === id ? { ...s, status: newStatus } : s);
    syncServices(updatedServices);

    if (isCloudMode) {
      const updatedS = { ...service, status: newStatus };
      saveCloudService(updatedS);
      if (newStatus === 'Selesai' && service.allocatedInventory && service.allocatedInventory.length > 0) {
        const affectedItems = updatedInventory.filter(item => service.allocatedInventory?.includes(item.id));
        affectedItems.forEach(saveCloudInventory);
      }
    }
  };

  const handleDeleteDeathService = (id: string) => {
    const service = deathServices.find(s => s.id === id);
    let updatedInventory = inventory;
    if (service && service.status === 'Proses' && service.allocatedInventory && service.allocatedInventory.length > 0) {
      // Release items back if active processes are deleted
      updatedInventory = inventory.map(item => {
        if (service.allocatedInventory?.includes(item.id)) {
          return {
            ...item,
            availableQuantity: Math.min(item.totalQuantity, item.availableQuantity + 1)
          };
        }
        return item;
      });
      syncInventory(updatedInventory);
    }
    const updatedServices = deathServices.filter(s => s.id !== id);
    syncServices(updatedServices);

    if (isCloudMode) {
      deleteCloudService(id);
      if (service && service.status === 'Proses' && service.allocatedInventory && service.allocatedInventory.length > 0) {
        const affectedItems = updatedInventory.filter(item => service.allocatedInventory?.includes(item.id));
        affectedItems.forEach(saveCloudInventory);
      }
    }
  };

  // inventory operations
  const handleAddInventoryItem = (newItem: Omit<InventoryItem, 'id'>) => {
    const item: InventoryItem = {
      ...newItem,
      id: `inv-${Date.now()}`
    };
    syncInventory([...inventory, item]);
    if (isCloudMode) {
      saveCloudInventory(item);
    }
  };

  const handleUpdateInventoryItem = (updated: InventoryItem) => {
    const updatedList = inventory.map(i => i.id === updated.id ? updated : i);
    syncInventory(updatedList);
    if (isCloudMode) {
      saveCloudInventory(updated);
    }
  };

  const handleDeleteInventoryItem = (id: string) => {
    const updatedList = inventory.filter(i => i.id !== id);
    syncInventory(updatedList);
    if (isCloudMode) {
      deleteCloudInventory(id);
    }
  };

  // financial ledger operations
  const handleAddTransaction = (newTx: Omit<FinancialTransaction, 'id'>) => {
    const tx: FinancialTransaction = {
      ...newTx,
      id: `tx-${Date.now()}`
    };
    syncFinances([...finances, tx]);
    if (isCloudMode) {
      saveCloudFinance(tx);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const updatedList = finances.filter(t => t.id !== id);
    syncFinances(updatedList);
    if (isCloudMode) {
      deleteCloudFinance(id);
    }
  };

  // Global redirection method
  const handleNavigateDirect = (tab: string, argument?: string) => {
    setActiveTab(tab);
    if (tab === 'Data Warga') {
      if (argument === 'add') {
        setCitizensSubTab('add');
      } else {
        setCitizensSubTab('list');
      }
    }
  };

  // Helper values for Clock / Header representability
  const clockString = currentTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }) + ' WIB';

  if (!currentUser) {
    return (
      <LoginView 
        userAccounts={userAccounts}
        citizens={citizens}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#F8FAFC] font-sans text-slate-800 overflow-hidden">
      
      {/* Mobile Drawer (Collapsible Sidebar Navigation) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <div 
            id="mobile-drawer-backdrop"
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-55 lg:hidden"
          >
            <motion.aside 
              id="mobile-sidebar-drawer"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-64 max-w-[280px] h-full bg-teal-900 flex flex-col shadow-2xl relative"
            >
              <button 
                id="close-sidebar-button"
                onClick={() => setIsSidebarOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg bg-teal-800 text-teal-100 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 flex items-center gap-3 border-b border-teal-850/50">
                <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center text-white font-extrabold shadow-md shadow-teal-500/10">K</div>
                <h1 className="text-white font-extrabold text-lg tracking-tight">KIFAYAH app</h1>
              </div>
              
              <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
                <div className="text-teal-400 text-[10px] font-bold uppercase tracking-wider px-2 mb-2">Menu Utama</div>
                {navItems
                  .filter(item => {
                    if (!item.roles.includes(userRole)) return false;
                    if (item.forceWargaLinked && (!currentUser || !currentUser.linkedCitizenId)) return false;
                    return true;
                  })
                  .map(item => {
                    const Icon = item.icon;
                    const displayName = item.label || item.name;
                    const isActive = activeTab === item.name;
                    return (
                      <div 
                        key={item.name}
                        onClick={() => { handleNavigateDirect(item.name); setIsSidebarOpen(false); }}
                        className="relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer select-none group transition-all duration-200"
                      >
                        {/* Smooth sliding active background indicator for mobile */}
                        {isActive && (
                          <motion.div
                            layoutId="activeTabIndicatorMobile"
                            className="absolute inset-0 bg-teal-850 rounded-lg shadow-inner z-0"
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          />
                        )}

                        <Icon className={`w-4 h-4 transition-colors duration-200 z-10 ${
                          isActive ? 'text-white' : 'text-teal-100/70 group-hover:text-white'
                        }`} />
                        <span className={`text-xs transition-colors duration-200 z-10 ${
                          isActive ? 'text-white font-extrabold' : 'text-teal-100/70 group-hover:text-white'
                        }`}>
                          {displayName}
                        </span>
                      </div>
                    );
                  })
                }
              </nav>



              {/* Sidebar Profile Card Mobile */}
              <div className="p-4 border-t border-teal-805 bg-teal-950/25">
                <div className="flex items-center justify-between gap-1 bg-teal-950/40 p-2.5 rounded-xl border border-teal-850/40">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 ${
                      userRole === 'admin' ? 'bg-teal-650' : 'bg-amber-600'
                    }`}>
                      {(currentUser?.name || 'US').charAt(0)}
                    </div>
                    <div className="overflow-hidden text-left font-sans leading-none">
                      <p className="text-xs text-white font-extrabold truncate" title={currentUser?.name || 'Pengguna'}>
                        {currentUser?.name || 'Pengguna'}
                      </p>
                      <p className="text-[9px] text-teal-400 font-black tracking-wide uppercase mt-1">
                        {userRole === 'admin' ? 'ADMIN' : 'WARGA'}
                      </p>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleLogout}
                    className="p-1.5 rounded-lg bg-teal-900/60 hover:bg-rose-955/40 hover:text-rose-450 text-teal-300 transition shrink-0 cursor-pointer"
                    title="Keluar / Sign Out"
                  >
                    <LogOut className="w-4 h-4 text-teal-300 hover:text-rose-400" />
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Persistent Desktop Sidebar */}
      <aside id="desktop-sidebar" className="hidden lg:flex w-64 bg-teal-900 flex-col shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center text-white font-extrabold shadow-md shadow-teal-500/10">K</div>
          <h1 className="text-white font-extrabold text-lg tracking-tight">KIFAYAH app</h1>
        </div>
        
        {/* Navigation list */}
        <nav className="flex-1 px-4 py-4 space-y-1">
          <div className="text-teal-400 text-[10px] font-bold uppercase tracking-wider px-2 mb-2">Menu Utama</div>
          {navItems
            .filter(item => {
              if (!item.roles.includes(userRole)) return false;
              if (item.forceWargaLinked && (!currentUser || !currentUser.linkedCitizenId)) return false;
              return true;
            })
            .map(item => {
              const Icon = item.icon;
              const displayName = item.label || item.name;
              const isActive = activeTab === item.name;
              return (
                <div 
                  key={item.name}
                  onClick={() => handleNavigateDirect(item.name)}
                  className="relative flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer select-none group transition-all duration-200"
                >
                  {/* Smooth sliding active background indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTabIndicatorDesktop"
                      className="absolute inset-0 bg-teal-850 rounded-lg shadow-inner z-0"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  
                  {/* Content elements with higher z-index to stay on top of the sliding indicator */}
                  <Icon className={`w-4 h-4 transition-colors duration-200 z-10 ${
                    isActive ? 'text-white' : 'text-teal-100/70 group-hover:text-white'
                  }`} />
                  <span className={`text-xs transition-colors duration-200 z-10 ${
                    isActive ? 'text-white font-extrabold' : 'text-teal-100/70 group-hover:text-white'
                  }`}>
                    {displayName}
                  </span>
                </div>
              );
            })
          }
        </nav>



        {/* Sidebar Profile Card */}
        <div className="p-4 border-t border-teal-805 bg-teal-950/25">
          <div className="flex items-center justify-between gap-1 bg-teal-950/40 p-2.5 rounded-xl border border-teal-850/40">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 ${
                userRole === 'admin' ? 'bg-teal-650' : 'bg-amber-600'
              }`}>
                {(currentUser?.name || 'US').charAt(0)}
              </div>
              <div className="overflow-hidden text-left font-sans leading-none">
                <p className="text-xs text-white font-extrabold truncate" title={currentUser?.name || 'Pengguna'}>
                  {currentUser?.name || 'Pengguna'}
                </p>
                <p className="text-[9px] text-teal-400 font-black tracking-wide uppercase mt-1">
                  {userRole === 'admin' ? 'ADMIN' : 'WARGA'}
                </p>
              </div>
            </div>
            
            <button 
              onClick={handleLogout}
              className="p-1.5 rounded-lg bg-teal-900/60 hover:bg-rose-955/40 hover:text-rose-450 text-teal-300 transition shrink-0 cursor-pointer"
              title="Keluar / Sign Out"
            >
              <LogOut className="w-4 h-4 text-teal-300 hover:text-rose-400" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Header Bar */}
        <header className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-4 md:px-8 shrink-0 shadow-sm z-10">
          
          <div className="flex items-center gap-3">
            {/* Hamburger button on mobile */}
            <button 
              id="hamburger-menu-button"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 transition"
              aria-label="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            {/* Breadcrumb navigation */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium overflow-hidden">
              <span className="cursor-pointer hover:text-slate-800 whitespace-nowrap" onClick={() => handleNavigateDirect('Dashboard')}>Dashboard</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-350 shrink-0" />
              {activeTab === 'Data Warga' && citizensSubTab === 'add' ? (
                <>
                  <span className="cursor-pointer hover:text-slate-800 whitespace-nowrap hidden sm:inline" onClick={() => setCitizensSubTab('list')}>Data Warga</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-350 shrink-0 hidden sm:inline" />
                  <span className="font-bold text-slate-900 truncate">Tambah Warga</span>
                </>
              ) : (
                <span className="font-bold text-slate-900 truncate">{activeTab}</span>
              )}
            </div>
          </div>

          {/* Time, Clock and Notifications */}
          <div className="flex items-center gap-3 md:gap-5">
            
            {/* Elegant Mode Switcher Pill */}
            <div className="flex items-center gap-1 bg-slate-150 p-1 rounded-xl border border-slate-205">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider hidden md:inline ml-1.5 mr-1 font-sans">Akses:</span>
              <button
                onClick={() => handleSetUserRole('admin')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1 cursor-pointer ${
                  userRole === 'admin'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 bg-transparent'
                }`}
              >
                <Shield className="w-3 h-3" /> <span>Admin</span>
              </button>
              <button
                onClick={() => handleSetUserRole('warga')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1 cursor-pointer ${
                  userRole === 'warga'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 bg-transparent'
                }`}
              >
                <User className="w-3 h-3" /> <span>Warga</span>
              </button>
            </div>

            {/* Dynamic Clock and Day Badge */}
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-slate-400 font-bold tracking-wide leading-none">{formatIndonesianDate(currentTime.toISOString())}</p>
              <p className="text-xs font-extrabold text-slate-800 mt-1 font-mono">{clockString}</p>
            </div>

            {/* Notification button */}
            <button className="p-2 hover:bg-slate-100 rounded-full relative transition-all border border-slate-100 text-slate-650">
              <Bell className="w-4.5 h-4.5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>

          </div>
        </header>

        {/* Dynamic content scroll frame */}
        <div className="p-4 md:p-8 flex-1 overflow-y-auto w-full">


          <AnimatePresence mode="wait">
            
            {activeTab === 'Dashboard' && (
              <DashboardView 
                key="dashboard"
                citizens={citizens}
                deathServices={deathServices}
                inventory={inventory}
                finances={finances}
                onNavigate={handleNavigateDirect}
                currentCitizen={currentUser ? citizens.find(c => c.id === currentUser.linkedCitizenId) : undefined}
                settings={settings}
                announcements={announcements}
              />
            )}

            {activeTab === 'Data Warga' && (
              <CitizensView 
                key="citizens"
                citizens={citizens}
                finances={finances}
                deathServices={deathServices}
                settings={settings}
                onAddCitizen={handleAddCitizen}
                onUpdateCitizen={handleUpdateCitizen}
                onDeleteCitizen={handleDeleteCitizen}
                initialSubTab={citizensSubTab}
                userRole={userRole}
              />
            )}

            {activeTab === 'Layanan Kematian' && (
              <DeathServicesView 
                key="death_services"
                deathServices={deathServices}
                citizens={citizens}
                inventory={inventory}
                onAddService={handleAddDeathService}
                onUpdateServiceStatus={handleUpdateServiceStatus}
                onDeleteService={handleDeleteDeathService}
                userRole={userRole}
              />
            )}

            {activeTab === 'Informasi' && (
              <AnnouncementsView
                key="announcements"
                announcements={announcements}
                onAddAnnouncement={handleAddAnnouncement}
                onUpdateAnnouncement={handleUpdateAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                userRole={userRole}
                currentUserName={currentUser?.name || (userRole === 'admin' ? 'Administrator' : 'Warga')}
              />
            )}

            {activeTab === 'Inventaris' && (
              <InventoryView 
                key="inventory"
                inventory={inventory}
                onAddInventoryItem={handleAddInventoryItem}
                onUpdateInventoryItem={handleUpdateInventoryItem}
                onDeleteInventoryItem={handleDeleteInventoryItem}
                userRole={userRole}
              />
            )}

            {activeTab === 'Keuangan' && (
              <FinancialView 
                key="finances"
                finances={finances}
                citizens={citizens}
                deathServices={deathServices}
                settings={settings}
                onAddTransaction={handleAddTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                userRole={userRole}
              />
            )}

            {activeTab === 'Laporan' && (
              <ReportsView 
                key="reports"
                finances={finances}
                inventory={inventory}
                settings={settings}
                citizens={citizens}
                deathServices={deathServices}
                userRole={userRole}
              />
            )}

            {activeTab === 'Histori Saya' && currentUser && (
              (() => {
                const matchedCitizen = citizens.find(c => c.id === currentUser.linkedCitizenId);
                if (!matchedCitizen) {
                  return (
                    <div className="p-6 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 font-sans">
                      <p className="font-bold">Data Warga Tidak Ditemukan</p>
                      <p className="text-xs text-slate-400 mt-1">Akun login Anda belum atau tidak lagi terhubung dengan nomor data RT warga terdaftar yang valid.</p>
                    </div>
                  );
                }
                return (
                  <MyProfileView
                    key="my_profile"
                    citizen={matchedCitizen}
                    finances={finances}
                    settings={settings}
                    inventory={inventory}
                    deathServices={deathServices}
                    userAccount={currentUser}
                  />
                );
              })()
            )}

            {activeTab === 'Akses Login' && userRole === 'admin' && (
              <UserLoginsView
                key="user_logins"
                userAccounts={userAccounts}
                citizens={citizens}
                onAddAccount={handleAddAccount}
                onUpdateAccount={handleUpdateAccount}
                onDeleteAccount={handleDeleteAccount}
                currentUser={currentUser}
              />
            )}

            {activeTab === 'Pengaturan' && (
              <SettingsView 
                key="settings"
                settings={settings}
                onSaveSettings={syncSettings}
                onResetSettings={handleResetSettings}
                userRole={userRole}
                isCloudMode={isCloudMode}
                onMigrateToCloud={handleMigrateToCloud}
                isMigrating={isSyncingCloud}
              />
            )}

          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
