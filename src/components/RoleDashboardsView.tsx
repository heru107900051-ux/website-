import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  KeyRound,
  Lock,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ActiveTab,
  AttendanceStatus,
  CashTransaction,
  ClassroomState,
  MemberAccount,
  UserRole,
} from '../types/classroom';
import { getTodayDayName, getTodayIso } from '../data/seedData';
import { downloadCsv, formatIndonesianDate, formatRupiah } from '../utils/formatters';
import {
  ADMIN_ROLE,
  ROLE_LABELS,
  STRUCTURE_OFFICER_ROLES,
  canManageSettings,
  isAdminRole,
  isLeaderRole,
  isMemberRole,
  isSecretaryRole,
  isTreasurerRole,
} from '../utils/permissions';

interface RoleDashboardsViewProps {
  role: UserRole;
  activeMember: MemberAccount | null;
  state: ClassroomState;
  onNavigate: (tab: ActiveTab) => void;
  onOpenSettings: (initialTab?: 'sistem' | 'anggota') => void;
  onOpenNotifications: () => void;
  onUpdateAttendance: (dateIso: string, studentId: string, status: AttendanceStatus) => void;
  onToggleWeeklyDue: (studentId: string) => void;
  onAddTransaction: (tx: Omit<CashTransaction, 'id'>) => void;
  onChangeOwnMemberPassword: (
    memberId: string,
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
}

export function RoleDashboardsView({
  role,
  activeMember,
  state,
  onNavigate,
  onOpenSettings,
  onOpenNotifications,
  onUpdateAttendance,
  onToggleWeeklyDue,
  onAddTransaction,
  onChangeOwnMemberPassword,
}: RoleDashboardsViewProps) {
  const [quickTxType, setQuickTxType] = useState<'Masuk' | 'Keluar'>('Masuk');
  const [quickTxCategory, setQuickTxCategory] = useState('Iuran Mingguan');
  const [quickTxDesc, setQuickTxDesc] = useState('');
  const [quickTxAmount, setQuickTxAmount] = useState('');

  const [currPwd, setCurrPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const todayIso = getTodayIso();
  const todayDay = getTodayDayName();
  const activeStudents = useMemo(
    () =>
      state.students
        .filter((s) => s.status === 'Aktif')
        .sort((a, b) => a.noAbsen - b.noAbsen),
    [state.students]
  );

  const todayAttendance = state.attendance[todayIso] || {};
  const attendanceStats = useMemo(() => {
    const counts = { Hadir: 0, Izin: 0, Sakit: 0, Alpha: 0, Belum: 0 };
    activeStudents.forEach((s) => {
      const st = todayAttendance[s.id];
      if (!st) counts.Belum += 1;
      else counts[st] += 1;
    });
    const rate =
      activeStudents.length > 0
        ? Math.round((counts.Hadir / activeStudents.length) * 100)
        : 0;
    return { ...counts, rate };
  }, [activeStudents, todayAttendance]);

  const studentsNotPresentToday = useMemo(
    () =>
      activeStudents.filter((s) => {
        const st = todayAttendance[s.id];
        return st && st !== 'Hadir';
      }),
    [activeStudents, todayAttendance]
  );

  const treasuryStats = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    state.transactions.forEach((tx) => {
      if (tx.type === 'Masuk') totalIn += tx.amount;
      else totalOut += tx.amount;
    });
    const unpaidStudents = activeStudents.filter(
      (s) => !state.weeklyDuesPaidIds.includes(s.id)
    );
    const paidPct =
      activeStudents.length > 0
        ? Math.round((state.weeklyDuesPaidIds.length / activeStudents.length) * 100)
        : 0;
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
      unpaidStudents,
      paidPct,
    };
  }, [state.transactions, state.weeklyDuesPaidIds, activeStudents]);

  const activeTasks = state.tasks.filter((t) => t.status !== 'Selesai');
  const totalTaskHistoryCount = useMemo(
    () => state.tasks.reduce((sum, t) => sum + (t.history?.length ?? 0), 0),
    [state.tasks]
  );
  const todayPiket = state.piket.find((p) => p.day === todayDay);
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  const activeMemberStudent = useMemo(() => {
    if (!activeMember) return null;
    return (
      state.students.find((s) => s.id === activeMember.studentId) ?? null
    );
  }, [activeMember, state.students]);

  const memberPersonalStats = useMemo(() => {
    if (!activeMember) return null;
    const dates = Object.keys(state.attendance);
    let recorded = 0;
    let present = 0;
    dates.forEach((d) => {
      const st = state.attendance[d]?.[activeMember.studentId];
      if (st) {
        recorded += 1;
        if (st === 'Hadir') present += 1;
      }
    });
    const rate = recorded > 0 ? Math.round((present / recorded) * 100) : 100;
    const todayStatus = todayAttendance[activeMember.studentId] ?? 'Belum Diisi';
    const isDuePaid = state.weeklyDuesPaidIds.includes(activeMember.studentId);
    const myPiketDays = state.piket.filter((p) =>
      p.studentIds.includes(activeMember.studentId)
    );
    const completedTaskCount = state.tasks.filter((t) =>
      t.completedByIds.includes(activeMember.studentId)
    ).length;

    return {
      rate,
      todayStatus,
      isDuePaid,
      myPiketDays,
      completedTaskCount,
    };
  }, [
    activeMember,
    state.attendance,
    state.weeklyDuesPaidIds,
    state.piket,
    state.tasks,
    todayAttendance,
  ]);

  const handleQuickTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(quickTxAmount);
    if (!quickTxDesc.trim() || !amt || amt <= 0) return;
    onAddTransaction({
      date: todayIso,
      type: quickTxType,
      category: quickTxCategory.trim() || 'Operasional',
      description: quickTxDesc.trim(),
      amount: amt,
      recordedBy: ROLE_LABELS[role],
    });
    setQuickTxDesc('');
    setQuickTxAmount('');
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    if (newPwd.trim().length < 4) {
      setPwdFeedback({
        type: 'err',
        text: 'Password baru minimal 4 karakter.',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdFeedback({
        type: 'err',
        text: 'Konfirmasi password baru tidak cocok.',
      });
      return;
    }
    const res = onChangeOwnMemberPassword(activeMember.id, currPwd, newPwd.trim());
    if (res.ok) {
      setCurrPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdFeedback({
        type: 'ok',
        text: 'Password akun Anggota berhasil diperbarui.',
      });
    } else {
      setPwdFeedback({
        type: 'err',
        text: res.error ?? 'Gagal memperbarui password.',
      });
    }
  };

  const handleExportAttendanceSummary = () => {
    const dates = Object.keys(state.attendance).sort();
    const rows: string[][] = [
      ['No. Absen', 'Nama Siswa', ...dates],
      ...activeStudents.map((s) => [
        String(s.noAbsen).padStart(2, '0'),
        s.name,
        ...dates.map((d) => state.attendance[d]?.[s.id] ?? '-'),
      ]),
    ];
    downloadCsv(
      `rekap-absensi-${state.meta.className.replace(/\s+/g, '-').toLowerCase()}.csv`,
      rows
    );
  };

  const handleExportTreasury = () => {
    const rows: string[][] = [
      ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Dicatat Oleh', 'Nominal'],
      ...state.transactions.map((tx) => [
        tx.date,
        tx.type,
        tx.category,
        tx.description,
        tx.recordedBy ?? '-',
        String(tx.amount),
      ]),
    ];
    downloadCsv(
      `laporan-kas-${state.meta.className.replace(/\s+/g, '-').toLowerCase()}.csv`,
      rows
    );
  };

  const handleExportAdminBackup = () => {
    const safePayload = {
      exportedAt: new Date().toISOString(),
      meta: state.meta,
      students: state.students,
      attendance: state.attendance,
      schedule: state.schedule,
      piket: state.piket,
      tasks: state.tasks,
      transactions: state.transactions,
      weeklyDuesPaidIds: state.weeklyDuesPaidIds,
      announcements: state.announcements,
      notifications: state.notifications,
    };
    const blob = new Blob([JSON.stringify(safePayload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-${state.meta.className.replace(/\s+/g, '-').toLowerCase()}-${todayIso}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (role === 'tamu') {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center max-w-xl mx-auto">
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Masuk Akun untuk Membuka Dasbor
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Silakan masuk menggunakan akun Anggota (username & password), akun Struktur Kelas, atau Admin Kelas.
        </p>
      </div>
    );
  }

  /* ==================== ANGGOTA KELAS PERSONAL DASHBOARD ==================== */
  if (isMemberRole(role) && activeMember && memberPersonalStats) {
    return (
      <div className="space-y-6">
        <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <User className="w-4 h-4" />
              <span>
                Akun Anggota · Absen {String(activeMember.noAbsen).padStart(2, '0')} · {activeMemberStudent?.role ?? 'Anggota'}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Dasbor {activeMember.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pantau catatan kehadiran pribadi, status iuran kas minggu ini, jadwal piket, serta progres pengumpulan tugas Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span>Notifikasi ({unreadNotifs})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('community')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
            >
              <span>Kirim Pesan Anonim</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kehadiran Pribadi
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {memberPersonalStats.rate}%
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Hari ini: {memberPersonalStats.todayStatus}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Iuran Kas Minggu Ini
            </div>
            <div
              className={`mt-2 font-display text-2xl font-semibold ${
                memberPersonalStats.isDuePaid
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {memberPersonalStats.isDuePaid ? 'Lunas' : 'Belum Lunas'}
            </div>
            <div className="mt-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Tarif: {formatRupiah(state.meta.weeklyFeeAmount)}/minggu
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Jadwal Piket Saya
            </div>
            <div className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {memberPersonalStats.myPiketDays.length > 0
                ? memberPersonalStats.myPiketDays.map((p) => p.day).join(', ')
                : 'Tidak Ada'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
              {memberPersonalStats.myPiketDays[0]?.focusArea ?? 'Cek jadwal piket kelas'}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tugas Dikumpulkan
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {memberPersonalStats.completedTaskCount}/{state.tasks.length}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeTasks.length} tugas aktif kelas
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Personal Task Checklist & Read-only Class Info */}
          <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Status Tugas Saya ({state.tasks.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantau tugas yang sudah dan belum Anda kumpulkan
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
              >
                Buka Modul Tugas
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.tasks.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Belum ada tugas kelas.
                </div>
              ) : (
                state.tasks.map((task) => {
                  const submitted = task.completedByIds.includes(
                    activeMember.studentId
                  );
                  return (
                    <div
                      key={task.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {task.subject} · Tenggat{' '}
                          <span className="font-mono tabular-nums">
                            {formatIndonesianDate(task.dueDate)}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          submitted
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {submitted ? 'Sudah Mengumpulkan' : 'Belum Tercatat'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right: Member Account Profile & Self Password Update */}
          <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 self-start space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Akun Anggota & Keamanan Password
              </h2>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeMember.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Username</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  @{activeMember.username}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">No. Absen</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {String(activeMember.noAbsen).padStart(2, '0')}
                </span>
              </div>
            </div>

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-3">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Ubah Password Akun Saya
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password Saat Ini
                </label>
                <input
                  type="password"
                  required
                  value={currPwd}
                  onChange={(e) => {
                    setCurrPwd(e.target.value);
                    setPwdFeedback(null);
                  }}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPwd}
                  onChange={(e) => {
                    setNewPwd(e.target.value);
                    setPwdFeedback(null);
                  }}
                  placeholder="Minimal 4 karakter"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPwd}
                  onChange={(e) => {
                    setConfirmPwd(e.target.value);
                    setPwdFeedback(null);
                  }}
                  placeholder="Ulangi password baru"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              {pwdFeedback && (
                <p
                  className={`text-xs ${
                    pwdFeedback.type === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {pwdFeedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
              >
                Simpan Password Baru
              </button>
            </form>
          </section>
        </div>
      </div>
    );
  }

  const isAdmin = isAdminRole(role);
  const isLeader = isLeaderRole(role);
  const isSecretary = isSecretaryRole(role);
  const isTreasurer = isTreasurerRole(role);
  const activeMemberAccountsCount = state.memberAccounts.filter((m) => m.active).length;

  return (
    <div className="space-y-6">
      {/* Role Header Banner */}
      <section className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            {isAdmin ? <Shield className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            <span>
              {isAdmin
                ? `Admin Sistem · Di Luar Struktur ${activeStudents.length} Siswa`
                : `Struktur Kelas · ${ROLE_LABELS[role]} · ${state.meta.className} (${activeStudents.length} Siswa)`}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Dasbor {ROLE_LABELS[role]}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin &&
              'Kelola pengaturan identitas kelas, akun Admin & Struktur, akun Anggota (username & password), cadangan data, serta supervisi seluruh modul.'}
            {isLeader &&
              'Pantau kedisiplinan 40 siswa, kelengkapan tugas, status kas, notifikasi kelas, dan koordinasi struktur pengurus.'}
            {isSecretary &&
              'Kelola presensi harian, daftar 40 siswa, jadwal pelajaran, piket kebersihan, serta progres & riwayat tugas.'}
            {isTreasurer &&
              'Catat pemasukan dan pengeluaran kas secara transparan serta kelola checklist iuran mingguan 40 siswa.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Bell className="w-4 h-4" />
            <span>Kirim Notifikasi ({unreadNotifs})</span>
          </button>

          {canManageSettings(role) && (
            <>
              <button
                type="button"
                onClick={handleExportAdminBackup}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Backup Data JSON</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSettings('sistem')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4" />
                <span>Pengaturan & Akun</span>
              </button>
            </>
          )}

          {isSecretary && (
            <button
              type="button"
              onClick={handleExportAttendanceSummary}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Rekap Absensi</span>
            </button>
          )}

          {isTreasurer && (
            <button
              type="button"
              onClick={handleExportTreasury}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Laporan Kas</span>
            </button>
          )}
        </div>
      </section>

      {/* ==================== ADMIN SISTEM DASHBOARD ==================== */}
      {isAdmin && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Akun Sistem
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {1 + STRUCTURE_OFFICER_ROLES.length + state.memberAccounts.length} Akun
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                1 Admin · {STRUCTURE_OFFICER_ROLES.length} Struktur · {activeMemberAccountsCount} Anggota
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Data Siswa Terdaftar
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {activeStudents.length} Siswa
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {attendanceStats.rate}% hadir hari ini
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Saldo Kas Teraudit
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatRupiah(treasuryStats.balance)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {state.transactions.length} transaksi tercatat
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Log Riwayat & Notifikasi
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {totalTaskHistoryCount + state.notifications.length}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {totalTaskHistoryCount} log tugas · {state.notifications.length} notifikasi
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Separated Account Matrix (Admin vs Struktur vs Anggota) */}
            <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Pemisahan Akun Admin, Struktur & Anggota
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    PIN & password tetap tersembunyi. Kelola melalui menu Pengaturan Admin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSettings('anggota')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
                >
                  Kelola Akun Anggota
                </button>
              </div>

              <div className="p-5 space-y-5">
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    1. Akun Admin Sistem (Non-Struktur Siswa)
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                    <div className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {state.accounts[ADMIN_ROLE].label}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Pengaturan kelas, akun, PIN/password, reset & audit data
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                          @{state.accounts[ADMIN_ROLE].username}
                        </div>
                        <div className="text-[11px] text-slate-400">PIN Tersembunyi</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    2. Akun Pengurus Struktur Kelas ({STRUCTURE_OFFICER_ROLES.length} Jabatan)
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                    {STRUCTURE_OFFICER_ROLES.map((r) => {
                      const acc = state.accounts[r];
                      return (
                        <div
                          key={r}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {acc.label}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              Jabatan Struktur Organisasi Kelas
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                              @{acc.username}
                            </div>
                            <div className="text-[11px] text-slate-400">PIN Tersembunyi</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    <span>3. Akun Anggota Kelas ({state.memberAccounts.length} Siswa)</span>
                    <button
                      type="button"
                      onClick={() => onOpenSettings('anggota')}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Lihat & Edit Semua ({state.memberAccounts.length})
                    </button>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 max-h-56 overflow-y-auto">
                    {state.memberAccounts.slice(0, 8).map((m) => (
                      <div
                        key={m.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-slate-400 mr-2">
                            {String(m.noAbsen).padStart(2, '0')}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {m.name}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono text-slate-700 dark:text-slate-300 mr-2">
                            @{m.username}
                          </span>
                          <span className="text-slate-400">
                            {m.active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Right: Full Admin Supervision Links */}
            <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden self-start">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Supervisi Penuh Sistem Kelas
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Akses pengelolaan langsung untuk setiap modul kelas
                </p>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Data 40 Siswa & Absensi
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeStudents.length} siswa aktif terdaftar
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('schedule')}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <CalendarDays className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Jadwal Pelajaran & Piket
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {state.schedule.length} sesi pelajaran tersusun
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Tugas & Riwayat Lengkap
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeTasks.length} tugas aktif · {totalTaskHistoryCount} log riwayat
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('treasury')}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Audit Kas & Iuran Kelas
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Saldo {formatRupiah(treasuryStats.balance)}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Struktur Kelas, Galeri & Pesan
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {state.gallery.length} foto · {state.anonymousNotes.length} pesan anonim
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </section>
          </div>
        </>
      )}

      {/* ==================== KETUA & WAKIL KETUA (STRUKTUR) DASHBOARD ==================== */}
      {isLeader && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kehadiran Hari Ini
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {attendanceStats.rate}%
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {attendanceStats.Hadir}/{activeStudents.length} hadir
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kelancaran Kas Minggu Ini
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {treasuryStats.paidPct}%
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {treasuryStats.unpaidStudents.length} siswa belum menyetor
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tugas Aktif Kelas
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {activeTasks.length}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Perlu dipantau pengumpulannya
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Notifikasi Belum Dibaca
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {unreadNotifs}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {state.anonymousNotes.length} pesan anonim masuk
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monitoring Kehadiran & Piket ({todayDay})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Siswa berhalangan hadir hari ini dan regu piket yang bertugas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
                >
                  Buka Absensi
                </button>
              </div>

              <div className="p-5 space-y-5">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Siswa Tidak Hadir Hari Ini ({studentsNotPresentToday.length})
                  </div>
                  {studentsNotPresentToday.length === 0 ? (
                    <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Seluruh siswa aktif tercatat hadir hari ini.</span>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                      {studentsNotPresentToday.map((s) => (
                        <div
                          key={s.id}
                          className="px-4 py-2.5 flex items-center justify-between text-sm"
                        >
                          <div>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {s.name}
                            </span>
                            <span className="ml-2 text-xs font-mono text-slate-400">
                              Absen {String(s.noAbsen).padStart(2, '0')}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                            {todayAttendance[s.id]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    <span>Petugas Piket Hari {todayDay}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('schedule')}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Atur Piket
                    </button>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                    Area: {todayPiket?.focusArea ?? '-'}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(todayPiket?.studentIds ?? []).map((id) => {
                      const st = state.students.find((x) => x.id === id);
                      if (!st) return null;
                      return (
                        <span
                          key={id}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200"
                        >
                          {st.name}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Kontrol Struktur · {ROLE_LABELS[role]}
                </h2>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Daftar {activeStudents.length} Siswa & Absensi
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Lengkapi nama siswa, atur jabatan struktur, dan cek kehadiran
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('treasury')}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Pengawasan Kas Kelas ({formatRupiah(treasuryStats.balance)})
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {role === 'ketua'
                          ? 'Audit mutasi dan kelola status kas kelas'
                          : 'Pantau transparansi mutasi dan iuran kelas'}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Tugas & Riwayat Lengkap
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeTasks.length} tugas sedang berjalan
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('community')}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Struktur Kelas, Galeri & Pesan Anonim
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Tinjau struktur pengurus dan moderasi pesan kelas
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </section>
          </div>
        </>
      )}

      {/* ==================== SEKRETARIS 1 & 2 (STRUKTUR) DASHBOARD ==================== */}
      {isSecretary && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Hadir Hari Ini
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {attendanceStats.Hadir}/{activeStudents.length}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Izin & Sakit
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                {attendanceStats.Izin + attendanceStats.Sakit}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Alpha / Belum Diisi
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-red-700 dark:text-red-400 tabular-nums">
                {attendanceStats.Alpha + attendanceStats.Belum}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tugas Aktif
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {activeTasks.length}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Presensi Cepat 40 Siswa ({formatIndonesianDate(todayIso)})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ubah status siswa langsung atau buka halaman daftar siswa
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('students')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Kelola 40 Siswa</span>
                </button>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-96 overflow-y-auto">
                {activeStudents.map((student) => {
                  const st = todayAttendance[student.id];
                  return (
                    <div
                      key={student.id}
                      className="px-5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          <span className="font-mono text-xs text-slate-400 mr-2">
                            {String(student.noAbsen).padStart(2, '0')}
                          </span>
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {student.role}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpha'] as AttendanceStatus[]).map(
                          (opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                onUpdateAttendance(todayIso, student.id, opt)
                              }
                              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                st === opt
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {opt}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden self-start">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Progres Pengumpulan Tugas
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Kelola Tugas
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {state.tasks.map((task) => {
                  const pct = Math.round(
                    (task.completedByIds.length / (activeStudents.length || 1)) * 100
                  );
                  return (
                    <div key={task.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {task.completedByIds.length}/{activeStudents.length}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {task.subject} · {task.status}
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </>
      )}

      {/* ==================== BENDAHARA 1 & 2 (STRUKTUR) DASHBOARD ==================== */}
      {isTreasurer && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Saldo Kas Kelas
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatRupiah(treasuryStats.balance)}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Pemasukan
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                +{formatRupiah(treasuryStats.totalIn)}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Pengeluaran
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-red-700 dark:text-red-400 tabular-nums">
                -{formatRupiah(treasuryStats.totalOut)}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Iuran Minggu Ini
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                {treasuryStats.paidPct}% Lunas
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {treasuryStats.unpaidStudents.length} dari {activeStudents.length} belum bayar
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 space-y-6">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Input Cepat Transaksi Kas ({ROLE_LABELS[role]})
                </h2>
                <form onSubmit={handleQuickTransaction} className="mt-4 space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Jenis
                      </label>
                      <select
                        value={quickTxType}
                        onChange={(e) =>
                          setQuickTxType(e.target.value as 'Masuk' | 'Keluar')
                        }
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        <option value="Masuk">Pemasukan</option>
                        <option value="Keluar">Pengeluaran</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Nominal (Rp)
                      </label>
                      <input
                        type="number"
                        required
                        min={500}
                        step={500}
                        value={quickTxAmount}
                        onChange={(e) => setQuickTxAmount(e.target.value)}
                        placeholder="20000"
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Kategori
                      </label>
                      <input
                        type="text"
                        required
                        value={quickTxCategory}
                        onChange={(e) => setQuickTxCategory(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Keterangan
                      </label>
                      <input
                        type="text"
                        required
                        value={quickTxDesc}
                        onChange={(e) => setQuickTxDesc(e.target.value)}
                        placeholder="cth: Setoran kas mingguan"
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Simpan Transaksi Hari Ini</span>
                  </button>
                </form>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Mutasi Terakhir
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('treasury')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Lihat Buku Kas Lengkap
                  </button>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {state.transactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {tx.description}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {tx.category} · {formatIndonesianDate(tx.date)}
                          {tx.recordedBy ? ` · ${tx.recordedBy}` : ''}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums shrink-0 ${
                          tx.type === 'Masuk'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {tx.type === 'Masuk' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {formatRupiah(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden self-start">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Tagihan Iuran Minggu Ini ({formatRupiah(state.meta.weeklyFeeAmount)})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Klik "Tandai Lunas" saat siswa menyerahkan iuran mingguan
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[480px] overflow-y-auto">
                {treasuryStats.unpaidStudents.length === 0 ? (
                  <div className="p-8 text-center text-sm text-emerald-700 dark:text-emerald-400">
                    Seluruh siswa sudah melunasi iuran kas minggu ini.
                  </div>
                ) : (
                  treasuryStats.unpaidStudents.map((student) => (
                    <div
                      key={student.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {student.name}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          Absen {String(student.noAbsen).padStart(2, '0')} · {student.role}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleWeeklyDue(student.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
                      >
                        Tandai Lunas
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
