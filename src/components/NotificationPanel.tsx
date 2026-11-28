import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  ClassNotification,
  NotificationCategory,
  UserRole,
} from '../types/classroom';
import { ROLE_LABELS, canSendNotifications } from '../utils/permissions';

interface NotificationPanelProps {
  notifications: ClassNotification[];
  currentRole: UserRole;
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (id: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onCreateNotification: (
    notif: Omit<ClassNotification, 'id' | 'createdAt' | 'read'>
  ) => void;
}

const CATEGORIES: { value: NotificationCategory; targetTab: ActiveTab }[] = [
  { value: 'Pengumuman', targetTab: 'overview' },
  { value: 'Kas', targetTab: 'treasury' },
  { value: 'Absensi', targetTab: 'students' },
  { value: 'Tugas', targetTab: 'tasks' },
  { value: 'Jadwal', targetTab: 'schedule' },
  { value: 'Pesan', targetTab: 'community' },
];

export function NotificationPanel({
  notifications,
  currentRole,
  onClose,
  onMarkAsRead,
  onMarkAllRead,
  onDeleteNotification,
  onNavigateTab,
  onCreateNotification,
}: NotificationPanelProps) {
  const allowCreate = canSendNotifications(currentRole);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<'Semua' | 'Belum Dibaca'>('Semua');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('Pengumuman');
  const [message, setMessage] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visibleNotifications =
    filter === 'Belum Dibaca'
      ? notifications.filter((n) => !n.read)
      : notifications;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    const catInfo = CATEGORIES.find((c) => c.value === category);
    onCreateNotification({
      title: title.trim(),
      message: message.trim(),
      category,
      senderRole: ROLE_LABELS[currentRole],
      targetTab: catInfo?.targetTab ?? 'overview',
    });
    setTitle('');
    setMessage('');
    setShowForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Pusat Notifikasi Kelas
              </h2>
              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {unreadCount} belum dibaca · {notifications.length} total
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Tutup panel notifikasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Actions Toolbar */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(['Semua', 'Belum Dibaca'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Baca Semua</span>
              </button>
            )}
            {allowCreate && (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showForm ? 'Batal' : 'Kirim'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Compose New Notification (Officers Only) */}
        {allowCreate && showForm && (
          <form
            onSubmit={handleSubmit}
            className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as NotificationCategory)
                  }
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Judul Singkat
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="cth: Pengingat Kas"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Isi Notifikasi
              </label>
              <textarea
                rows={2}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tulis pengingat untuk seluruh kelas..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim Notifikasi Kelas</span>
            </button>
          </form>
        )}

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
          {visibleNotifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {filter === 'Belum Dibaca'
                ? 'Semua notifikasi sudah dibaca.'
                : 'Belum ada notifikasi aktivitas kelas.'}
            </div>
          ) : (
            visibleNotifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-4 transition-colors ${
                  notif.read
                    ? 'bg-white dark:bg-slate-900'
                    : 'bg-blue-50/60 dark:bg-blue-950/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkAsRead(notif.id);
                      onNavigateTab(notif.targetTab);
                      onClose();
                    }}
                    className="text-left min-w-0 flex-1 group"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-600 dark:text-blue-400">
                        {notif.category}
                      </span>{' '}
                      · {notif.senderRole} ·{' '}
                      <span className="font-mono tabular-nums">
                        {notif.createdAt}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {notif.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {notif.message}
                    </p>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {!notif.read && (
                      <button
                        type="button"
                        onClick={() => onMarkAsRead(notif.id)}
                        className="px-2 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                      >
                        Tandai baca
                      </button>
                    )}
                    {allowCreate && (
                      <button
                        type="button"
                        onClick={() => onDeleteNotification(notif.id)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        aria-label={`Hapus notifikasi ${notif.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
