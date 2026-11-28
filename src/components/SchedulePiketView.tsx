import React, { useState } from 'react';
import { CalendarClock, MapPin, Plus, Trash2, UserMinus, UserPlus, X } from 'lucide-react';
import { DayOfWeek, PiketGroup, ScheduleItem, Student, UserRole } from '../types/classroom';
import { getTodayDayName } from '../data/seedData';
import { canManageScheduleAndPiket } from '../utils/permissions';

interface SchedulePiketViewProps {
  schedule: ScheduleItem[];
  piket: PiketGroup[];
  students: Student[];
  currentRole: UserRole;
  onAddLesson: (item: Omit<ScheduleItem, 'id'>) => void;
  onDeleteLesson: (id: string) => void;
  onUpdatePiket: (day: DayOfWeek, updated: PiketGroup) => void;
}

const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export function SchedulePiketView({
  schedule,
  piket,
  students,
  currentRole,
  onAddLesson,
  onDeleteLesson,
  onUpdatePiket,
}: SchedulePiketViewProps) {
  const canEdit = canManageScheduleAndPiket(currentRole);
  const [subTab, setSubTab] = useState<'pelajaran' | 'piket'>('pelajaran');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'Semua'>(getTodayDayName());
  const [lessonModalOpen, setLessonModalOpen] = useState(false);

  const [formDay, setFormDay] = useState<DayOfWeek>('Senin');
  const [formStart, setFormStart] = useState('07:00');
  const [formEnd, setFormEnd] = useState('08:30');
  const [formSubject, setFormSubject] = useState('');
  const [formTeacher, setFormTeacher] = useState('');
  const [formRoom, setFormRoom] = useState('Ruang 204');

  const [piketSelections, setPiketSelections] = useState<Record<DayOfWeek, string>>({
    Senin: '',
    Selasa: '',
    Rabu: '',
    Kamis: '',
    Jumat: '',
  });

  const visibleDays = selectedDay === 'Semua' ? DAYS : [selectedDay];

  const handleAddLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSubject.trim()) return;
    onAddLesson({
      day: formDay,
      startTime: formStart,
      endTime: formEnd,
      subject: formSubject.trim(),
      teacher: formTeacher.trim() || 'Guru Pengampu',
      room: formRoom.trim() || 'Ruang Kelas',
    });
    setFormSubject('');
    setFormTeacher('');
    setLessonModalOpen(false);
  };

  const handleAddPiketMember = (day: DayOfWeek) => {
    const studentId = piketSelections[day];
    if (!studentId) return;
    const group = piket.find((p) => p.day === day);
    if (!group || group.studentIds.includes(studentId)) return;
    onUpdatePiket(day, {
      ...group,
      studentIds: [...group.studentIds, studentId],
    });
    setPiketSelections((prev) => ({ ...prev, [day]: '' }));
  };

  const handleRemovePiketMember = (day: DayOfWeek, studentId: string) => {
    const group = piket.find((p) => p.day === day);
    if (!group) return;
    onUpdatePiket(day, {
      ...group,
      studentIds: group.studentIds.filter((id) => id !== studentId),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('pelajaran')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'pelajaran'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Jadwal Pelajaran
          </button>
          <button
            type="button"
            onClick={() => setSubTab('piket')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'piket'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Jadwal Piket Kebersihan
          </button>
        </div>

        {canEdit && subTab === 'pelajaran' && (
          <button
            type="button"
            onClick={() => {
              setFormDay(selectedDay === 'Semua' ? 'Senin' : selectedDay);
              setLessonModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tambah Mata Pelajaran</span>
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          Mode Lihat Saja · Hanya Admin Sistem atau pengurus Struktur (Ketua, Wakil, Sekretaris 1 & 2) yang dapat mengubah jadwal pelajaran dan piket kebersihan.
        </div>
      )}

      {/* Timetable Tab */}
      {subTab === 'pelajaran' && (
        <div className="space-y-5">
          {/* Day Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedDay('Semua')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDay === 'Semua'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Semua Hari
            </button>
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedDay === day
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          {/* Schedule Columns / List */}
          <div
            className={`grid gap-5 ${
              selectedDay === 'Semua' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {visibleDays.map((day) => {
              const items = schedule
                .filter((s) => s.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <section
                  key={day}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {day}
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {items.length} Mata Pelajaran
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.length === 0 ? (
                      <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                        Belum ada mata pelajaran untuk hari {day}.
                      </div>
                    ) : (
                      items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {item.subject}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                              <span>{item.teacher}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {item.room}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                              {item.startTime}–{item.endTime}
                            </span>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => onDeleteLesson(item.id)}
                                className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                                aria-label={`Hapus ${item.subject}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Piket Roster Tab */}
      {subTab === 'piket' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {DAYS.map((day) => {
            const group = piket.find((p) => p.day === day) || {
              day,
              focusArea: 'Kebersihan umum kelas',
              studentIds: [],
            };
            const assignedStudents = group.studentIds
              .map((id) => students.find((s) => s.id === id))
              .filter(Boolean) as Student[];
            const availableStudents = students.filter(
              (s) => s.status === 'Aktif' && !group.studentIds.includes(s.id)
            );

            return (
              <section
                key={day}
                className="flex flex-col justify-between rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Piket {day}
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {assignedStudents.length} Petugas
                    </span>
                  </div>

                  <div className="px-5 pt-4 pb-2">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Area Tanggung Jawab
                    </div>
                    {canEdit ? (
                      <input
                        type="text"
                        value={group.focusArea}
                        onChange={(e) =>
                          onUpdatePiket(day, { ...group, focusArea: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    ) : (
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {group.focusArea}
                      </p>
                    )}
                  </div>

                  <div className="px-5 py-2 divide-y divide-slate-200 dark:divide-slate-800">
                    {assignedStudents.length === 0 ? (
                      <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                        Belum ada petugas piket hari {day}.
                      </p>
                    ) : (
                      assignedStudents.map((student) => (
                        <div
                          key={student.id}
                          className="py-2.5 flex items-center justify-between gap-2 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                              {student.name}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-400">
                              Absen {String(student.noAbsen).padStart(2, '0')}
                            </div>
                          </div>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleRemovePiketMember(day, student.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:text-red-400 dark:hover:bg-slate-800 shrink-0"
                              aria-label={`Keluarkan ${student.name} dari piket ${day}`}
                            >
                              <UserMinus className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {canEdit && (
                  <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex items-center gap-2">
                    <select
                      value={piketSelections[day]}
                      onChange={(e) =>
                        setPiketSelections((prev) => ({ ...prev, [day]: e.target.value }))
                      }
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                      aria-label={`Pilih siswa untuk piket ${day}`}
                    >
                      <option value="">Pilih siswa...</option>
                      {availableStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAddPiketMember(day)}
                      disabled={!piketSelections[day]}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Add Lesson Modal */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Tambah Jadwal Pelajaran
              </h3>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddLessonSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Hari
                </label>
                <select
                  value={formDay}
                  onChange={(e) => setFormDay(e.target.value as DayOfWeek)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    required
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jam Selesai
                  </label>
                  <input
                    type="time"
                    required
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Mata Pelajaran
                </label>
                <input
                  type="text"
                  required
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  placeholder="cth: Pemrograman Berorientasi Objek"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Guru Pengampu
                  </label>
                  <input
                    type="text"
                    value={formTeacher}
                    onChange={(e) => setFormTeacher(e.target.value)}
                    placeholder="cth: Pak Eki Zulfar"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Ruangan
                  </label>
                  <input
                    type="text"
                    value={formRoom}
                    onChange={(e) => setFormRoom(e.target.value)}
                    placeholder="cth: Lab Komputer 1"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLessonModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
