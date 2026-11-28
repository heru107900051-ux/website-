import React from 'react';
import { Bell, KeyRound, Menu, Settings, User, UserCheck, Wallet } from 'lucide-react';
import {
  ActiveTab,
  ClassroomMeta,
  MemberAccount,
  UserRole,
} from '../types/classroom';
import { formatFullTodayDate } from '../utils/formatters';
import {
  ROLE_GROUPS,
  ROLE_LABELS,
  isAdminRole,
  isLeaderRole,
  isMemberRole,
  isSecretaryRole,
  isTreasurerRole,
} from '../utils/permissions';

interface TopBarProps {
  activeTab: ActiveTab;
  meta: ClassroomMeta;
  currentRole: UserRole;
  activeMember: MemberAccount | null;
  unreadNotifications: number;
  onOpenMobileMenu: () => void;
  onOpenNotifications: () => void;
  onQuickAttendance: () => void;
  onQuickTreasury: () => void;
  onOpenSettings: () => void;
  onOpenMemberDashboard: () => void;
  onOpenRoleModal: () => void;
}

export function TopBar({
  activeTab,
  meta,
  currentRole,
  activeMember,
  unreadNotifications,
  onOpenMobileMenu,
  onOpenNotifications,
  onQuickAttendance,
  onQuickTreasury,
  onOpenSettings,
  onOpenMemberDashboard,
  onOpenRoleModal,
}: TopBarProps) {
  const getTabTitle = (): string => {
    if (activeTab === 'role_dashboard') {
      if (isAdminRole(currentRole)) return 'Dasbor Admin';
      if (isMemberRole(currentRole)) return 'Dasbor Anggota';
      return `Dasbor ${ROLE_LABELS[currentRole]}`;
    }
    const map: Record<ActiveTab, string> = {
      overview: 'Ringkasan Kelas',
      role_dashboard: 'Dasbor Akun',
      students: 'Siswa & Absensi',
      schedule: 'Jadwal & Piket',
      tasks: 'Tugas Kelas',
      treasury: 'Kas Kelas',
      community: 'Struktur & Galeri',
    };
    return map[activeTab];
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 sm:px-8 py-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span>{meta.className}</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {getTabTitle()}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-600 dark:text-slate-300 truncate">
              {isMemberRole(currentRole) && activeMember
                ? `Anggota · ${activeMember.name}`
                : `${ROLE_GROUPS[currentRole]} · ${ROLE_LABELS[currentRole]}`}
            </span>
          </div>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums truncate">
            {formatFullTodayDate()} · {meta.schoolName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {/* Real Notification System Trigger */}
        <button
          type="button"
          onClick={onOpenNotifications}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          aria-label={`Buka notifikasi kelas (${unreadNotifications} belum dibaca)`}
        >
          <Bell className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Notifikasi</span>
          {unreadNotifications > 0 && (
            <span className="font-mono tabular-nums text-xs font-semibold text-blue-600 dark:text-blue-400">
              ({unreadNotifications})
            </span>
          )}
        </button>

        {currentRole === 'tamu' && (
          <button
            type="button"
            onClick={onOpenRoleModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>Masuk Akun</span>
          </button>
        )}

        {isMemberRole(currentRole) && (
          <button
            type="button"
            onClick={onOpenMemberDashboard}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Dasbor Saya</span>
          </button>
        )}

        {isAdminRole(currentRole) && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Pengaturan Admin</span>
          </button>
        )}

        {(isLeaderRole(currentRole) || isSecretaryRole(currentRole)) && (
          <button
            type="button"
            onClick={onQuickAttendance}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>Isi Absensi Hari Ini</span>
          </button>
        )}

        {isTreasurerRole(currentRole) && (
          <button
            type="button"
            onClick={onQuickTreasury}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Catat Kas Kelas</span>
          </button>
        )}
      </div>
    </header>
  );
}
