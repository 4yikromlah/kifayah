import React, { useState } from 'react';
import { DeathService, Citizen, InventoryItem } from '../types';
import { HeartHandshake, Search, PlusCircle, CheckCircle, Clock, MapPin, Eye, Info, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatIndonesianDate } from '../utils';

interface DeathServicesViewProps {
  deathServices: DeathService[];
  citizens: Citizen[];
  inventory: InventoryItem[];
  onAddService: (service: Omit<DeathService, 'id'>) => void;
  onUpdateServiceStatus: (id: string, status: 'Proses' | 'Selesai') => void;
  onDeleteService?: (id: string) => void;
  userRole?: 'admin' | 'warga';
}

export const DeathServicesView: React.FC<DeathServicesViewProps> = ({
  deathServices,
  citizens,
  inventory,
  onAddService,
  onUpdateServiceStatus,
  onDeleteService,
  userRole = 'admin',
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Proses' | 'Selesai'>('Semua');
  const [confirmDeleteService, setConfirmDeleteService] = useState<DeathService | null>(null);

  // Form states
  const [selectedCitizenId, setSelectedCitizenId] = useState('');
  const [customName, setCustomName] = useState('');
  const [customNik, setCustomNik] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [graveLocation, setGraveLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedInventoryItems, setSelectedInventoryItems] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Citizen choice helper
  const handleCitizenChange = (citizenId: string) => {
    setSelectedCitizenId(citizenId);
    if (citizenId === 'custom') {
      setCustomName('');
      setCustomNik('');
    } else {
      const citizen = citizens.find(c => c.id === citizenId);
      if (citizen) {
        setCustomName(citizen.name);
        setCustomNik(citizen.nik);
      }
    }
  };

  const toggleInventorySelect = (itemId: string) => {
    setSelectedInventoryItems(prev => 
      prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      setErrorMsg('Nama Jenazah / Warga wajib diisi.');
      return;
    }
    if (!customNik.trim() || customNik.length !== 16) {
      setErrorMsg('NIK wajib 16 digit.');
      return;
    }
    if (!graveLocation.trim()) {
      setErrorMsg('Lokasi Pemakaman / TPU wajib diisi.');
      return;
    }

    onAddService({
      citizenName: customName,
      nik: customNik,
      date,
      graveLocation,
      notes: notes || '-',
      status: 'Proses',
      allocatedInventory: selectedInventoryItems
    });

    // Reset Form
    setSelectedCitizenId('');
    setCustomName('');
    setCustomNik('');
    setDate(new Date().toISOString().split('T')[0]);
    setGraveLocation('');
    setNotes('');
    setSelectedInventoryItems([]);
    setErrorMsg('');
    setShowAddForm(false);
  };

  const filteredServices = deathServices.filter(s => {
    const matchesSearch = s.citizenName.toLowerCase().includes(search.toLowerCase()) || 
                          s.nik.includes(search) || 
                          s.graveLocation.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'Semua' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Layanan Kematian & Kifayah</h1>
          <p className="text-xs text-slate-500 mt-0.5">Sistem koordinasi fasilitas ambulans, pengerjaan keranda, pemandian, dan plot pemakaman.</p>
        </div>
        <button 
          disabled={userRole === 'warga'}
          onClick={() => setShowAddForm(true)}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0 ${
            userRole === 'warga'
              ? 'opacity-40 bg-slate-100 border border-slate-205 text-slate-400 cursor-not-allowed'
              : 'bg-teal-900 hover:bg-teal-850 text-white cursor-pointer'
          }`}
          title={userRole === 'warga' ? 'Kunci: Hanya Admin yang dapat mencatat layanan baru' : ''}
        >
          <PlusCircle className="w-4 h-4" /> Catat Layanan Baru
        </button>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input 
            type="text" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama almarhum, NIK, TPU..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 bg-white"
          />
        </div>

        {/* Tab Filters */}
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto self-stretch md:self-auto">
          {(['Semua', 'Proses', 'Selesai'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === tab 
                  ? 'bg-teal-50 text-teal-850 border-2 border-teal-600/30 font-bold' 
                  : 'bg-slate-55 border border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              {tab} ({tab === 'Semua' ? deathServices.length : deathServices.filter(s => s.status === tab).length})
            </button>
          ))}
        </div>

      </div>

      {/* Directory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredServices.length === 0 ? (
          <div className="col-span-2 bg-white text-center py-12 border border-slate-200 rounded-2xl text-slate-400 text-sm">
            Tidak ada dokumen/layanan kematian yang terintegrasi dengan filter saat ini.
          </div>
        ) : (
          filteredServices.map(service => (
            <div key={service.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
              
              {/* Header Box */}
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Log Kematian</span>
                    <h3 className="text-base font-bold text-slate-800 mt-1">{service.citizenName}</h3>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                    service.status === 'Selesai' 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-250' 
                      : 'bg-orange-50 text-orange-700 border border-orange-200 animate-pulse'
                  }`}>
                    {service.status === 'Selesai' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {service.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-x-2 gap-y-3 text-xs border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">NIK Almarhum</p>
                    <p className="font-mono text-slate-700 mt-0.5">{service.nik}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Tanggal Layanan</p>
                    <p className="text-slate-700 mt-0.5">{formatIndonesianDate(service.date)}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400" /> Lokasi Pemakaman</p>
                    <p className="text-slate-700 mt-0.5">{service.graveLocation}</p>
                  </div>
                </div>

                {/* Assigned items */}
                {service.allocatedInventory && service.allocatedInventory.length > 0 && (
                  <div className="mt-4">
                    <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Fasilitas Dialokasikan</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {service.allocatedInventory.map(itemId => {
                        const invItem = inventory.find(i => i.id === itemId);
                        return (
                          <span key={itemId} className="px-2 py-0.5 bg-teal-50 text-teal-800 rounded text-[10px] font-medium border border-teal-100">
                            {invItem ? invItem.name : itemId}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="mt-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Catatan Koordinasi</p>
                  <p className="text-slate-600 text-xs mt-1 italic">"{service.notes}"</p>
                </div>
              </div>

              {/* Action toggles */}
              {userRole === 'admin' && (
                <div className="mt-6 border-t border-slate-100 pt-4 flex justify-between items-center gap-2">
                  <div>
                    <button 
                      onClick={() => setConfirmDeleteService(service)}
                      className="px-3 py-2 border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-rose-600 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus
                    </button>
                  </div>
                  {service.status === 'Proses' && (
                    <button 
                      onClick={() => onUpdateServiceStatus(service.id, 'Selesai')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-md shadow-emerald-500/10 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Set Selesai Pelayanan
                    </button>
                  )}
                </div>
              )}

            </div>
          ))
        )}
      </div>

      {/* RECORD SERVICE SYSTEM MODAL */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-250 overflow-hidden"
            >
              
              {/* Modal header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-850">
                  <HeartHandshake className="w-5 h-5" />
                  <h2 className="text-base font-bold">Catat Layanan Kifayah Kematian</h2>
                </div>
                <button 
                  onClick={() => setShowAddForm(false)}
                  className="p-1 hover:bg-slate-200 rounded-md text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                
                {errorMsg && (
                  <p className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold p-3 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                {/* Citizen Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Sapaan/Hubungkan Data Warga Terdaftar</label>
                  <select 
                    value={selectedCitizenId}
                    onChange={(e) => handleCitizenChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  >
                    <option value="">-- Hubungkan dengan warga terdaftar --</option>
                    {citizens.map(c => (
                      <option key={c.id} value={c.id}>{c.name} (NIK: {c.nik})</option>
                    ))}
                    <option value="custom">-- Bukan warga terdaftar (Tulis manual) --</option>
                  </select>
                </div>

                {/* Custom input fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Nama Almarhum / Jenazah *</label>
                    <input 
                      type="text" 
                      value={customName}
                      disabled={selectedCitizenId !== '' && selectedCitizenId !== 'custom'}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Contoh: Suparman"
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50 text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">NIK (16 Digit) *</label>
                    <input 
                      type="text" 
                      maxLength={16}
                      value={customNik}
                      disabled={selectedCitizenId !== '' && selectedCitizenId !== 'custom'}
                      onChange={(e) => setCustomNik(e.target.value)}
                      placeholder="3201xxxxxxxxxxxx"
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50 text-slate-700"
                    />
                  </div>
                </div>

                {/* Date & Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Tanggal Pelayanan</label>
                    <input 
                      type="date" 
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Lokasi TPU / Blok Makam *</label>
                    <input 
                      type="text" 
                      value={graveLocation}
                      onChange={(e) => setGraveLocation(e.target.value)}
                      placeholder="Contoh: TPU Grogol Blok B"
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                {/* Inventory Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5">Fasilitas / Inventaris yang Dipakai</label>
                  <p className="text-[10px] text-slate-400 mb-2">Pilih perlengkapan sosial Kifayah yang dialokasikan untuk pemakaman ini:</p>
                  <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto p-2 border border-slate-200 rounded-lg">
                    {inventory.map(item => (
                      <div 
                        key={item.id}
                        onClick={() => item.availableQuantity > 0 || selectedInventoryItems.includes(item.id) ? toggleInventorySelect(item.id) : null}
                        className={`p-2 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between ${
                          selectedInventoryItems.includes(item.id)
                            ? 'bg-teal-50 border-teal-500 text-teal-800 font-bold'
                            : item.availableQuantity === 0 
                              ? 'bg-slate-50 border-slate-100 text-slate-350 cursor-not-allowed'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className="truncate">{item.name}</span>
                        <span className="text-[10px] font-semibold text-slate-405">Stok: {item.availableQuantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-650 uppercase tracking-wider mb-1.5 font-semibold">Catatan Kebutuhan Tambahan</label>
                  <textarea 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Butuh bantuan 4 personil pemandian jenazah wanita, tenda dipasang sore ini..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none h-20 focus:outline-none"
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
                    className="px-6 py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 shadow-md shadow-teal-500/10"
                  >
                    Simpan & Koordinasi
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Death Service Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteService && (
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
              <h3 className="text-base font-extrabold text-slate-800 mb-2">Hapus Pelayanan Kematian?</h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Apakah Anda yakin ingin menghapus pelayanan kematian almarhum/ah <span className="font-bold text-slate-700">"{confirmDeleteService.citizenName}"</span>? Seluruh barang inventaris terikat akan dibebaskan kembali secara otomatis.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteService(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all text-center"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteService?.(confirmDeleteService.id);
                    setConfirmDeleteService(null);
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
