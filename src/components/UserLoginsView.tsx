import React, { useState } from 'react';
import { UserAccount, Citizen } from '../types';
import { 
  Key, 
  UserPlus, 
  Trash2, 
  Edit3, 
  Lock, 
  Unlock, 
  Search, 
  UserCheck, 
  Shield, 
  User, 
  PlusCircle,
  Eye,
  EyeOff,
  Sparkles,
  Link as LinkIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserLoginsViewProps {
  userAccounts: UserAccount[];
  citizens: Citizen[];
  onAddAccount: (account: Omit<UserAccount, 'id' | 'createdAt'>) => void;
  onUpdateAccount: (account: UserAccount) => void;
  onDeleteAccount: (id: string) => void;
  currentUser?: UserAccount | null;
}

export const UserLoginsView: React.FC<UserLoginsViewProps> = ({
  userAccounts,
  citizens,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  currentUser,
}) => {
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState<UserAccount | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'warga'>('warga');
  const [linkedCitizenId, setLinkedCitizenId] = useState('');
  
  // Toggles to reveal sensitive passwords
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const togglePasswordReveal = (id: string) => {
    setRevealedPasswords(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleOpenAdd = () => {
    setName('');
    setUsername('');
    setPassword('');
    setRole('warga');
    setLinkedCitizenId('');
    setFormError('');
    setShowAddForm(true);
    setEditingAccount(null);
  };

  const handleOpenEdit = (acc: UserAccount) => {
    setEditingAccount(acc);
    setName(acc.name);
    setUsername(acc.username);
    setPassword(acc.password || '');
    setRole(acc.role);
    setLinkedCitizenId(acc.linkedCitizenId || '');
    setFormError('');
    setShowAddForm(false);
  };

  const handleRoleChange = (selectedRole: 'admin' | 'warga') => {
    setRole(selectedRole);
    if (selectedRole === 'admin') {
      setLinkedCitizenId(''); // Admin doesn't link to a specific citizen record
    }
  };

  const validateForm = (isEdit: boolean, currentId?: string): boolean => {
    if (!name.trim()) {
      setFormError('Nama lengkap pengguna harus diisi');
      return false;
    }
    if (!username.trim()) {
      setFormError('Username log masuk harus diisi');
      return false;
    }
    if (username.trim().length < 3) {
      setFormError('Username minimal harus 3 karakter');
      return false;
    }
    if (!password.trim()) {
      setFormError('Kata sandi keamanan harus diisi');
      return false;
    }

    // Check for unique username
    const exists = userAccounts.some(
      acc => acc.username.toLowerCase() === username.trim().toLowerCase() && (!isEdit || acc.id !== currentId)
    );
    if (exists) {
      setFormError('Username sudah digunakan oleh akun lain!');
      return false;
    }

    // Check if linked citizen is already linked to another account
    if (role === 'warga') {
      const match = citizens.find(
        c => c.name.toLowerCase().trim() === name.toLowerCase().trim() ||
             name.toLowerCase().trim().includes(c.name.toLowerCase().trim()) ||
             c.name.toLowerCase().trim().includes(name.toLowerCase().trim())
      );
      if (match) {
        const alreadyLinked = userAccounts.some(
          acc => acc.role === 'warga' && acc.linkedCitizenId === match.id && (!isEdit || acc.id !== currentId)
        );
        if (alreadyLinked) {
          setFormError(`Warga dengan nama mirip "${match.name}" sudah ditautkan ke akun login lain!`);
          return false;
        }
      }
    }

    setFormError('');
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(false)) return;

    let finalLinkedCitizenId: string | undefined = undefined;
    if (role === 'warga') {
      const match = citizens.find(
        c => c.name.toLowerCase().trim() === name.toLowerCase().trim() ||
             name.toLowerCase().trim().includes(c.name.toLowerCase().trim()) ||
             c.name.toLowerCase().trim().includes(name.toLowerCase().trim())
      );
      if (match) {
        finalLinkedCitizenId = match.id;
      }
    }

    onAddAccount({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      password: password,
      role,
      linkedCitizenId: finalLinkedCitizenId,
    });

    setShowAddForm(false);
    // Reset fields
    setName('');
    setUsername('');
    setPassword('');
    setRole('warga');
    setLinkedCitizenId('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    if (!validateForm(true, editingAccount.id)) return;

    let finalLinkedCitizenId: string | undefined = undefined;
    if (role === 'warga') {
      const match = citizens.find(
        c => c.name.toLowerCase().trim() === name.toLowerCase().trim() ||
             name.toLowerCase().trim().includes(c.name.toLowerCase().trim()) ||
             c.name.toLowerCase().trim().includes(name.toLowerCase().trim())
      );
      if (match) {
        finalLinkedCitizenId = match.id;
      }
    }

    onUpdateAccount({
      ...editingAccount,
      name: name.trim(),
      username: username.trim().toLowerCase(),
      password: password,
      role,
      linkedCitizenId: finalLinkedCitizenId,
    });

    setEditingAccount(null);
  };

  const handleDelete = (acc: UserAccount) => {
    if (currentUser && acc.id === currentUser.id) {
      alert('Anda tidak bisa menghapus akun yang sedang Anda gunakan saat ini!');
      return;
    }
    setConfirmDeleteAccount(acc);
  };

  // Filter accounts
  const filteredAccounts = userAccounts.filter(acc => {
    const searchString = search.toLowerCase();
    const linkedCitizen = citizens.find(c => c.id === acc.linkedCitizenId);
    return (
      acc.name.toLowerCase().includes(searchString) ||
      acc.username.toLowerCase().includes(searchString) ||
      acc.role.toLowerCase().includes(searchString) ||
      (linkedCitizen && linkedCitizen.name.toLowerCase().includes(searchString))
    );
  });

  return (
    <div className="space-y-6">
      
      {/* Tab Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left font-sans">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Lock className="w-5 h-5 text-teal-600 animate-pulse" />
            <h2 className="text-lg font-extrabold text-slate-800">Manajemen Kredensial Login (CRUD)</h2>
          </div>
          <p className="text-xs text-slate-500">
            Daftar, buat, edit dan hapus hak akses log masuk untuk Admin Pengurus maupun sambungan Akun Warga Mandiri.
          </p>
        </div>
        
        {!showAddForm && !editingAccount && (
          <button 
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-teal-900 hover:bg-teal-850 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" /> Tambah Akun Baru
          </button>
        )}
      </div>

      {/* Adding / Editing Modal Panel View */}
      {(showAddForm || editingAccount) && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-2xl border border-teal-100 shadow-md max-w-2xl text-left font-sans"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-teal-50 text-teal-700 rounded-lg">
                <Key className="w-4 h-4" />
              </span>
              <h3 className="font-extrabold text-slate-800 text-sm">
                {editingAccount ? `Ubah Detail Akun: ${editingAccount.name}` : 'Mendaftarkan Akun Login Baru'}
              </h3>
            </div>
            <button 
              onClick={() => { setShowAddForm(false); setEditingAccount(null); }}
              className="text-xs text-slate-400 hover:text-slate-600 font-bold"
            >
              Batal
            </button>
          </div>

          <form onSubmit={editingAccount ? handleSaveEdit : handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold">
                ⚠️ {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-650 uppercase tracking-wide mb-1.5">
                  Nama Lengkap Pengguna
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:outline-none focus:border-teal-600 font-medium"
                  placeholder="Contoh: Budi Sudarsono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-650 uppercase tracking-wide mb-1.5">
                  Grup Akses Kode (Role)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRoleChange('warga')}
                    className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      role === 'warga'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" /> Warga / Anggota
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleChange('admin')}
                    className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      role === 'admin'
                        ? 'bg-teal-800 text-white shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" /> Administrator
                  </button>
                </div>
              </div>
            </div>

            {role === 'warga' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-3 bg-teal-50/70 border border-teal-200/50 rounded-xl space-y-1 text-teal-950 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold">
                  <UserCheck className="w-4 h-4 text-teal-600" /> Tautan Akun Otomatis
                </div>
                <p className="text-[11px] text-slate-650 leading-relaxed font-medium">
                  Sistem akan secara otomatis mendeteksi dan menautkan akun login ini dengan data warga RT yang memiliki nama cocok: 
                  <span className="font-bold text-teal-900 ml-1">"{name.trim() || 'Nama Lengkap'}"</span>.
                </p>
                <p className="text-[10px] text-slate-400 italic font-medium leading-normal pt-0.5 border-t border-teal-100">
                  Tautan otomatis ini memastikan warga dapat langsung memantau data iuran pribadi mereka di tab "Histori Saya".
                </p>
              </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-650 uppercase tracking-wide mb-1.5">
                  Username Log Masuk
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:outline-none focus:border-teal-600 font-mono font-bold text-teal-800"
                  placeholder="contoh: budi_s_kifayah"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-650 uppercase tracking-wide mb-1.5">
                  Kata Sandi (Password)
                </label>
                <div className="relative">
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2 pr-10 rounded-lg border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:outline-none focus:border-teal-600 font-mono"
                    placeholder="Masukkan sandi..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPassword(!showFormPassword)}
                    className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showFormPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>



            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-105">
              <button
                type="button"
                onClick={() => { setShowAddForm(false); setEditingAccount(null); }}
                className="px-4 py-2 border border-slate-200 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-50 transitioncursor-pointer"
              >
                Batalkan
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-teal-900 hover:bg-teal-850 text-white text-xs font-bold rounded-lg shadow-sm transition cursor-pointer"
              >
                {editingAccount ? 'Simpan Perubahan' : 'Daftarkan Akun'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Account Grid / Interactive Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden text-left font-sans">
        
        {/* Sub-header Filter bar */}
        <div className="p-4 bg-slate-50/60 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-205 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white placeholder-slate-400"
              placeholder="Cari akun, username, atau warga..."
            />
          </div>
          
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Total Terdaftar: <span className="text-slate-900 font-mono font-extrabold">{userAccounts.length} Akun</span>
          </div>
        </div>

        {/* Desktop and Mobile Table Views */}
        {filteredAccounts.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Sparkles className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">Tidak ada akun login yang cocok</p>
            <p className="text-xs text-slate-400 mt-1">Coba gunakan kata pencarian lain atau buat baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="py-3 px-6 text-2xs font-bold text-slate-400 uppercase tracking-wider">Akun & Username</th>
                  <th className="py-3 px-6 text-2xs font-bold text-slate-400 uppercase tracking-wider">Grup Hak Akses</th>
                  <th className="py-3 px-6 text-2xs font-bold text-slate-400 uppercase tracking-wider">Kredensial Log</th>
                  <th className="py-3 px-6 text-2xs font-bold text-slate-400 uppercase tracking-wider">Tautan Warga</th>
                  <th className="py-3 px-6 text-right text-2xs font-bold text-slate-400 uppercase tracking-wider">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAccounts.map(acc => {
                  const isCurrent = currentUser && acc.id === currentUser.id;
                  const linkedCitizen = citizens.find(c => c.id === acc.linkedCitizenId);
                  const isRevealed = !!revealedPasswords[acc.id];

                  return (
                    <tr key={acc.id} className={`hover:bg-slate-50/50 transition-all ${isCurrent ? 'bg-teal-50/20' : ''}`}>
                      
                      {/* Name and username */}
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            {acc.name}
                            {isCurrent && (
                              <span className="px-1.5 py-0.5 bg-teal-100 text-teal-850 rounded-md text-[9px] font-black uppercase tracking-wider">
                                Sesi Anda
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-teal-700 font-mono font-bold mt-0.5 ml-0.5">@{acc.username}</p>
                        </div>
                      </td>

                      {/* Access level role */}
                      <td className="py-4 px-6">
                        {acc.role === 'admin' ? (
                          <span className="px-2 py-0.7 bg-teal-50 text-teal-800 border border-teal-200/50 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
                            <Shield className="w-3 h-3 text-teal-600" /> Admin RT / Pengurus
                          </span>
                        ) : (
                          <span className="px-2 py-0.7 bg-amber-50 text-amber-800 border border-amber-200/50 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1">
                            <User className="w-3 h-3 text-amber-600" /> Anggota / Warga
                          </span>
                        )}
                      </td>

                      {/* Credentials (hidden/viewable) */}
                      <td className="py-4 px-6 font-mono text-center">
                        <div className="flex items-center gap-1.5">
                          <code className="bg-slate-105 p-1 px-1.5 rounded-md font-bold text-slate-700 select-all">
                            {isRevealed ? (acc.password || '•••••') : '••••••••'}
                          </code>
                          <button
                            onClick={() => togglePasswordReveal(acc.id)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                            title={isRevealed ? "Sembunyikan password" : "Tampilkan password"}
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      {/* Linked Citizen info */}
                      <td className="py-4 px-6">
                        {acc.role === 'admin' ? (
                          <span className="text-[10px] font-semibold text-slate-400 italic">Tidak Berkelindan</span>
                        ) : linkedCitizen ? (
                          <div className="flex items-center gap-1 text-slate-700">
                            <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                            <span className="font-bold">{linkedCitizen.name}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-rose-500 font-semibold italic flex items-center gap-1">
                            ⚠️ Belum ditautkan
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(acc)}
                            className="p-1 px-2.5 rounded-md hover:bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black hover:text-teal-700 cursor-pointer flex items-center gap-1"
                            title="Edit Akun"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          
                          <button
                            disabled={isCurrent}
                            onClick={() => handleDelete(acc)}
                            className={`p-1 px-2.5 rounded-md text-[10px] font-black flex items-center gap-1 ${
                              isCurrent
                                ? 'opacity-30 bg-slate-50 border border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'hover:bg-rose-50 text-rose-600 border border-slate-200 cursor-pointer'
                            }`}
                            title={isCurrent ? "Sesi sedang aktif" : "Hapus Akun"}
                          >
                            <Trash2 className="w-3 h-3" /> Hapus
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guide Card helper */}
      <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200 text-amber-950 text-left font-sans text-xs space-y-2">
        <h4 className="font-bold flex items-center gap-1">
          <Sparkles className="w-4 h-4 text-amber-600" /> Demo Penggunaan Simulasi Login
        </h4>
        <p className="leading-relaxed">
          Semua akun di atas dapat digunakan untuk menguji portal login. Berikan sandi yang aman. Akun <b>Admin</b> memiliki wewenang penuh mencatat iuran keuangan, mengubah stok barang di inventaris, dan mengatur pengurus. Akun <b>Warga</b> yang ditautkan dapat melihat tab khusus <b>"Histori Saya"</b> yang memuat data iuran pribadi serta biodata keluarga tanpa bisa merusak data orang lain.
        </p>
      </div>

      {/* Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteAccount && (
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
              <h3 className="text-base font-extrabold text-slate-800 mb-2">Hapus Kredensial Login?</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Apakah Anda yakin ingin menghapus kredensial login untuk <span className="font-bold text-slate-700">"{confirmDeleteAccount.name}"</span>? Akun ini tidak akan dapat login lagi ke sistem.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAccount(confirmDeleteAccount.id);
                    setConfirmDeleteAccount(null);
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

    </div>
  );
};
