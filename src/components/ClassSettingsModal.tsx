import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Search, X } from 'lucide-react';
import {
  ClassroomMeta,
  MemberAccount,
  OfficerRole,
  RoleAccounts,
} from '../types/classroom';
import { ADMIN_ROLE, STRUCTURE_OFFICER_ROLES } from '../utils/permissions';

interface ClassSettingsModalProps {
  meta: ClassroomMeta;
  accounts: RoleAccounts;
  memberAccounts: MemberAccount[];
  initialTab?: 'sistem' | 'anggota';
  onClose: () => void;
  onSave: (
    updatedMeta: ClassroomMeta,
    updatedAccounts: RoleAccounts,
    updatedMemberAccounts: MemberAccount[]
  ) => void;
  onResetDemo: () => void;
}

export function ClassSettingsModal({
  meta,
  accounts,
  memberAccounts,
  initialTab = 'sistem',
  onClose,
  onSave,
  onResetDemo,
}: ClassSettingsModalProps) {
  const [activeSubTab, setActiveSubTab] = useState<'sistem' | 'anggota'>(
    initialTab
  );
  const [form, setForm] = useState<ClassroomMeta>(meta);
  const [editAccounts, setEditAccounts] = useState<RoleAccounts>(accounts);
  const [editMembers, setEditMembers] = useState<MemberAccount[]>(memberAccounts);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [memberSearch, setMemberSearch] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    const sorted = [...editMembers].sort((a, b) => a.noAbsen - b.noAbsen);
    if (!q) return sorted;
    return sorted.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        String(m.noAbsen).padStart(2, '0').includes(q)
    );
  }, [editMembers, memberSearch]);

  const handleAccountField = (
    role: OfficerRole,
    field: 'username' | 'pin',
    value: string
  ) => {
    setEditAccounts((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [field]: value,
      },
    }));
  };

  const handleMemberField = (
    id: string,
    field: 'username' | 'password',
    value: string
  ) => {
    setEditMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleMemberActiveToggle = (id: string) => {
    setEditMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, active: !m.active } : m))
    );
  };

  const toggleRevealSecret = (key: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form, editAccounts, editMembers);
    onClose();
  };

  const renderOfficerCard = (role: OfficerRole) => {
    const acc = editAccounts[role];
    const isRevealed = Boolean(revealedSecrets[`officer-${role}`]);
    return (
      <div
        key={role}
        className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {acc.label}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {acc.category === 'Admin' ? 'Admin Sistem' : 'Struktur Kelas'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
              Username
            </label>
            <input
              type="text"
              required
              value={acc.username}
              onChange={(e) =>
                handleAccountField(role, 'username', e.target.value)
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
              PIN
            </label>
            <div className="relative flex items-center">
              <input
                type={isRevealed ? 'text' : 'password'}
                required
                minLength={4}
                value={acc.pin}
                onChange={(e) =>
                  handleAccountField(role, 'pin', e.target.value)
                }
                className="w-full pl-2.5 pr-7 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => toggleRevealSecret(`officer-${role}`)}
                className="absolute right-1.5 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label={isRevealed ? 'Sembunyikan PIN' : 'Lihat PIN'}
              >
                {isRevealed ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Pengaturan Admin & Manajemen Akun
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kelola identitas kelas, akun Admin/Struktur, serta username & password Anggota.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Tutup modal pengaturan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Sub-tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveSubTab('sistem')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'sistem'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Identitas, Admin & Struktur
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('anggota')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'anggota'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Akun Anggota ({editMembers.length})
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeSubTab === 'sistem' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Kelas
                  </label>
                  <input
                    type="text"
                    required
                    value={form.className}
                    onChange={(e) => setForm({ ...form, className: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    required
                    value={form.academicYear}
                    onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    required
                    value={form.schoolName}
                    onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Iuran Kas Mingguan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={form.weeklyFeeAmount}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        weeklyFeeAmount: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Wali Kelas (Di Luar 40 Siswa)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.homeroomTeacher}
                    onChange={(e) =>
                      setForm({ ...form, homeroomTeacher: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Motto Kelas
                  </label>
                  <input
                    type="text"
                    value={form.motto}
                    onChange={(e) => setForm({ ...form, motto: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Separated Account Management: Admin Sistem vs Struktur Kelas */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    1. Akun Admin Sistem (Di Luar Struktur 40 Siswa)
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-2.5">
                    PIN disembunyikan secara default. Admin memiliki kendali penuh atas pengaturan dan semua akun.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renderOfficerCard(ADMIN_ROLE)}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    2. Akun Pengurus Struktur Kelas (6 Jabatan Inti)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {STRUCTURE_OFFICER_ROLES.map((role) => renderOfficerCard(role))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeSubTab === 'anggota' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Daftar Akun Anggota ({editMembers.length} Siswa Terkonfigurasi)
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Username dan password sudah diatur untuk setiap anggota dan disembunyikan secara default.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Cari nama, absen, username..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                {filteredMembers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Tidak ada akun anggota yang cocok dengan pencarian.
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isRevealed = Boolean(revealedSecrets[`member-${member.id}`]);
                    return (
                      <div
                        key={member.id}
                        className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                      >
                        <div className="min-w-0 md:w-48 shrink-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            <span className="font-mono text-slate-400 mr-1.5">
                              {String(member.noAbsen).padStart(2, '0')}
                            </span>
                            {member.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleMemberActiveToggle(member.id)}
                            className={`mt-1 text-[11px] font-medium ${
                              member.active
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {member.active ? 'Aktif · Klik nonaktifkan' : 'Nonaktif · Klik aktifkan'}
                          </button>
                        </div>

                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                              Username
                            </label>
                            <input
                              type="text"
                              required
                              value={member.username}
                              onChange={(e) =>
                                handleMemberField(member.id, 'username', e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                              Password
                            </label>
                            <div className="relative flex items-center">
                              <input
                                type={isRevealed ? 'text' : 'password'}
                                required
                                minLength={4}
                                value={member.password}
                                onChange={(e) =>
                                  handleMemberField(member.id, 'password', e.target.value)
                                }
                                className="w-full pl-2.5 pr-7 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                              />
                              <button
                                type="button"
                                onClick={() => toggleRevealSecret(`member-${member.id}`)}
                                className="absolute right-1.5 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                aria-label={isRevealed ? 'Sembunyikan password' : 'Lihat password'}
                              >
                                {isRevealed ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset ke 40 Slot Awal</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-600 dark:text-red-400">
                  Yakin reset data?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    onClose();
                  }}
                  className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs"
                >
                  Batal
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
