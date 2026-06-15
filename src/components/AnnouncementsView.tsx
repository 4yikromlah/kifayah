import React, { useState } from 'react';
import { Announcement } from '../types';
import { Megaphone, Search, PlusCircle, Pin, Calendar, User, Tag, Edit, Trash2, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatIndonesianDate } from '../utils';

interface AnnouncementsViewProps {
  announcements: Announcement[];
  onAddAnnouncement: (ann: Omit<Announcement, 'id'>) => void;
  onUpdateAnnouncement: (ann: Announcement) => void;
  onDeleteAnnouncement: (id: string) => void;
  userRole?: 'admin' | 'warga';
  currentUserName?: string;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  announcements,
  onAddAnnouncement,
  onUpdateAnnouncement,
  onDeleteAnnouncement,
  userRole = 'admin',
  currentUserName = 'Administrator',
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  // Add Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'Pengumuman' | 'Kegiatan' | 'Iuran' | 'Lainnya'>('Pengumuman');
  const [isPin, setIsPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Editing state
  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Announcement | null>(null);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Judul pengumuman wajib diisi');
      return;
    }
    if (!content.trim()) {
      setErrorMsg('Konten/deskripsi pengumuman wajib diisi');
      return;
    }

    onAddAnnouncement({
      title: title.trim(),
      content: content.trim(),
      date: new Date().toISOString().split('T')[0],
      category,
      authorName: currentUserName,
      isPin,
      createdAt: new Date().toISOString(),
    });

    // Reset
    setTitle('');
    setContent('');
    setCategory('Pengumuman');
    setIsPin(false);
    setErrorMsg('');
    setShowAddForm(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;

    if (!editingAnn.title.trim()) {
      alert('Judul pengumuman wajib diisi');
      return;
    }
    if (!editingAnn.content.trim()) {
      alert('Konten/deskripsi pengumuman wajib diisi');
      return;
    }

    onUpdateAnnouncement({
      ...editingAnn,
      title: editingAnn.title.trim(),
      content: editingAnn.content.trim(),
    });

    setEditingAnn(null);
  };

  const handleDelete = (id: string) => {
    onDeleteAnnouncement(id);
    setConfirmDelete(null);
  };

  // Filter & Sort
  // Pinned announcements go to the top, then sorted by date (newest first)
  const filtered = announcements
    .filter((a) => {
      const matchSearch =
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.content.toLowerCase().includes(search.toLowerCase()) ||
        a.authorName.toLowerCase().includes(search.toLowerCase());
      const matchCategory = selectedCategory === 'Semua' || a.category === selectedCategory;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      // 1st Priority: Pinned status
      if (a.isPin && !b.isPin) return -1;
      if (!a.isPin && b.isPin) return 1;
      // 2nd Priority: Date / Created At
      return b.createdAt.localeCompare(a.createdAt);
    });

  const getCategoryBadgeClass = (cat: string) => {
    switch (cat) {
      case 'Pengumuman':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Kegiatan':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Iuran':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="space-y-6 w-full"
    >
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-left font-sans">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
            <Megaphone className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Papan Pengumuman & Informasi</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Dapatkan berita terbaru, agenda kegiatan, dan info penting di Paguyuban Rukun Kifayah.
            </p>
          </div>
        </div>
        {userRole === 'admin' && (
          <button
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition-all shadow-xs flex items-center gap-2 cursor-pointer self-stretch sm:self-auto justify-center"
          >
            <PlusCircle className="w-4 h-4" /> Tambah Informasi
          </button>
        )}
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        
        {/* Sidebar Filters */}
        <div className="lg:col-span-1 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-left font-sans">
          <div>
            <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">
              Kategori Informasi
            </label>
            <div className="space-y-1">
              {['Semua', 'Pengumuman', 'Kegiatan', 'Iuran', 'Lainnya'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                    selectedCategory === cat
                      ? 'bg-teal-50 text-teal-700 border border-teal-200/50'
                      : 'text-slate-650 hover:bg-slate-50'
                  }`}
                >
                  <span>{cat}</span>
                  {selectedCategory === cat && <span className="w-1.5 h-1.5 bg-teal-600 rounded-full"></span>}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <span className="text-[10px] text-slate-450 italic font-medium leading-relaxed block">
              💡 Klik tombol pin (oleh Admin) untuk menyematkan pengumuman penting di posisi paling atas agar langsung terlihat oleh seluruh warga.
            </span>
          </div>
        </div>

        {/* Content Feeds */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* Sub-header Filter bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-left font-sans">
            <div className="relative w-full sm:w-80">
              <span className="absolute left-3 top-2.5 text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white placeholder-slate-400"
                placeholder="Cari berita atau pengumuman..."
              />
            </div>

            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
              Total Informasi: <span className="text-slate-900 font-mono font-extrabold">{filtered.length} Berita</span>
            </div>
          </div>

          {/* Announcements List */}
          <AnimatePresence mode="popLayout">
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 font-sans"
              >
                <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold">Tidak ada pengumuman yang sesuai.</p>
                <p className="text-xs text-slate-400 mt-1">Coba gunakan kata kunci pencarian atau kategori lain.</p>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {filtered.map((ann) => (
                  <motion.div
                    key={ann.id}
                    layoutId={ann.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`bg-white p-6 rounded-2xl border transition-all text-left font-sans shadow-xs relative ${
                      ann.isPin
                        ? 'border-amber-300 bg-amber-50/15 ring-1 ring-amber-100'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Header: Badge category, Pin flag, Date & Action CRUD buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${getCategoryBadgeClass(ann.category)}`}>
                          {ann.category}
                        </span>
                        {ann.isPin && (
                          <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                            <Pin className="w-2.5 h-2.5 fill-current" /> PINNED
                          </span>
                        )}
                        <span className="text-[10px] text-slate-450 font-bold flex items-center gap-1 ml-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" /> {formatIndonesianDate(ann.date)}
                        </span>
                      </div>

                      {userRole === 'admin' && (
                        <div className="flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => onUpdateAnnouncement({ ...ann, isPin: !ann.isPin })}
                            title={ann.isPin ? 'Unpin pengumuman' : 'Pin pengumuman ke atas'}
                            className={`p-1.5 rounded-lg border transition-all hover:bg-slate-55 hover:text-amber-600 cursor-pointer ${
                              ann.isPin ? 'text-amber-500 bg-amber-50 border-amber-200' : 'text-slate-400 border-slate-100 bg-slate-50'
                            }`}
                          >
                            <Pin className={`w-3.5 h-3.5 ${ann.isPin ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            onClick={() => setEditingAnn(ann)}
                            title="Edit pengumuman"
                            className="p-1.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-500 hover:bg-slate-200 hover:text-teal-600 transition-all cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(ann)}
                            title="Hapus pengumuman"
                            className="p-1.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Announcement Title & Details */}
                    <div>
                      <h3 className="text-base font-black text-slate-800 tracking-tight leading-snug">
                        {ann.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 font-medium leading-relaxed whitespace-pre-wrap">
                        {ann.content}
                      </p>
                    </div>

                    {/* Footer / Author Sign */}
                    <div className="text-[10px] text-slate-400 italic mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 font-sans">
                      <User className="w-3 h-3" /> Oleh: <strong className="text-slate-500 font-bold whitespace-nowrap not-italic">{ann.authorName}</strong>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* --- ADD MODAL DIALOG --- */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden font-sans text-left"
            >
              <div className="px-6 py-4 bg-teal-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Buat Pengumuman Baru</h3>
                </div>
                <button
                  onClick={() => {
                    setShowAddForm(false);
                    setErrorMsg('');
                  }}
                  className="p-1 text-teal-300 hover:text-white rounded-lg hover:bg-teal-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitNew} className="p-6 space-y-4">
                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-650 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    Judul Pengumuman
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Jadwal Gotong Royong Kebersihan Lingkungan"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                      Kategori
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value="Pengumuman">Pengumuman</option>
                      <option value="Kegiatan">Kegiatan</option>
                      <option value="Iuran">Iuran</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-1.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isPin}
                        onChange={(e) => setIsPin(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-505"
                      />
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <Pin className="w-3.5 h-3.5 text-amber-500 fill-current" /> Pin di/Sematkan ke Atas
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    Konten / Isi Pengumuman
                  </label>
                  <textarea
                    rows={5}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Tuliskan detail pengumuman di sini..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setErrorMsg('');
                    }}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-750 text-white rounded-lg text-xs font-black cursor-pointer"
                  >
                    Simpan & Terbitkan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- EDIT MODAL DIALOG --- */}
      <AnimatePresence>
        {editingAnn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden font-sans text-left"
            >
              <div className="px-6 py-4 bg-teal-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit className="w-4 h-4" />
                  <h3 className="font-bold text-sm">Edit Informasi</h3>
                </div>
                <button
                  onClick={() => setEditingAnn(null)}
                  className="p-1 text-teal-300 hover:text-white rounded-lg hover:bg-teal-800 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    Judul Pengumuman
                  </label>
                  <input
                    type="text"
                    value={editingAnn.title}
                    onChange={(e) => setEditingAnn({ ...editingAnn, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                      Kategori
                    </label>
                    <select
                      value={editingAnn.category}
                      onChange={(e) => setEditingAnn({ ...editingAnn, category: e.target.value as any })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      <option value="Pengumuman">Pengumuman</option>
                      <option value="Kegiatan">Kegiatan</option>
                      <option value="Iuran">Iuran</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div className="flex items-end pb-1.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editingAnn.isPin}
                        onChange={(e) => setEditingAnn({ ...editingAnn, isPin: e.target.checked })}
                        className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-505"
                      />
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <Pin className="w-3.5 h-3.5 text-amber-500 fill-current" /> Pin di Atas
                      </span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5">
                    Konten / Isi Pengumuman
                  </label>
                  <textarea
                    rows={5}
                    value={editingAnn.content}
                    onChange={(e) => setEditingAnn({ ...editingAnn, content: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingAnn(null)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-75 w0 text-white rounded-lg text-xs font-black cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRM DELETE --- */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 font-sans text-center"
            >
              <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-slate-850">Hapus Pengumuman?</h3>
              <p className="text-xs text-slate-500 mt-2">
                Apakah Anda benar-benar yakin ingin menghapus pengumuman <span className="font-extrabold text-slate-800">"{confirmDelete.title}"</span>? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="mt-5 flex gap-2 justify-center">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-55 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={() => handleDelete(confirmDelete.id)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-extrabold cursor-pointer"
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
