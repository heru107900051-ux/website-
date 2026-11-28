import React, { useState } from 'react';
import {
  Image as ImageIcon,
  MessageSquarePlus,
  Plus,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AnonymousNote,
  ClassroomMeta,
  GalleryPhoto,
  Student,
  UserRole,
} from '../types/classroom';
import { formatIndonesianDate } from '../utils/formatters';
import { canModerateCommunity, canSendAnonymousNotes } from '../utils/permissions';

interface StructureGalleryViewProps {
  meta: ClassroomMeta;
  students: Student[];
  gallery: GalleryPhoto[];
  anonymousNotes: AnonymousNote[];
  currentRole: UserRole;
  onAddPhoto: (photo: Omit<GalleryPhoto, 'id'>) => void;
  onDeletePhoto: (id: string) => void;
  onAddNote: (note: Omit<AnonymousNote, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  onOpenRoleModal: () => void;
}

const CORE_OFFICER_ROLES = [
  'Ketua Kelas',
  'Wakil Ketua Kelas',
  'Sekretaris 1',
  'Sekretaris 2',
  'Bendahara 1',
  'Bendahara 2',
];

export function StructureGalleryView({
  meta,
  students,
  gallery,
  anonymousNotes,
  currentRole,
  onAddPhoto,
  onDeletePhoto,
  onAddNote,
  onDeleteNote,
  onOpenRoleModal,
}: StructureGalleryViewProps) {
  const canModerate = canModerateCommunity(currentRole);
  const allowNotes = canSendAnonymousNotes(currentRole);
  const [subTab, setSubTab] = useState<'struktur' | 'galeri' | 'pesan'>('struktur');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [noteTo, setNoteTo] = useState('');
  const [noteTag, setNoteTag] = useState<'Apresiasi' | 'Saran' | 'Pesan'>('Apresiasi');
  const [noteMessage, setNoteMessage] = useState('');

  const activeStudents = students
    .filter((s) => s.status === 'Aktif')
    .sort((a, b) => a.noAbsen - b.noAbsen);

  const coreOfficers = activeStudents.filter((s) =>
    CORE_OFFICER_ROLES.includes(s.role)
  );
  const sectionCoordinators = activeStudents.filter(
    (s) =>
      !CORE_OFFICER_ROLES.includes(s.role) &&
      s.role.toLowerCase() !== 'anggota'
  );
  const regularMembers = activeStudents.filter(
    (s) => s.role.toLowerCase() === 'anggota'
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoTitle.trim() || !photoDataUrl) return;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    onAddPhoto({
      title: photoTitle.trim(),
      caption: photoCaption.trim() || `Dokumentasi kegiatan kelas ${meta.className}`,
      date: today,
      imageUrl: photoDataUrl,
    });
    setPhotoTitle('');
    setPhotoCaption('');
    setPhotoDataUrl('');
    setPhotoModalOpen(false);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    onAddNote({
      to: noteTo.trim() || 'Seluruh Kelas',
      tag: noteTag,
      message: noteMessage.trim(),
    });
    setNoteTo('');
    setNoteMessage('');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('struktur')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'struktur'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Struktur Kelas ({activeStudents.length} Siswa)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('galeri')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'galeri'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Galeri Kelas ({gallery.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pesan')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'pesan'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Pesan Anonim ({anonymousNotes.length})
          </button>
        </div>

        {canModerate && subTab === 'galeri' && (
          <button
            type="button"
            onClick={() => setPhotoModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Unggah Foto</span>
          </button>
        )}
      </div>

      {/* Tab 1: Class Organization Structure (40 Siswa, Separating Admin/Wali Kelas vs Struktur Siswa) */}
      {subTab === 'struktur' && (
        <div className="space-y-6">
          <section className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Struktur Organisasi Kelas {meta.className}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bagan struktur berisi {activeStudents.length} siswa aktif — terpisah dari Wali Kelas dan Admin Sistem
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {meta.academicYear}
            </div>
          </section>

          {/* Non-Structure Roles (Wali Kelas & Admin Sistem) */}
          <section>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Pembina & Admin Sistem (Di Luar Struktur 40 Siswa)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Pembina Kelas · Non-Struktur Siswa
                </div>
                <div className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {meta.homeroomTeacher}
                </div>
                <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Pembina akademik dan pengarah umum kelas di luar 40 slot siswa.
                </div>
              </div>
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Administrator Sistem · Non-Struktur Siswa
                </div>
                <div className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Admin Kelas
                </div>
                <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Pengelola pengaturan aplikasi, akun & PIN pengurus, reset/backup data, dan audit sistem.
                </div>
              </div>
            </div>
          </section>

          {/* Core Officers (Ketua, Wakil, Sekretaris 1-2, Bendahara 1-2) */}
          <section>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Pengurus Inti Struktur ({coreOfficers.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coreOfficers.map((officer) => (
                <div
                  key={officer.id}
                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {officer.role}
                  </div>
                  <div className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {officer.name}
                  </div>
                  <div className="mt-2 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    No. Absen {String(officer.noAbsen).padStart(2, '0')} · {officer.gender}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section Coordinators */}
          {sectionCoordinators.length > 0 && (
            <section>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Koordinator Seksi Kelas ({sectionCoordinators.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sectionCoordinators.map((coord) => (
                  <div
                    key={coord.id}
                    className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {coord.role}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {coord.name}
                    </div>
                    <div className="mt-1.5 text-xs font-mono tabular-nums text-slate-400">
                      No. Absen {String(coord.noAbsen).padStart(2, '0')} · {coord.gender}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Remaining Regular Members */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Anggota Kelas ({regularMembers.length})
                </h3>
              </div>
            </div>
            {regularMembers.length === 0 ? (
              <p className="py-4 text-sm text-slate-500 dark:text-slate-400">
                Belum ada anggota kelas terdaftar.
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2">
                {regularMembers.map((member) => (
                  <div
                    key={member.id}
                    className="py-2 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/70 text-sm"
                  >
                    <span className="text-slate-800 dark:text-slate-200 truncate">
                      {member.name}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400 ml-2 shrink-0">
                      Absen {String(member.noAbsen).padStart(2, '0')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Class Photo Gallery */}
      {subTab === 'galeri' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {gallery.length === 0 ? (
            <div className="md:col-span-2 p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada foto kegiatan yang diunggah.
            </div>
          ) : (
            gallery.map((photo) => {
              const hasFailed = failedImages[photo.id];
              return (
                <article
                  key={photo.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="relative aspect-4/3 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden text-left group"
                  >
                    {!hasFailed ? (
                      <img
                        src={photo.imageUrl}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 text-slate-500 p-6">
                        <ImageIcon className="w-8 h-8 mb-2" />
                        <span className="text-xs font-medium">{photo.title}</span>
                      </div>
                    )}
                  </button>

                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {photo.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {photo.caption}
                      </p>
                      <div className="mt-2 text-xs font-mono tabular-nums text-slate-400">
                        {formatIndonesianDate(photo.date)}
                      </div>
                    </div>
                    {canModerate && (
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(photo.id)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:text-red-400 dark:hover:bg-slate-800 shrink-0"
                        aria-label={`Hapus foto ${photo.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Anonymous Notes / Menfess Kelas */}
      {subTab === 'pesan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 self-start">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <MessageSquarePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Kirim Pesan Anonim Kelas
              </h2>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Sampaikan apresiasi, saran perbaikan kelas, atau semangat untuk teman sekelas tanpa menampilkan nama pengirim.
            </p>

            {allowNotes ? (
              <form onSubmit={handleNoteSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Ditujukan Kepada
                    </label>
                    <input
                      type="text"
                      value={noteTo}
                      onChange={(e) => setNoteTo(e.target.value)}
                      placeholder="cth: Tim Piket Rabu"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Kategori
                    </label>
                    <select
                      value={noteTag}
                      onChange={(e) =>
                        setNoteTag(e.target.value as 'Apresiasi' | 'Saran' | 'Pesan')
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="Apresiasi">Apresiasi</option>
                      <option value="Saran">Saran</option>
                      <option value="Pesan">Pesan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Isi Pesan
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                    placeholder="Tulis pesan positif atau masukan yang membangun..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Secara Anonim</span>
                </button>
              </form>
            ) : (
              <div className="mt-4 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Masuk menggunakan akun Anggota (username & password) untuk mengirim pesan anonim ke papan kelas.
                </p>
                <button
                  type="button"
                  onClick={onOpenRoleModal}
                  className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
                >
                  Masuk Akun Anggota
                </button>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 space-y-4">
            {anonymousNotes.length === 0 ? (
              <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
                Belum ada pesan anonim yang masuk. Jadilah yang pertama menulis pesan!
              </div>
            ) : (
              anonymousNotes.map((note) => (
                <article
                  key={note.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Untuk: {note.to}
                      </span>{' '}
                      · {note.tag} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatIndonesianDate(note.createdAt)}
                      </span>
                    </div>
                    {canModerate && (
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                        aria-label="Hapus pesan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    “{note.message}”
                  </p>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {/* Upload Photo Modal */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Tambah Foto Dokumentasi
              </h3>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePhotoSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Pilih File Gambar
                </label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-slate-800 hover:file:bg-slate-200 dark:file:bg-slate-800 dark:file:text-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Judul Kegiatan
                </label>
                <input
                  type="text"
                  required
                  value={photoTitle}
                  onChange={(e) => setPhotoTitle(e.target.value)}
                  placeholder="cth: Kerja Bakti Jumat Bersih"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={2}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="Ceritakan momen singkat foto ini..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!photoDataUrl}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40"
                >
                  Simpan Foto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xs"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-3xl w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-950">
              <img
                src={lightboxPhoto.imageUrl}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="absolute top-3 right-3 p-2 rounded-lg bg-slate-900/80 text-white hover:bg-slate-900"
                aria-label="Tutup pratinjau foto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <div className="text-xs font-mono tabular-nums text-slate-400">
                {formatIndonesianDate(lightboxPhoto.date)}
              </div>
              <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {lightboxPhoto.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {lightboxPhoto.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
