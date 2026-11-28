import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Megaphone,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { ActiveTab, Announcement, ClassroomState, UserRole } from '../types/classroom';
import { CLASS_BANNER_IMAGE, getTodayDayName, getTodayIso } from '../data/seedData';
import { formatIndonesianDate, formatRupiah } from '../utils/formatters';
import {
  canManageAnnouncements,
  canManageTasks,
  isAdminRole,
  isAuthenticatedRole,
  isMemberRole,
} from '../utils/permissions';

interface OverviewViewProps {
  state: ClassroomState;
  currentRole: UserRole;
  onNavigate: (tab: ActiveTab) => void;
  onAddAnnouncement: (ann: Omit<Announcement, 'id' | 'date'>) => void;
  onDeleteAnnouncement: (id: string) => void;
  onToggleTaskStatus: (taskId: string) => void;
}

export function OverviewView({
  state,
  currentRole,
  onNavigate,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onToggleTaskStatus,
}: OverviewViewProps) {
  const allowAnnouncements = canManageAnnouncements(currentRole);
  const allowTaskEdit = canManageTasks(currentRole);
  const authenticated = isAuthenticatedRole(currentRole);
  const [bannerError, setBannerError] = useState(false);
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annAuthor, setAnnAuthor] = useState('');
  const [annBody, setAnnBody] = useState('');

  const todayIso = getTodayIso();
  const todayDay = getTodayDayName();

  const activeStudents = state.students.filter((s) => s.status === 'Aktif');
  const todayAttendance = state.attendance[todayIso] || {};
  const presentCount = activeStudents.filter((s) => todayAttendance[s.id] === 'Hadir').length;
  const attendancePct =
    activeStudents.length > 0 ? Math.round((presentCount / activeStudents.length) * 100) : 0;

  const balance = state.transactions.reduce(
    (sum, tx) => (tx.type === 'Masuk' ? sum + tx.amount : sum - tx.amount),
    0
  );

  const activeTasks = state.tasks.filter((t) => t.status !== 'Selesai');
  const todayLessons = state.schedule
    .filter((item) => item.day === todayDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayPiket = state.piket.find((p) => p.day === todayDay);
  const piketStudents = (todayPiket?.studentIds ?? [])
    .map((id) => state.students.find((s) => s.id === id))
    .filter(Boolean);

  const handleSubmitAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    onAddAnnouncement({
      title: annTitle.trim(),
      author: annAuthor.trim() || 'Pengurus Kelas',
      body: annBody.trim(),
      pinned: false,
    });
    setAnnTitle('');
    setAnnAuthor('');
    setAnnBody('');
    setShowAnnForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Editorial Classroom Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900">
        {!bannerError ? (
          <img
            src={CLASS_BANNER_IMAGE}
            alt={`Suasana belajar kelas ${state.meta.className}`}
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="w-full h-56 sm:h-64 object-cover object-center"
          />
        ) : (
          <div className="w-full h-56 sm:h-64 bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-slate-500" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/20" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-200">
                {state.meta.schoolName} · {state.meta.academicYear}
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Kelas {state.meta.className}
              </h1>
              <p className="mt-1.5 text-sm text-slate-200">
                {state.meta.motto} — Wali Kelas: {state.meta.homeroomTeacher}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(authenticated ? 'role_dashboard' : 'schedule')}
              className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                {authenticated
                  ? isAdminRole(currentRole)
                    ? 'Buka Dasbor Admin'
                    : isMemberRole(currentRole)
                    ? 'Buka Dasbor Saya'
                    : 'Buka Dasbor Struktur'
                  : 'Lihat Jadwal Kelas'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Statistik utama kelas">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Siswa Aktif</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeStudents.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {activeStudents.filter((s) => s.gender === 'L').length} Putra ·{' '}
            {activeStudents.filter((s) => s.gender === 'P').length} Putri
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Kehadiran Hari Ini</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {attendancePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {presentCount} dari {activeStudents.length} siswa hadir
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Saldo Kas Kelas</span>
            <Wallet className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatRupiah(balance)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {state.weeklyDuesPaidIds.length}/{activeStudents.length} lunas minggu ini
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tugas Belum Selesai</span>
            <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeTasks.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {state.tasks.length} total tugas terdaftar
          </div>
        </div>
      </section>

      {/* Main Two-Column Content Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Today's Schedule + Active Tasks */}
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Schedule */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Jadwal Pelajaran · {todayDay}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {todayLessons.length} sesi pembelajaran terjadwal hari ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Lihat Semua
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {todayLessons.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Tidak ada jadwal pelajaran untuk hari ini.
                </div>
              ) : (
                todayLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {lesson.subject}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lesson.teacher} · {lesson.room}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                      <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {lesson.startTime} – {lesson.endTime}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Tasks Requiring Attention */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Tugas & Tenggat Terdekat
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantau progres pengumpulan siswa per mata pelajaran
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Kelola Tugas
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.tasks.slice(0, 4).map((task) => {
                const doneCount = task.completedByIds.length;
                const total = activeStudents.length || 1;
                const pct = Math.round((doneCount / total) * 100);
                return (
                  <div key={task.id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </div>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {task.subject} · Tenggat{' '}
                          <span className="font-mono tabular-nums">
                            {formatIndonesianDate(task.dueDate)}
                          </span>
                        </div>
                      </div>
                      {allowTaskEdit ? (
                        <button
                          type="button"
                          onClick={() => onToggleTaskStatus(task.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            task.status === 'Selesai'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : task.status === 'Berjalan'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {task.status}
                        </button>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                            task.status === 'Selesai'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : task.status === 'Berjalan'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {task.status}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {doneCount}/{activeStudents.length} selesai
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Today's Piket + Class Announcements */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's Piket Roster */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Piket Kebersihan · {todayDay}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                Atur Piket
              </button>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fokus tugas: {todayPiket?.focusArea ?? 'Kebersihan umum ruang kelas'}
              </p>
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {piketStudents.length === 0 ? (
                  <p className="py-3 text-sm text-slate-500 dark:text-slate-400">
                    Belum ada petugas piket yang ditugaskan.
                  </p>
                ) : (
                  piketStudents.map((student) =>
                    student ? (
                      <div key={student.id} className="py-2.5 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {student.name}
                        </span>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          Absen {String(student.noAbsen).padStart(2, '0')}
                        </span>
                      </div>
                    ) : null
                  )
                )}
              </div>
            </div>
          </section>

          {/* Announcements Board */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Papan Pengumuman
                </h2>
              </div>
              {allowAnnouncements && (
                <button
                  type="button"
                  onClick={() => setShowAnnForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAnnForm ? 'Tutup' : 'Buat Pengumuman'}</span>
                </button>
              )}
            </div>

            {allowAnnouncements && showAnnForm && (
              <form
                onSubmit={handleSubmitAnnouncement}
                className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
              >
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Judul pengumuman"
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  type="text"
                  value={annAuthor}
                  onChange={(e) => setAnnAuthor(e.target.value)}
                  placeholder="Pengirim (cth: Ketua Kelas / Wali Kelas)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <textarea
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Isi pengumuman untuk seluruh kelas..."
                  rows={3}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAnnForm(false)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Terbitkan
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.announcements.map((ann) => (
                <article key={ann.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ann.pinned && (
                        <Pin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ann.title}
                      </h3>
                    </div>
                    {allowAnnouncements && (
                      <button
                        type="button"
                        onClick={() => onDeleteAnnouncement(ann.id)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
                        aria-label={`Hapus pengumuman ${ann.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {ann.body}
                  </p>
                  <div className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    {ann.author} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatIndonesianDate(ann.date)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
