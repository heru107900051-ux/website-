import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  HeartPulse,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { AttendanceByDate, AttendanceStatus, Student, UserRole } from '../types/classroom';
import { getTodayIso } from '../data/seedData';
import { downloadCsv, formatIndonesianDate } from '../utils/formatters';
import { canManageStudentsAndAttendance } from '../utils/permissions';

interface StudentsAttendanceViewProps {
  students: Student[];
  attendance: AttendanceByDate;
  classNameLabel: string;
  currentRole: UserRole;
  onUpdateAttendance: (dateIso: string, studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: (dateIso: string) => void;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
  onClearAllStudents: () => void;
}

const STATUS_OPTIONS: {
  value: AttendanceStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    value: 'Hadir',
    label: 'Hadir',
    icon: Check,
    activeClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-600',
  },
  {
    value: 'Izin',
    label: 'Izin',
    icon: Clock,
    activeClass:
      'bg-amber-600 text-white border-amber-600 dark:bg-amber-600 dark:border-amber-600',
  },
  {
    value: 'Sakit',
    label: 'Sakit',
    icon: HeartPulse,
    activeClass:
      'bg-blue-600 text-white border-blue-600 dark:bg-blue-600 dark:border-blue-600',
  },
  {
    value: 'Alpha',
    label: 'Alpha',
    icon: XCircle,
    activeClass:
      'bg-red-600 text-white border-red-600 dark:bg-red-600 dark:border-red-600',
  },
];

const ROLE_CHOICES = [
  'Ketua Kelas',
  'Wakil Ketua Kelas',
  'Sekretaris 1',
  'Sekretaris 2',
  'Bendahara 1',
  'Bendahara 2',
  'Seksi Kebersihan',
  'Seksi Dokumentasi',
  'Seksi Peralatan',
  'Seksi Keamanan',
  'Anggota',
];

export function StudentsAttendanceView({
  students,
  attendance,
  classNameLabel,
  currentRole,
  onUpdateAttendance,
  onMarkAllPresent,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onClearAllStudents,
}: StudentsAttendanceViewProps) {
  const canEdit = canManageStudentsAndAttendance(currentRole);
  const [subTab, setSubTab] = useState<'absensi' | 'daftar'>('daftar');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'Semua' | 'L' | 'P'>('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [formAbsen, setFormAbsen] = useState(1);
  const [formName, setFormName] = useState('');
  const [formGender, setFormGender] = useState<'L' | 'P'>('L');
  const [formRole, setFormRole] = useState('Anggota');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Pindah'>('Aktif');

  const dayAttendance = attendance[selectedDate] || {};

  const filteredStudents = useMemo(() => {
    const sorted = [...students].sort((a, b) => a.noAbsen - b.noAbsen);
    return sorted.filter((student) => {
      const q = searchQuery.toLowerCase();
      const absenStr = String(student.noAbsen).padStart(2, '0');
      const matchesSearch =
        student.name.toLowerCase().includes(q) ||
        absenStr.includes(q) ||
        student.role.toLowerCase().includes(q);
      const matchesGender = genderFilter === 'Semua' || student.gender === genderFilter;
      return matchesSearch && matchesGender;
    });
  }, [students, searchQuery, genderFilter]);

  const activeStudents = useMemo(
    () => filteredStudents.filter((s) => s.status === 'Aktif'),
    [filteredStudents]
  );

  const attendanceCounts = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      Hadir: 0,
      Izin: 0,
      Sakit: 0,
      Alpha: 0,
    };
    const allActive = students.filter((s) => s.status === 'Aktif');
    allActive.forEach((student) => {
      const status = dayAttendance[student.id];
      if (status && counts[status] !== undefined) {
        counts[status] += 1;
      }
    });
    return counts;
  }, [students, dayAttendance]);

  const getStudentAttendanceRate = (studentId: string): number => {
    const dates = Object.keys(attendance);
    if (dates.length === 0) return 100;
    let recorded = 0;
    let present = 0;
    dates.forEach((d) => {
      const st = attendance[d]?.[studentId];
      if (st) {
        recorded += 1;
        if (st === 'Hadir') present += 1;
      }
    });
    if (recorded === 0) return 100;
    return Math.round((present / recorded) * 100);
  };

  const openAddModal = () => {
    const maxAbsen = students.reduce((max, s) => Math.max(max, s.noAbsen), 0);
    setEditingStudent(null);
    setFormAbsen(maxAbsen + 1);
    setFormName('');
    setFormGender('L');
    setFormRole('Anggota');
    setFormStatus('Aktif');
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormAbsen(student.noAbsen);
    setFormName(student.name);
    setFormGender(student.gender);
    setFormRole(student.role);
    setFormStatus(student.status);
    setModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    if (editingStudent) {
      onEditStudent({
        ...editingStudent,
        noAbsen: Math.max(1, Number(formAbsen)),
        name: formName.trim(),
        gender: formGender,
        role: formRole.trim() || 'Anggota',
        status: formStatus,
      });
    } else {
      onAddStudent({
        noAbsen: Math.max(1, Number(formAbsen)),
        name: formName.trim(),
        gender: formGender,
        role: formRole.trim() || 'Anggota',
        status: formStatus,
      });
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const sorted = [...students].sort((a, b) => a.noAbsen - b.noAbsen);
    if (subTab === 'absensi') {
      const rows: string[][] = [
        ['Tanggal', 'No. Absen', 'Nama Siswa', 'Jabatan Struktur', 'Status Kehadiran'],
        ...sorted
          .filter((s) => s.status === 'Aktif')
          .map((s) => [
            selectedDate,
            String(s.noAbsen).padStart(2, '0'),
            s.name,
            s.role,
            dayAttendance[s.id] ?? 'Belum Diisi',
          ]),
      ];
      downloadCsv(
        `absensi-${classNameLabel.replace(/\s+/g, '-').toLowerCase()}-${selectedDate}.csv`,
        rows
      );
    } else {
      const rows: string[][] = [
        ['No. Absen', 'Nama Lengkap', 'L/P', 'Jabatan Struktur', 'Status', 'Persentase Hadir'],
        ...sorted.map((s) => [
          String(s.noAbsen).padStart(2, '0'),
          s.name,
          s.gender,
          s.role,
          s.status,
          `${getStudentAttendanceRate(s.id)}%`,
        ]),
      ];
      downloadCsv(
        `daftar-siswa-${classNameLabel.replace(/\s+/g, '-').toLowerCase()}.csv`,
        rows
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('absensi')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'absensi'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Absensi Harian
          </button>
          <button
            type="button"
            onClick={() => setSubTab('daftar')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'daftar'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Daftar Siswa ({students.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canEdit && subTab === 'daftar' && students.length > 0 && (
            !confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Hapus Semua Siswa</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40">
                <span className="text-xs text-red-700 dark:text-red-300">Hapus semua?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllStudents();
                    setConfirmClearAll(false);
                  }}
                  className="px-2 py-0.5 rounded bg-red-600 text-white text-xs font-medium"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-xs bg-white dark:bg-slate-900"
                >
                  Batal
                </button>
              </div>
            )
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Ekspor CSV</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Tambah Siswa</span>
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          Mode Lihat Saja · Hanya Admin Sistem atau pengurus Struktur (Ketua, Wakil Ketua, Sekretaris 1 & 2) yang dapat mengubah data siswa atau status absensi.
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, no. absen, atau jabatan..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {subTab === 'absensi' && (
            <>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                aria-label="Pilih tanggal absensi"
                className="px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onMarkAllPresent(selectedDate)}
                  className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
                >
                  Tandai Semua Hadir
                </button>
              )}
            </>
          )}

          {subTab === 'daftar' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['Semua', 'L', 'P'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    genderFilter === g
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {g === 'Semua' ? 'Semua' : g === 'L' ? 'Putra' : 'Putri'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sub-view 1: Daily Attendance */}
      {subTab === 'absensi' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/40">
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Rekap Tanggal{' '}
              <span className="font-mono tabular-nums">{formatIndonesianDate(selectedDate)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400">
                Hadir: {attendanceCounts.Hadir}
              </span>
              <span className="text-amber-700 dark:text-amber-400">
                Izin: {attendanceCounts.Izin}
              </span>
              <span className="text-blue-700 dark:text-blue-400">
                Sakit: {attendanceCounts.Sakit}
              </span>
              <span className="text-red-700 dark:text-red-400">
                Alpha: {attendanceCounts.Alpha}
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {activeStudents.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Tidak ada data siswa aktif.
              </div>
            ) : (
              activeStudents.map((student) => {
                const currentStatus = dayAttendance[student.id];
                return (
                  <div
                    key={student.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="w-7 text-xs font-mono tabular-nums text-slate-400 shrink-0">
                        {String(student.noAbsen).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {student.role}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {canEdit ? (
                        STATUS_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const active = currentStatus === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onUpdateAttendance(selectedDate, student.id, opt.value)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? opt.activeClass
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })
                      ) : (
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                          {currentStatus ?? 'Belum Diisi'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Sub-view 2: Student Directory Table (No NIS, No Phone) */}
      {subTab === 'daftar' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Absen</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">L/P</th>
                  <th className="py-3 px-4">Jabatan Struktur</th>
                  <th className="py-3 px-4 text-right">Kehadiran</th>
                  {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canEdit ? 6 : 5}
                      className="py-10 px-4 text-center text-slate-500 dark:text-slate-400"
                    >
                      Daftar siswa kosong. Sekretaris atau Ketua Kelas dapat menambahkan siswa baru.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const rate = getStudentAttendanceRate(student.id);
                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {String(student.noAbsen).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          <div>{student.name}</div>
                          {student.status !== 'Aktif' && (
                            <span className="text-xs text-amber-600 dark:text-amber-400">
                              Status: {student.status}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {student.gender}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {student.role}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                          {rate}%
                        </td>
                        {canEdit && (
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(student)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-slate-800"
                                aria-label={`Ubah data ${student.name}`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteStudent(student.id)}
                                className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-slate-800"
                                aria-label={`Hapus siswa ${student.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal (No NIS, No Phone) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingStudent ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    No. Absen
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formAbsen}
                    onChange={(e) => setFormAbsen(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="cth: Nama Siswa"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jabatan Struktur
                  </label>
                  <select
                    value={ROLE_CHOICES.includes(formRole) ? formRole : 'Anggota'}
                    onChange={(e) => setFormRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {ROLE_CHOICES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as 'Aktif' | 'Pindah')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pindah">Pindah</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingStudent ? 'Simpan' : 'Tambahkan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
