import React, { useState } from 'react';
import { InventoryItem } from '../types';
import { Package, Search, PlusCircle, AlertTriangle, Check, Sliders, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InventoryViewProps {
  inventory: InventoryItem[];
  onAddInventoryItem: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdateInventoryItem: (updated: InventoryItem) => void;
  onDeleteInventoryItem?: (id: string) => void;
  userRole?: 'admin' | 'warga';
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  onAddInventoryItem,
  onUpdateInventoryItem,
  onDeleteInventoryItem,
  userRole = 'admin',
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  
  // New Item states
  const [name, setName] = useState('');
  const [totalQuantity, setTotalQuantity] = useState(1);
  const [availableQuantity, setAvailableQuantity] = useState(1);
  const [condition, setCondition] = useState<'Baik' | 'Perlu Perbaikan'>('Baik');
  const [location, setLocation] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editing state
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [confirmDeleteInventory, setConfirmDeleteInventory] = useState<InventoryItem | null>(null);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Nama barang wajib diisi');
      return;
    }
    if (totalQuantity < 0 || availableQuantity < 0 || availableQuantity > totalQuantity) {
      setErrorMsg('Stok tersedia harus di antara 0 dan total ketersediaan.');
      return;
    }

    onAddInventoryItem({
      name,
      totalQuantity,
      availableQuantity,
      condition,
      location: location || 'Gudang Masjid'
    });

    // Reset
    setName('');
    setTotalQuantity(1);
    setAvailableQuantity(1);
    setCondition('Baik');
    setLocation('');
    setErrorMsg('');
    setShowAddForm(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (!editingItem.name.trim()) {
      alert('Nama barang wajib diisi');
      return;
    }
    if (editingItem.totalQuantity < 0 || editingItem.availableQuantity < 0 || editingItem.availableQuantity > editingItem.totalQuantity) {
      alert('Stok salah/melebihi batas total!');
      return;
    }

    onUpdateInventoryItem(editingItem);
    setEditingItem(null);
  };

  const filteredItems = inventory.filter(i => 
    i.name.toLowerCase().includes(search.toLowerCase()) || 
    i.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Inventaris Fasilitas Kifayah</h1>
          <p className="text-xs text-slate-500 mt-0.5">Pendataan barang bantuan, ambulans, perlengkapan memandikan, tenda, kursi dan aset sosial.</p>
        </div>
        <button 
          disabled={userRole === 'warga'}
          onClick={() => setShowAddForm(true)}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0 ${
            userRole === 'warga'
              ? 'opacity-40 bg-slate-100 border border-slate-205 text-slate-400 cursor-not-allowed'
              : 'bg-teal-900 hover:bg-teal-850 text-white cursor-pointer'
          }`}
          title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat mendaftarkan barang baru' : ''}
        >
          <PlusCircle className="w-4 h-4" /> Tambah Kategori Barang
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input 
            type="text" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama barang, gudang penyimpanan..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 bg-white"
          />
        </div>
        <div className="text-xs text-slate-400 font-medium">
          Menampilkan {filteredItems.length} tipe fasilitas
        </div>
      </div>

      {/* Mobile Card Layout (Shown only on small screens) */}
      <div className="md:hidden space-y-3">
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-slate-400 border border-slate-200">
            Tidak ada barang/fasilitas ditemukan.
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-teal-50 text-teal-850 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-teal-700" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 truncate text-sm">{item.name}</h3>
                  <p className="text-[10px] text-slate-450 font-medium truncate">{item.location}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Total Ketersediaan</p>
                  <p className="font-semibold text-slate-700 mt-0.5">{item.totalQuantity} unit</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Sisa Siap Pakai</p>
                  <p className="font-bold text-teal-700 mt-0.5">{item.availableQuantity} unit</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider mb-1">Kondisi Alat</p>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1 ${
                    item.condition === 'Baik' 
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-250' 
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {item.condition === 'Baik' ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {item.condition}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <div>
                  {userRole === 'admin' && (
                    <button 
                      onClick={() => setConfirmDeleteInventory(item)}
                      className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus
                    </button>
                  )}
                </div>
                <button 
                  disabled={userRole === 'warga'}
                  onClick={() => setEditingItem(item)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 ${
                    userRole === 'warga'
                      ? 'opacity-40 bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'border border-slate-200 hover:bg-slate-50 text-slate-650 hover:text-teal-700 cursor-pointer'
                  }`}
                  title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat memodifikasi stok' : ''}
                >
                  <Sliders className="w-3.5 h-3.5" /> Edit Stok
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Database Listing Card (Shown only on desktop screens) */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-4 px-6">Nama Fasilitas/Barang</th>
                <th className="py-4 px-6">Total Ketersediaan</th>
                <th className="py-4 px-6">Sisa Siap Pakai</th>
                <th className="py-4 px-6">Kondisi Alat</th>
                <th className="py-4 px-6">Lokasi Penyimpanan</th>
                <th className="py-4 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada barang inventaris yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/40 transition-all">
                    <td className="py-4 px-6 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded bg-teal-55 text-teal-800 flex items-center justify-center">
                        <Package className="w-4 h-4 text-teal-700" />
                      </div>
                      {item.name}
                    </td>
                    <td className="py-4 px-6 font-semibold">{item.totalQuantity} unit</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-md font-bold text-[10.5px] ${
                        item.availableQuantity === 0 
                          ? 'bg-rose-50 text-rose-700' 
                          : 'bg-teal-50 text-teal-800'
                      }`}>
                        {item.availableQuantity} unit tersedia
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 w-max ${
                        item.condition === 'Baik' 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {item.condition === 'Baik' ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        {item.condition}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500 font-medium">{item.location}</td>
                    <td className="py-4 px-6 text-right space-x-2">
                      {userRole === 'admin' && (
                        <button 
                          onClick={() => setConfirmDeleteInventory(item)}
                          className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      )}
                      <button 
                        disabled={userRole === 'warga'}
                        onClick={() => setEditingItem(item)}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg inline-flex items-center gap-1 ${
                          userRole === 'warga'
                            ? 'opacity-40 bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'border border-slate-205 hover:bg-slate-50 text-slate-650 hover:text-teal-700 cursor-pointer'
                        }`}
                        title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat memodifikasi stok' : ''}
                      >
                        <Sliders className="w-3 h-3" /> Edit Stok
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW ITEM DIALOG */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-250 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800">Tambah Inventaris Kifayah</h2>
                <button 
                  onClick={() => setShowAddForm(false)}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitNew} className="p-6 space-y-4">
                {errorMsg && (
                  <p className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold p-3 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nama Barang / Fasilitas *</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Keranda Tempa Stainless"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Total Stok Unit</label>
                    <input 
                      type="number" 
                      min={0}
                      value={totalQuantity}
                      onChange={(e) => {
                        const v = parseInt(e.target.value) || 0;
                        setTotalQuantity(v);
                        setAvailableQuantity(v); // sync by default
                      }}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Stok Siap Pakai</label>
                    <input 
                      type="number" 
                      min={0}
                      max={totalQuantity}
                      value={availableQuantity}
                      onChange={(e) => setAvailableQuantity(parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Kondisi Barang</label>
                    <select 
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as 'Baik' | 'Perlu Perbaikan')}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    >
                      <option value="Baik">Kondisi Baik</option>
                      <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Gudang / Lokasi Simpan</label>
                    <input 
                      type="text" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Gudang Masjid Kifayah, dll"
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                </div>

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
                    className="px-6 py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 shadow-md "
                  >
                    Simpan Barang
                  </button>
                </div>
              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT ITEM INLINE/STOK MODAL */}
      <AnimatePresence>
        {editingItem && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-250 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-base font-bold text-slate-800">Edit Stok: {editingItem.name}</h2>
                <button 
                  onClick={() => setEditingItem(null)}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Total Stok Unit</label>
                    <input 
                      type="number" 
                      min={0}
                      value={editingItem.totalQuantity}
                      onChange={(e) => setEditingItem(p => p ? ({ ...p, totalQuantity: parseInt(e.target.value) || 0 }) : null)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Stok Siap Pakai</label>
                    <input 
                      type="number" 
                      min={0}
                      max={editingItem.totalQuantity}
                      value={editingItem.availableQuantity}
                      onChange={(e) => setEditingItem(p => p ? ({ ...p, availableQuantity: parseInt(e.target.value) || 0 }) : null)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Kondisi</label>
                    <select 
                      value={editingItem.condition}
                      onChange={(e) => setEditingItem(p => p ? ({ ...p, condition: e.target.value as 'Baik' | 'Perlu Perbaikan' }) : null)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    >
                      <option value="Baik">Kondisi Baik</option>
                      <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Gudang / Lokasi Simpan</label>
                    <input 
                      type="text" 
                      value={editingItem.location}
                      onChange={(e) => setEditingItem(p => p ? ({ ...p, location: e.target.value }) : null)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setEditingItem(null)}
                    className="px-5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-650 rounded-lg text-xs font-semibold"
                  >
                    Batal
                  </button>
                  <button 
                    type="submit" 
                    className="px-6 py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Inventory Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteInventory && (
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
              <h3 className="text-base font-extrabold text-slate-800 mb-2">Hapus Barang Inventaris?</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Apakah Anda yakin ingin menghapus barang inventaris <span className="font-bold text-slate-700">"{confirmDeleteInventory.name}"</span>? Anggota penanggung jawab dan pemakai aktif akan kehilangan catatan barang terkait.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteInventory(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteInventoryItem?.(confirmDeleteInventory.id);
                    setConfirmDeleteInventory(null);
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
