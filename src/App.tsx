/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { RoleDashboardsView } from './components/RoleDashboardsView';
import { StudentsAttendanceView } from './components/StudentsAttendanceView';
import { SchedulePiketView } from './components/SchedulePiketView';
import { TasksView } from './components/TasksView';
import { TreasuryView } from './components/TreasuryView';
import { StructureGalleryView } from './components/StructureGalleryView';
import { ClassSettingsModal } from './components/ClassSettingsModal';
import { RoleSwitchModal } from './components/RoleSwitchModal';
import { NotificationPanel } from './components/NotificationPanel';
import {
  DEFAULT_ROLE_ACCOUNTS,
  buildMemberAccountsFromStudents,
  createInitialClassroomState,
  getTodayIso,
} from './data/seedData';
import {
  ActiveTab,
  Announcement,
  AnonymousNote,
  AttendanceStatus,
  CashTransaction,
  ClassNotification,
  ClassroomMeta,
  ClassroomState,
  DayOfWeek,
  GalleryPhoto,
  MemberAccount,
  NotificationCategory,
  PiketGroup,
  RoleAccounts,
  ScheduleItem,
  Student,
  TaskHistoryEntry,
  TaskItem,
  TaskStatus,
  UserRole,
} from './types/classroom';
import {
  ROLE_LABELS,
  canManageAnnouncements,
  canManageScheduleAndPiket,
  canManageSettings,
  canManageStudentsAndAttendance,
  canManageTasks,
  canManageTreasury,
  canModerateCommunity,
  canSendAnonymousNotes,
  canSendNotifications,
} from './utils/permissions';
import { formatIndonesianDate, formatRupiah } from './utils/formatters';

const STORAGE_KEY = 'ruangkelas_state_v3';
const THEME_KEY = 'ruangkelas_theme_v1';
const ROLE_SESSION_KEY = 'ruangkelas_role_v2';
const MEMBER_SESSION_KEY = 'ruangkelas_member_v1';

function getNowClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getCurrentTimeStamp(): string {
  return `${getTodayIso()} · ${getNowClock()}`;
}

function loadInitialState(): ClassroomState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ClassroomState>;
      if (parsed && parsed.meta && Array.isArray(parsed.students)) {
        const base = createInitialClassroomState();
        const mergedAccounts: RoleAccounts = { ...DEFAULT_ROLE_ACCOUNTS };
        if (parsed.accounts) {
          (Object.keys(DEFAULT_ROLE_ACCOUNTS) as (keyof RoleAccounts)[]).forEach(
            (k) => {
              if (parsed.accounts?.[k]) {
                mergedAccounts[k] = {
                  ...DEFAULT_ROLE_ACCOUNTS[k],
                  ...parsed.accounts[k],
                  category: DEFAULT_ROLE_ACCOUNTS[k].category,
                };
              }
            }
          );
        }
        const memberAccounts =
          Array.isArray(parsed.memberAccounts) && parsed.memberAccounts.length > 0
            ? parsed.memberAccounts
            : buildMemberAccountsFromStudents(parsed.students);

        return {
          ...base,
          ...parsed,
          accounts: mergedAccounts,
          memberAccounts,
          notifications: parsed.notifications ?? base.notifications,
        };
      }
    }
  } catch {
    // Fallback to initial seed data
  }
  return createInitialClassroomState();
}

function loadInitialMemberId(): string | null {
  try {
    return sessionStorage.getItem(MEMBER_SESSION_KEY) || null;
  } catch {
    return null;
  }
}

function loadInitialRole(hasMemberId: boolean): UserRole {
  try {
    const saved = sessionStorage.getItem(ROLE_SESSION_KEY) as UserRole | null;
    if (
      saved === 'tamu' ||
      saved === 'admin' ||
      saved === 'ketua' ||
      saved === 'wakil' ||
      saved === 'sekretaris1' ||
      saved === 'sekretaris2' ||
      saved === 'bendahara1' ||
      saved === 'bendahara2'
    ) {
      return saved;
    }
    if (saved === 'anggota' && hasMemberId) {
      return 'anggota';
    }
  } catch {
    // Ignore sessionStorage errors
  }
  return 'tamu';
}

export default function App() {
  const [state, setState] = useState<ClassroomState>(loadInitialState);
  const [loggedInMemberId, setLoggedInMemberId] = useState<string | null>(
    loadInitialMemberId
  );
  const [currentRole, setCurrentRole] = useState<UserRole>(() =>
    loadInitialRole(Boolean(loadInitialMemberId()))
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'sistem' | 'anggota'>('sistem');
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const activeMember: MemberAccount | null = useMemo(() => {
    if (currentRole !== 'anggota' || !loggedInMemberId) return null;
    return (
      state.memberAccounts.find(
        (m) => m.id === loggedInMemberId && m.active
      ) ?? null
    );
  }, [currentRole, loggedInMemberId, state.memberAccounts]);

  useEffect(() => {
    if (currentRole === 'anggota' && !activeMember) {
      setCurrentRole('tamu');
      setLoggedInMemberId(null);
      if (activeTab === 'role_dashboard') {
        setActiveTab('overview');
      }
    }
  }, [currentRole, activeMember, activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      sessionStorage.setItem(ROLE_SESSION_KEY, currentRole);
      if (loggedInMemberId) {
        sessionStorage.setItem(MEMBER_SESSION_KEY, loggedInMemberId);
      } else {
        sessionStorage.removeItem(MEMBER_SESSION_KEY);
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, [currentRole, loggedInMemberId]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const buildNotification = (
    title: string,
    message: string,
    category: NotificationCategory,
    targetTab: ActiveTab,
    senderOverride?: string
  ): ClassNotification => ({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    message,
    category,
    senderRole: senderOverride ?? ROLE_LABELS[currentRole],
    createdAt: getCurrentTimeStamp(),
    read: false,
    targetTab,
  });

  const buildTaskHistoryEntry = (
    action: string,
    detail: string
  ): TaskHistoryEntry => ({
    id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: getTodayIso(),
    time: getNowClock(),
    actor:
      currentRole === 'anggota' && activeMember
        ? activeMember.name
        : ROLE_LABELS[currentRole],
    action,
    detail,
  });

  const handleSelectSession = (
    nextRole: UserRole,
    memberId: string | null = null
  ) => {
    setCurrentRole(nextRole);
    setLoggedInMemberId(nextRole === 'anggota' ? memberId : null);
    if (nextRole === 'tamu' && activeTab === 'role_dashboard') {
      setActiveTab('overview');
    } else if (nextRole !== 'tamu') {
      setActiveTab('role_dashboard');
    }
  };

  const openSettingsModal = (tab: 'sistem' | 'anggota' = 'sistem') => {
    setSettingsInitialTab(tab);
    setSettingsOpen(true);
  };

  // Settings & Accounts (Admin only)
  const handleUpdateMetaAndAccounts = (
    meta: ClassroomMeta,
    accounts: RoleAccounts,
    memberAccounts: MemberAccount[]
  ) => {
    if (!canManageSettings(currentRole)) return;
    const notif = buildNotification(
      'Pengaturan & Akun Diperbarui',
      'Identitas kelas atau konfigurasi akun Admin, Struktur, dan Anggota telah diperbarui.',
      'Pengumuman',
      'overview'
    );
    setState((prev) => ({
      ...prev,
      meta,
      accounts,
      memberAccounts,
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleResetDemo = () => {
    if (!canManageSettings(currentRole)) return;
    setState(createInitialClassroomState());
  };

  // Member Self-Service Password Update
  const handleChangeOwnMemberPassword = (
    memberId: string,
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; error?: string } => {
    if (currentRole !== 'anggota' || !activeMember || activeMember.id !== memberId) {
      return { ok: false, error: 'Sesi anggota tidak valid.' };
    }
    if (activeMember.password !== currentPassword) {
      return { ok: false, error: 'Password saat ini tidak sesuai.' };
    }
    setState((prev) => ({
      ...prev,
      memberAccounts: prev.memberAccounts.map((m) =>
        m.id === memberId ? { ...m, password: newPassword } : m
      ),
    }));
    return { ok: true };
  };

  // Attendance & Students
  const handleUpdateAttendance = (
    dateIso: string,
    studentId: string,
    status: AttendanceStatus
  ) => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    setState((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [dateIso]: {
          ...(prev.attendance[dateIso] || {}),
          [studentId]: status,
        },
      },
    }));
  };

  const handleMarkAllPresent = (dateIso: string) => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    const notif = buildNotification(
      'Absensi Harian Ditandai Hadir Semua',
      `Seluruh siswa aktif pada ${formatIndonesianDate(dateIso)} telah ditandai hadir.`,
      'Absensi',
      'students'
    );
    setState((prev) => {
      const nextDay: Record<string, AttendanceStatus> = {
        ...(prev.attendance[dateIso] || {}),
      };
      prev.students
        .filter((s) => s.status === 'Aktif')
        .forEach((s) => {
          nextDay[s.id] = 'Hadir';
        });
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [dateIso]: nextDay,
        },
        notifications: [notif, ...prev.notifications],
      };
    });
  };

  const handleAddStudent = (studentData: Omit<Student, 'id'>) => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    const newId = `s-${Date.now()}`;
    const newStudent: Student = {
      ...studentData,
      id: newId,
    };
    const padded = String(studentData.noAbsen).padStart(2, '0');
    const newMemberAccount: MemberAccount = {
      id: `m-${Date.now()}`,
      studentId: newId,
      noAbsen: studentData.noAbsen,
      name: studentData.name,
      username: `anggota_${padded}`,
      password: `kls${padded}2026`,
      active: studentData.status === 'Aktif',
    };
    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      memberAccounts:
        studentData.noAbsen > 6
          ? [...prev.memberAccounts, newMemberAccount]
          : prev.memberAccounts,
    }));
  };

  const handleEditStudent = (updated: Student) => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
      memberAccounts: prev.memberAccounts.map((m) =>
        m.studentId === updated.id
          ? {
              ...m,
              noAbsen: updated.noAbsen,
              name: updated.name,
              active: updated.status === 'Aktif' ? m.active : false,
            }
          : m
      ),
    }));
  };

  const handleDeleteStudent = (id: string) => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      memberAccounts: prev.memberAccounts.filter((m) => m.studentId !== id),
      weeklyDuesPaidIds: prev.weeklyDuesPaidIds.filter((sid) => sid !== id),
      piket: prev.piket.map((p) => ({
        ...p,
        studentIds: p.studentIds.filter((sid) => sid !== id),
      })),
    }));
  };

  const handleClearAllStudents = () => {
    if (!canManageStudentsAndAttendance(currentRole)) return;
    const notif = buildNotification(
      'Daftar Siswa Dikosongkan',
      `Seluruh data siswa sebelumnya telah dihapus oleh ${ROLE_LABELS[currentRole]}.`,
      'Absensi',
      'students'
    );
    setState((prev) => ({
      ...prev,
      students: [],
      memberAccounts: [],
      attendance: {},
      weeklyDuesPaidIds: [],
      piket: prev.piket.map((p) => ({ ...p, studentIds: [] })),
      tasks: prev.tasks.map((t) => ({ ...t, completedByIds: [] })),
      notifications: [notif, ...prev.notifications],
    }));
  };

  // Schedule & Piket
  const handleAddLesson = (item: Omit<ScheduleItem, 'id'>) => {
    if (!canManageScheduleAndPiket(currentRole)) return;
    const newItem: ScheduleItem = { ...item, id: `sch-${Date.now()}` };
    const notif = buildNotification(
      `Jadwal Baru Hari ${item.day}`,
      `${item.subject} (${item.startTime}–${item.endTime}) ditambahkan ke jadwal.`,
      'Jadwal',
      'schedule'
    );
    setState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, newItem],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleDeleteLesson = (id: string) => {
    if (!canManageScheduleAndPiket(currentRole)) return;
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== id),
    }));
  };

  const handleUpdatePiket = (day: DayOfWeek, updated: PiketGroup) => {
    if (!canManageScheduleAndPiket(currentRole)) return;
    setState((prev) => ({
      ...prev,
      piket: prev.piket.map((p) => (p.day === day ? updated : p)),
    }));
  };

  // Tasks with Full Date/Month/Year History Logging
  const handleAddTask = (
    taskData: Omit<TaskItem, 'id' | 'createdAt' | 'history'>
  ) => {
    if (!canManageTasks(currentRole)) return;
    const today = getTodayIso();
    const newTask: TaskItem = {
      ...taskData,
      id: `t-${Date.now()}`,
      createdAt: today,
      history: [
        buildTaskHistoryEntry(
          'Tugas Dibuat',
          `Tugas "${taskData.title}" (${taskData.subject}) dibuat dengan tenggat ${formatIndonesianDate(taskData.dueDate)}.`
        ),
      ],
    };
    const notif = buildNotification(
      `Tugas Baru: ${taskData.title}`,
      `Mata pelajaran ${taskData.subject} · Tenggat ${formatIndonesianDate(taskData.dueDate)}.`,
      'Tugas',
      'tasks'
    );
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleUpdateTaskStatus = (taskId: string, status: TaskStatus) => {
    if (!canManageTasks(currentRole)) return;
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const entry = buildTaskHistoryEntry(
          status === 'Selesai' ? 'Tugas Selesai' : 'Status Diubah',
          `Status diperbarui dari ${t.status} menjadi ${status}.`
        );
        return {
          ...t,
          status,
          completedAt: status === 'Selesai' ? today : undefined,
          history: [...(t.history ?? []), entry],
        };
      }),
    }));
  };

  const handleToggleTaskStatusQuick = (taskId: string) => {
    if (!canManageTasks(currentRole)) return;
    const order: TaskStatus[] = ['Belum Dimulai', 'Berjalan', 'Selesai'];
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus = order[(order.indexOf(t.status) + 1) % order.length];
        const entry = buildTaskHistoryEntry(
          nextStatus === 'Selesai' ? 'Tugas Selesai' : 'Status Diubah',
          `Status diperbarui dari ${t.status} menjadi ${nextStatus}.`
        );
        return {
          ...t,
          status: nextStatus,
          completedAt: nextStatus === 'Selesai' ? today : undefined,
          history: [...(t.history ?? []), entry],
        };
      }),
    }));
  };

  const handleToggleStudentTaskCompletion = (taskId: string, studentId: string) => {
    if (!canManageTasks(currentRole)) return;
    setState((prev) => {
      const studentName =
        prev.students.find((s) => s.id === studentId)?.name ?? 'Siswa';
      return {
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const exists = t.completedByIds.includes(studentId);
          const completedByIds = exists
            ? t.completedByIds.filter((id) => id !== studentId)
            : [...t.completedByIds, studentId];
          const entry = buildTaskHistoryEntry(
            exists ? 'Pengumpulan Dibatalkan' : 'Siswa Mengumpulkan',
            exists
              ? `Tanda pengumpulan untuk ${studentName} dibatalkan.`
              : `${studentName} ditandai sudah mengumpulkan tugas.`
          );
          return {
            ...t,
            completedByIds,
            history: [...(t.history ?? []), entry],
          };
        }),
      };
    });
  };

  const handleDeleteTask = (taskId: string) => {
    if (!canManageTasks(currentRole)) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  };

  // Treasury (Kas Kelas)
  const handleAddTransaction = (txData: Omit<CashTransaction, 'id'>) => {
    if (!canManageTreasury(currentRole)) return;
    const newTx: CashTransaction = {
      ...txData,
      id: `tx-${Date.now()}`,
      recordedBy: txData.recordedBy ?? ROLE_LABELS[currentRole],
    };
    const notif = buildNotification(
      `Transaksi Kas ${txData.type}: ${formatRupiah(txData.amount)}`,
      `${txData.description} (${txData.category}).`,
      'Kas',
      'treasury'
    );
    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    if (!canManageTreasury(currentRole)) return;
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
  };

  const handleToggleWeeklyDue = (studentId: string) => {
    if (!canManageTreasury(currentRole)) return;
    setState((prev) => {
      const exists = prev.weeklyDuesPaidIds.includes(studentId);
      const weeklyDuesPaidIds = exists
        ? prev.weeklyDuesPaidIds.filter((id) => id !== studentId)
        : [...prev.weeklyDuesPaidIds, studentId];
      return { ...prev, weeklyDuesPaidIds };
    });
  };

  // Announcements, Gallery, Anonymous Notes
  const handleAddAnnouncement = (ann: Omit<Announcement, 'id' | 'date'>) => {
    if (!canManageAnnouncements(currentRole)) return;
    const newAnn: Announcement = {
      ...ann,
      id: `ann-${Date.now()}`,
      date: getTodayIso(),
    };
    const notif = buildNotification(
      `Pengumuman: ${ann.title}`,
      ann.body,
      'Pengumuman',
      'overview'
    );
    setState((prev) => ({
      ...prev,
      announcements: [newAnn, ...prev.announcements],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleDeleteAnnouncement = (id: string) => {
    if (!canManageAnnouncements(currentRole)) return;
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  };

  const handleAddPhoto = (photo: Omit<GalleryPhoto, 'id'>) => {
    if (!canModerateCommunity(currentRole)) return;
    const newPhoto: GalleryPhoto = { ...photo, id: `gal-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      gallery: [newPhoto, ...prev.gallery],
    }));
  };

  const handleDeletePhoto = (id: string) => {
    if (!canModerateCommunity(currentRole)) return;
    setState((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((p) => p.id !== id),
    }));
  };

  const handleAddNote = (note: Omit<AnonymousNote, 'id' | 'createdAt'>) => {
    if (!canSendAnonymousNotes(currentRole)) return;
    const newNote: AnonymousNote = {
      ...note,
      id: `msg-${Date.now()}`,
      createdAt: getTodayIso(),
    };
    const notif = buildNotification(
      `Pesan Anonim Baru (${note.tag})`,
      `Ditujukan kepada ${note.to}.`,
      'Pesan',
      'community',
      'Anonim'
    );
    setState((prev) => ({
      ...prev,
      anonymousNotes: [newNote, ...prev.anonymousNotes],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const handleDeleteNote = (id: string) => {
    if (!canModerateCommunity(currentRole)) return;
    setState((prev) => ({
      ...prev,
      anonymousNotes: prev.anonymousNotes.filter((n) => n.id !== id),
    }));
  };

  // Notifications
  const handleMarkNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleDeleteNotification = (id: string) => {
    if (!canSendNotifications(currentRole)) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  };

  const handleCreateNotification = (
    notifData: Omit<ClassNotification, 'id' | 'createdAt' | 'read'>
  ) => {
    if (!canSendNotifications(currentRole)) return;
    const notif: ClassNotification = {
      ...notifData,
      id: `notif-${Date.now()}`,
      createdAt: getCurrentTimeStamp(),
      read: false,
    };
    setState((prev) => ({
      ...prev,
      notifications: [notif, ...prev.notifications],
    }));
  };

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        meta={state.meta}
        studentCount={state.students.filter((s) => s.status === 'Aktif').length}
        currentRole={currentRole}
        activeMember={activeMember}
        onOpenRoleModal={() => setRoleModalOpen(true)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenSettings={() => openSettingsModal('sistem')}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          meta={state.meta}
          currentRole={currentRole}
          activeMember={activeMember}
          unreadNotifications={unreadCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onQuickAttendance={() => setActiveTab('students')}
          onQuickTreasury={() => setActiveTab('treasury')}
          onOpenSettings={() => openSettingsModal('sistem')}
          onOpenMemberDashboard={() => setActiveTab('role_dashboard')}
          onOpenRoleModal={() => setRoleModalOpen(true)}
        />

        <main className="flex-1 px-5 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              state={state}
              currentRole={currentRole}
              onNavigate={setActiveTab}
              onAddAnnouncement={handleAddAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
              onToggleTaskStatus={handleToggleTaskStatusQuick}
            />
          )}

          {activeTab === 'role_dashboard' && (
            <RoleDashboardsView
              role={currentRole}
              activeMember={activeMember}
              state={state}
              onNavigate={setActiveTab}
              onOpenSettings={openSettingsModal}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onUpdateAttendance={handleUpdateAttendance}
              onToggleWeeklyDue={handleToggleWeeklyDue}
              onAddTransaction={handleAddTransaction}
              onChangeOwnMemberPassword={handleChangeOwnMemberPassword}
            />
          )}

          {activeTab === 'students' && (
            <StudentsAttendanceView
              students={state.students}
              attendance={state.attendance}
              classNameLabel={state.meta.className}
              currentRole={currentRole}
              onUpdateAttendance={handleUpdateAttendance}
              onMarkAllPresent={handleMarkAllPresent}
              onAddStudent={handleAddStudent}
              onEditStudent={handleEditStudent}
              onDeleteStudent={handleDeleteStudent}
              onClearAllStudents={handleClearAllStudents}
            />
          )}

          {activeTab === 'schedule' && (
            <SchedulePiketView
              schedule={state.schedule}
              piket={state.piket}
              students={state.students}
              currentRole={currentRole}
              onAddLesson={handleAddLesson}
              onDeleteLesson={handleDeleteLesson}
              onUpdatePiket={handleUpdatePiket}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={state.tasks}
              students={state.students}
              currentRole={currentRole}
              onAddTask={handleAddTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onToggleStudentTaskCompletion={handleToggleStudentTaskCompletion}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'treasury' && (
            <TreasuryView
              transactions={state.transactions}
              students={state.students}
              weeklyDuesPaidIds={state.weeklyDuesPaidIds}
              weeklyFeeAmount={state.meta.weeklyFeeAmount}
              classNameLabel={state.meta.className}
              currentRole={currentRole}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onToggleWeeklyDue={handleToggleWeeklyDue}
            />
          )}

          {activeTab === 'community' && (
            <StructureGalleryView
              meta={state.meta}
              students={state.students}
              gallery={state.gallery}
              anonymousNotes={state.anonymousNotes}
              currentRole={currentRole}
              onAddPhoto={handleAddPhoto}
              onDeletePhoto={handleDeletePhoto}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
              onOpenRoleModal={() => setRoleModalOpen(true)}
            />
          )}
        </main>
      </div>

      {notificationsOpen && (
        <NotificationPanel
          notifications={state.notifications}
          currentRole={currentRole}
          onClose={() => setNotificationsOpen(false)}
          onMarkAsRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onDeleteNotification={handleDeleteNotification}
          onNavigateTab={setActiveTab}
          onCreateNotification={handleCreateNotification}
        />
      )}

      {roleModalOpen && (
        <RoleSwitchModal
          currentRole={currentRole}
          activeMember={activeMember}
          accounts={state.accounts}
          memberAccounts={state.memberAccounts}
          onSelectSession={handleSelectSession}
          onClose={() => setRoleModalOpen(false)}
        />
      )}

      {settingsOpen && canManageSettings(currentRole) && (
        <ClassSettingsModal
          meta={state.meta}
          accounts={state.accounts}
          memberAccounts={state.memberAccounts}
          initialTab={settingsInitialTab}
          onClose={() => setSettingsOpen(false)}
          onSave={handleUpdateMetaAndAccounts}
          onResetDemo={handleResetDemo}
        />
      )}
    </div>
  );
}
