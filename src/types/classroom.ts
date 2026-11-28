export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';

export type UserRole =
  | 'tamu'
  | 'anggota'
  | 'admin'
  | 'ketua'
  | 'wakil'
  | 'sekretaris1'
  | 'sekretaris2'
  | 'bendahara1'
  | 'bendahara2';

export type OfficerRole = Exclude<UserRole, 'tamu' | 'anggota'>;
export type StructureOfficerRole = Exclude<OfficerRole, 'admin'>;

export interface OfficerAccount {
  role: OfficerRole;
  category: 'Admin' | 'Struktur';
  label: string;
  username: string;
  pin: string;
}

export type RoleAccounts = Record<OfficerRole, OfficerAccount>;

export interface MemberAccount {
  id: string;
  studentId: string;
  noAbsen: number;
  name: string;
  username: string;
  password: string;
  active: boolean;
}

export interface Student {
  id: string;
  noAbsen: number;
  name: string;
  gender: 'L' | 'P';
  role: string;
  status: 'Aktif' | 'Pindah';
}

export interface AttendanceByDate {
  [dateIso: string]: {
    [studentId: string]: AttendanceStatus;
  };
}

export interface ScheduleItem {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
}

export interface PiketGroup {
  day: DayOfWeek;
  focusArea: string;
  studentIds: string[];
}

export type TaskStatus = 'Belum Dimulai' | 'Berjalan' | 'Selesai';

export interface TaskHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  actor: string;
  action: string;
  detail: string;
}

export interface TaskItem {
  id: string;
  title: string;
  subject: string;
  createdAt: string;
  dueDate: string;
  completedAt?: string;
  description: string;
  status: TaskStatus;
  completedByIds: string[];
  history: TaskHistoryEntry[];
}

export interface CashTransaction {
  id: string;
  date: string;
  type: 'Masuk' | 'Keluar';
  category: string;
  description: string;
  amount: number;
  recordedBy?: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  date: string;
  pinned?: boolean;
}

export interface AnonymousNote {
  id: string;
  to: string;
  tag: 'Apresiasi' | 'Saran' | 'Pesan';
  message: string;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  date: string;
  imageUrl: string;
}

export type NotificationCategory =
  | 'Kas'
  | 'Absensi'
  | 'Tugas'
  | 'Jadwal'
  | 'Pengumuman'
  | 'Pesan';

export interface ClassNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  senderRole: string;
  createdAt: string;
  read: boolean;
  targetTab: ActiveTab;
}

export interface ClassroomMeta {
  className: string;
  schoolName: string;
  academicYear: string;
  homeroomTeacher: string;
  motto: string;
  weeklyFeeAmount: number;
}

export interface ClassroomState {
  meta: ClassroomMeta;
  accounts: RoleAccounts;
  memberAccounts: MemberAccount[];
  students: Student[];
  attendance: AttendanceByDate;
  schedule: ScheduleItem[];
  piket: PiketGroup[];
  tasks: TaskItem[];
  transactions: CashTransaction[];
  weeklyDuesPaidIds: string[];
  announcements: Announcement[];
  anonymousNotes: AnonymousNote[];
  gallery: GalleryPhoto[];
  notifications: ClassNotification[];
}

export type ActiveTab =
  | 'overview'
  | 'role_dashboard'
  | 'students'
  | 'schedule'
  | 'tasks'
  | 'treasury'
  | 'community';
