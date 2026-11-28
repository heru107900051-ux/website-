import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { Student, TaskItem, TaskStatus, UserRole } from '../types/classroom';
import { getOffsetDateIso, getTodayIso } from '../data/seedData';
import {
  downloadCsv,
  formatIndonesianDate,
  formatIndonesianDateWithDay,
} from '../utils/formatters';
import { canManageTasks } from '../utils/permissions';

interface TasksViewProps {
  tasks: TaskItem[];
  students: Student[];
  currentRole: UserRole;
  onAddTask: (
    task: Omit<TaskItem, 'id' | 'createdAt' | 'history'>
  ) => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
  onToggleStudentTaskCompletion: (taskId: string, studentId: string) => void;
  onDeleteTask: (taskId: string) => void;
}

const STATUS_FILTERS: ('Semua' | TaskStatus)[] = [
  'Semua',
  'Belum Dimulai',
  'Berjalan',
  'Selesai',
];

function getMonthYearLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const dt = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function TasksView({
  tasks,
  students,
  currentRole,
  onAddTask,
  onUpdateTaskStatus,
  onToggleStudentTaskCompletion,
  onDeleteTask,
}: TasksViewProps) {
  const canEdit = canManageTasks(currentRole);
  const [subTab, setSubTab] = useState<'daftar' | 'riwayat'>('daftar');
  const [filter, setFilter] = useState<'Semua' | TaskStatus>('Semua');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(
    tasks[0]?.id ?? null
  );
  const [expandedPanelType, setExpandedPanelType] = useState<
    'checklist' | 'history'
  >('checklist');
  const [modalOpen, setModalOpen] = useState(false);

  const [historySearch, setHistorySearch] = useState('');
  const [historyMonthYear, setHistoryMonthYear] = useState<string>('Semua');

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState(getOffsetDateIso(3));
  const [description, setDescription] = useState('');

  const activeStudents = useMemo(
    () =>
      students
        .filter((s) => s.status === 'Aktif')
        .sort((a, b) => a.noAbsen - b.noAbsen),
    [students]
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'Semua') return tasks;
    return tasks.filter((t) => t.status === filter);
  }, [tasks, filter]);

  // Flatten all task history events chronologically (newest first)
  const allHistoryEvents = useMemo(() => {
    const events: {
      id: string;
      taskId: string;
      taskTitle: string;
      subject: string;
      taskStatus: TaskStatus;
      date: string;
      time: string;
      actor: string;
      action: string;
      detail: string;
    }[] = [];

    tasks.forEach((task) => {
      (task.history ?? []).forEach((entry) => {
        events.push({
          id: entry.id,
          taskId: task.id,
          taskTitle: task.title,
          subject: task.subject,
          taskStatus: task.status,
          date: entry.date,
          time: entry.time,
          actor: entry.actor,
          action: entry.action,
          detail: entry.detail,
        });
      });
    });

    return events.sort((a, b) => {
      const cmpDate = b.date.localeCompare(a.date);
      if (cmpDate !== 0) return cmpDate;
      return b.time.localeCompare(a.time);
    });
  }, [tasks]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    allHistoryEvents.forEach((e) => {
      if (e.date && e.date.length >= 7) {
        set.add(e.date.slice(0, 7));
      }
    });
    tasks.forEach((t) => {
      if (t.createdAt && t.createdAt.length >= 7) {
        set.add(t.createdAt.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allHistoryEvents, tasks]);

  const filteredHistoryEvents = useMemo(() => {
    const q = historySearch.toLowerCase();
    return allHistoryEvents.filter((ev) => {
      const matchesMonth =
        historyMonthYear === 'Semua' || ev.date.startsWith(historyMonthYear);
      const matchesSearch =
        !q ||
        ev.taskTitle.toLowerCase().includes(q) ||
        ev.subject.toLowerCase().includes(q) ||
        ev.actor.toLowerCase().includes(q) ||
        ev.detail.toLowerCase().includes(q);
      return matchesMonth && matchesSearch;
    });
  }, [allHistoryEvents, historyMonthYear, historySearch]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    onAddTask({
      title: title.trim(),
      subject: subject.trim(),
      dueDate,
      description: description.trim(),
      status: 'Belum Dimulai',
      completedByIds: [],
    });
    setTitle('');
    setSubject('');
    setDescription('');
    setModalOpen(false);
  };

  const handleExportHistoryCsv = () => {
    const rows: string[][] = [
      [
        'Tanggal Lengkap',
        'Jam',
        'Judul Tugas',
        'Mata Pelajaran',
        'Aksi',
        'Pelaku',
        'Keterangan',
        'Status Tugas',
      ],
      ...filteredHistoryEvents.map((ev) => [
        formatIndonesianDateWithDay(ev.date),
        ev.time,
        ev.taskTitle,
        ev.subject,
        ev.action,
        ev.actor,
        ev.detail,
        ev.taskStatus,
      ]),
    ];
    downloadCsv(`riwayat-tugas-${getTodayIso()}.csv`, rows);
  };

  const toggleExpandPanel = (
    taskId: string,
    panelType: 'checklist' | 'history'
  ) => {
    if (expandedTaskId === taskId && expandedPanelType === panelType) {
      setExpandedTaskId(null);
    } else {
      setExpandedTaskId(taskId);
      setExpandedPanelType(panelType);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Sub-tabs & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('daftar')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'daftar'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Daftar Tugas ({tasks.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('riwayat')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'riwayat'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Tugas ({allHistoryEvents.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subTab === 'riwayat' && (
            <button
              type="button"
              onClick={handleExportHistoryCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Ekspor Riwayat CSV</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Buat Tugas Baru</span>
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          Mode Lihat Saja · Hanya Admin Sistem atau pengurus Struktur (Ketua, Wakil Ketua, Sekretaris 1 & 2) yang dapat membuat tugas, mengubah status, atau menandai pengumpulan siswa.
        </div>
      )}

      {/* ==================== SUB-TAB 1: DAFTAR TUGAS ==================== */}
      {subTab === 'daftar' && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredTasks.length === 0 ? (
            <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada tugas pada kategori "{filter}".
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Tugas Pertama</span>
                </button>
              )}
            </div>
          ) : (
            filteredTasks.map((task) => {
              const isExpanded = expandedTaskId === task.id;
              const doneCount = task.completedByIds.length;
              const total = activeStudents.length || 1;
              const pct = Math.round((doneCount / total) * 100);

              return (
                <section
                  key={task.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="p-5">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {task.subject}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Dibuat{' '}
                            <span className="font-mono tabular-nums">
                              {formatIndonesianDate(task.createdAt)}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Tenggat{' '}
                            <span className="font-mono tabular-nums">
                              {formatIndonesianDate(task.dueDate)}
                            </span>
                          </span>
                          {task.completedAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 dark:text-emerald-400">
                                Selesai{' '}
                                <span className="font-mono tabular-nums">
                                  {formatIndonesianDate(task.completedAt)}
                                </span>
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="mt-1.5 font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {task.title}
                        </h2>
                        {task.description && (
                          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canEdit ? (
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTaskStatus(task.id, e.target.value as TaskStatus)
                            }
                            aria-label={`Ubah status tugas ${task.title}`}
                            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                          >
                            <option value="Belum Dimulai">Belum Dimulai</option>
                            <option value="Berjalan">Berjalan</option>
                            <option value="Selesai">Selesai</option>
                          </select>
                        ) : (
                          <span className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                            {task.status}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleExpandPanel(task.id, 'checklist')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <span>Checklist Siswa</span>
                          {isExpanded && expandedPanelType === 'checklist' ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleExpandPanel(task.id, 'history')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Log ({task.history?.length ?? 0})</span>
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:text-red-400 dark:hover:bg-slate-800"
                            aria-label={`Hapus tugas ${task.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {doneCount}/{activeStudents.length} siswa ({pct}%)
                      </span>
                    </div>
                  </div>

                  {/* Expandable Student Checklist */}
                  {isExpanded && expandedPanelType === 'checklist' && (
                    <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                        {canEdit
                          ? 'Klik nama siswa untuk menandai sudah mengumpulkan tugas:'
                          : 'Status pengumpulan tugas siswa:'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        {activeStudents.map((student) => {
                          const completed = task.completedByIds.includes(student.id);
                          return canEdit ? (
                            <button
                              key={student.id}
                              type="button"
                              onClick={() =>
                                onToggleStudentTaskCompletion(task.id, student.id)
                              }
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                                completed
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              {completed ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="font-mono text-[11px] opacity-70 shrink-0">
                                {String(student.noAbsen).padStart(2, '0')}
                              </span>
                              <span className="truncate font-medium">
                                {student.name}
                              </span>
                            </button>
                          ) : (
                            <div
                              key={student.id}
                              className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-xs ${
                                completed
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                                  : 'bg-white border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {completed ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="font-mono text-[11px] opacity-70 shrink-0">
                                {String(student.noAbsen).padStart(2, '0')}
                              </span>
                              <span className="truncate font-medium">
                                {student.name}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Expandable Per-Task History Log */}
                  {isExpanded && expandedPanelType === 'history' && (
                    <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                        Jejak Perubahan & Riwayat Tugas Ini:
                      </div>
                      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                        {(task.history ?? []).length === 0 ? (
                          <div className="p-4 text-xs text-slate-500">
                            Belum ada catatan riwayat pada tugas ini.
                          </div>
                        ) : (
                          [...(task.history ?? [])]
                            .reverse()
                            .map((entry) => (
                              <div
                                key={entry.id}
                                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                                    {entry.action} ·{' '}
                                    <span className="font-normal text-slate-500 dark:text-slate-400">
                                      oleh {entry.actor}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                                    {entry.detail}
                                  </div>
                                </div>
                                <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                                  {formatIndonesianDateWithDay(entry.date)} · {entry.time}
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 2: RIWAYAT TUGAS LENGKAP ==================== */}
      {subTab === 'riwayat' && (
        <div className="space-y-5">
          {/* Filter Bar by Month/Year & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Cari tugas, mata pelajaran, atau pelaku..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="month-year-filter"
                className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                Bulan & Tahun:
              </label>
              <select
                id="month-year-filter"
                value={historyMonthYear}
                onChange={(e) => setHistoryMonthYear(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="Semua">Semua Bulan & Tahun</option>
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym}>
                    {getMonthYearLabel(ym)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Archive Summary Table (Tanggal Dibuat, Tenggat, Tanggal Selesai) */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Rekap Arsip Tugas & Tanggal Penting
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Judul Tugas & Mapel</th>
                    <th className="py-3 px-4">Tanggal Dibuat</th>
                    <th className="py-3 px-4">Tenggat</th>
                    <th className="py-3 px-4">Tanggal Selesai</th>
                    <th className="py-3 px-4 text-right">Pengumpulan</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                  {tasks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-4 text-center text-slate-500 dark:text-slate-400"
                      >
                        Belum ada data tugas tercatat.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => (
                      <tr
                        key={task.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {task.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {task.subject}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatIndonesianDate(task.createdAt)}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatIndonesianDate(task.dueDate)}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {task.completedAt
                            ? formatIndonesianDate(task.completedAt)
                            : '-'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {task.completedByIds.length}/{activeStudents.length}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                            {task.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Detailed Chronological Timeline */}
          <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Kronologi Aktivitas Tugas (Hari, Tanggal, Bulan, Tahun)
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {filteredHistoryEvents.length} Catatan
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredHistoryEvents.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Tidak ada riwayat aktivitas tugas untuk filter bulan/tahun ini.
                </div>
              ) : (
                filteredHistoryEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {ev.action}
                        </span>{' '}
                        · {ev.subject} · oleh {ev.actor}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ev.taskTitle}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {ev.detail}
                      </p>
                    </div>

                    <div className="text-left md:text-right shrink-0">
                      <div className="text-xs font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                        {formatIndonesianDateWithDay(ev.date)}
                      </div>
                      <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Pukul {ev.time} WIB · {ev.taskStatus}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* Add Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Buat Tugas Kelas Baru
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Judul Tugas
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="cth: Praktikum Konfigurasi DHCP Server"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="cth: Administrasi Jaringan"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Tenggat
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Instruksi / Catatan
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan ketentuan pengumpulan tugas..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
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
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Simpan Tugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
