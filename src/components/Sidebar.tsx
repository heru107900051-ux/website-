import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CheckSquare,
  Wallet,
  Building2,
  Sun,
  Moon,
  Settings,
  ShieldCheck,
  KeyRound,
  User,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  ClassroomMeta,
  MemberAccount,
  UserRole,
} from '../types/classroom';
import {
  ROLE_GROUPS,
  ROLE_LABELS,
  canManageSettings,
  isAdminRole,
  isAuthenticatedRole,
  isMemberRole,
} from '../utils/permissions';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  meta: ClassroomMeta;
  studentCount: number;
  currentRole: UserRole;
  activeMember: MemberAccount | null;
  onOpenRoleModal: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const BASE_NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Ringkasan Kelas', icon: LayoutDashboard },
  { id: 'students', label: 'Siswa & Absensi', icon: Users },
  { id: 'schedule', label: 'Jadwal & Piket', icon: CalendarDays },
  { id: 'tasks', label: 'Tugas Kelas', icon: CheckSquare },
  { id: 'treasury', label: 'Kas Kelas', icon: Wallet },
  { id: 'community', label: 'Struktur & Galeri', icon: Building2 },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  meta,
  studentCount,
  currentRole,
  activeMember,
  onOpenRoleModal,
  isDark,
  onToggleTheme,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const authenticated = isAuthenticatedRole(currentRole);
  const roleGroup = ROLE_GROUPS[currentRole];
  const roleDashLabel = isAdminRole(currentRole)
    ? 'Dasbor Admin'
    : isMemberRole(currentRole)
    ? 'Dasbor Anggota'
    : `Dasbor ${ROLE_LABELS[currentRole]}`;

  const navItems = authenticated
    ? [
        BASE_NAV_ITEMS[0],
        {
          id: 'role_dashboard' as ActiveTab,
          label: roleDashLabel,
          icon: isMemberRole(currentRole) ? User : ShieldCheck,
        },
        ...BASE_NAV_ITEMS.slice(1),
      ]
    : BASE_NAV_ITEMS;

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div>
        {/* Brand & Classroom Header */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              RuangKelas
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              {meta.className} · {studentCount} Siswa
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Role Box */}
        <div className="px-3 pt-4">
          <button
            type="button"
            onClick={() => {
              onOpenRoleModal();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
          >
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {roleGroup === 'Admin'
                  ? 'Admin Sistem'
                  : roleGroup === 'Struktur'
                  ? 'Struktur Kelas'
                  : roleGroup === 'Anggota'
                  ? `Anggota · Absen ${String(activeMember?.noAbsen ?? 0).padStart(2, '0')}`
                  : 'Mode Lihat Saja'}
              </div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {isMemberRole(currentRole) && activeMember
                  ? activeMember.name
                  : ROLE_LABELS[currentRole]}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
              <KeyRound className="w-3.5 h-3.5" />
              <span>{authenticated ? 'Akun' : 'Masuk'}</span>
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1" aria-label="Menu utama kelas">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Controls */}
      <div className="px-3 py-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <div className="px-3 pb-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          Wali Kelas: {meta.homeroomTeacher}
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
          <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
        </button>
        {canManageSettings(currentRole) && (
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Pengaturan Admin</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
