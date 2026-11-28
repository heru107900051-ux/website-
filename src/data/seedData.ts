import {
  AttendanceStatus,
  ClassroomState,
  DayOfWeek,
  MemberAccount,
  RoleAccounts,
  Student,
} from '../types/classroom';
import classBannerImg from '../assets/images/class_banner_study_1795900257929.jpg';
import galleryGroupProjectImg from '../assets/images/gallery_group_project_1795900258390.jpg';
import galleryFieldStudyImg from '../assets/images/gallery_field_study_1795900258627.jpg';
import galleryPresentationImg from '../assets/images/gallery_presentation_1795900258724.jpg';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDayName(): DayOfWeek {
  const day = new Date().getDay();
  const map: Record<number, DayOfWeek> = {
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
  };
  return map[day] ?? 'Senin';
}

export const CLASS_BANNER_IMAGE = classBannerImg;

export const DEFAULT_ROLE_ACCOUNTS: RoleAccounts = {
  admin: {
    role: 'admin',
    category: 'Admin',
    label: 'Admin Kelas',
    username: 'admin_kelas',
    pin: '0000',
  },
  ketua: {
    role: 'ketua',
    category: 'Struktur',
    label: 'Ketua Kelas',
    username: 'ketua_kelas',
    pin: '1111',
  },
  wakil: {
    role: 'wakil',
    category: 'Struktur',
    label: 'Wakil Ketua Kelas',
    username: 'wakil_kelas',
    pin: '1122',
  },
  sekretaris1: {
    role: 'sekretaris1',
    category: 'Struktur',
    label: 'Sekretaris 1',
    username: 'sekretaris_1',
    pin: '2211',
  },
  sekretaris2: {
    role: 'sekretaris2',
    category: 'Struktur',
    label: 'Sekretaris 2',
    username: 'sekretaris_2',
    pin: '2222',
  },
  bendahara1: {
    role: 'bendahara1',
    category: 'Struktur',
    label: 'Bendahara 1',
    username: 'bendahara_1',
    pin: '3311',
  },
  bendahara2: {
    role: 'bendahara2',
    category: 'Struktur',
    label: 'Bendahara 2',
    username: 'bendahara_2',
    pin: '3322',
  },
};

function build40Students(): Student[] {
  const structureRoles: Record<number, string> = {
    1: 'Ketua Kelas',
    2: 'Wakil Ketua Kelas',
    3: 'Sekretaris 1',
    4: 'Sekretaris 2',
    5: 'Bendahara 1',
    6: 'Bendahara 2',
    7: 'Seksi Kebersihan',
    8: 'Seksi Dokumentasi',
    9: 'Seksi Peralatan',
    10: 'Seksi Keamanan',
  };

  return Array.from({ length: 40 }, (_, index) => {
    const absen = index + 1;
    const padded = String(absen).padStart(2, '0');
    const role = structureRoles[absen] ?? 'Anggota';
    const labelName =
      absen <= 6 ? `${role} (Siswa ${padded})` : `Siswa ${padded}`;

    return {
      id: `s-${padded}`,
      noAbsen: absen,
      name: labelName,
      gender: absen % 2 === 1 ? 'L' : 'P',
      role,
      status: 'Aktif',
    };
  });
}

export function buildMemberAccountsFromStudents(
  students: Student[]
): MemberAccount[] {
  return students
    .filter((s) => s.noAbsen > 6)
    .sort((a, b) => a.noAbsen - b.noAbsen)
    .map((s) => {
      const padded = String(s.noAbsen).padStart(2, '0');
      return {
        id: `m-${padded}`,
        studentId: s.id,
        noAbsen: s.noAbsen,
        name: s.name,
        username: `anggota_${padded}`,
        password: `kls${padded}2026`,
        active: true,
      };
    });
}

function buildInitialAttendance(students: Student[]): ClassroomState['attendance'] {
  const attendance: ClassroomState['attendance'] = {};
  const today = getTodayIso();
  const dayRecord: Record<string, AttendanceStatus> = {};

  students.forEach((student) => {
    dayRecord[student.id] = 'Hadir';
  });

  attendance[today] = dayRecord;
  return attendance;
}

export function createInitialClassroomState(): ClassroomState {
  const today = getTodayIso();
  const students = build40Students();
  const memberAccounts = buildMemberAccountsFromStudents(students);

  return {
    meta: {
      className: 'XI TKJ 3',
      schoolName: 'SMK Negeri 1 Nusantara',
      academicYear: '2026/2027 · Semester Ganjil',
      homeroomTeacher: 'Wali Kelas',
      motto: 'Disiplin, Kolaboratif, dan Siap Berkarya',
      weeklyFeeAmount: 5000,
    },
    accounts: { ...DEFAULT_ROLE_ACCOUNTS },
    memberAccounts,
    students,
    attendance: buildInitialAttendance(students),
    schedule: [
      { id: 'sch-1', day: 'Senin', startTime: '07:00', endTime: '07:45', subject: 'Upacara & Pembinaan Kelas', teacher: 'Wali Kelas', room: 'Lapangan / R.204' },
      { id: 'sch-2', day: 'Senin', startTime: '07:45', endTime: '09:30', subject: 'Administrasi Sistem Jaringan', teacher: 'Guru Produktif', room: 'Lab Jaringan 1' },
      { id: 'sch-3', day: 'Senin', startTime: '09:45', endTime: '11:30', subject: 'Matematika Terapan', teacher: 'Guru Matematika', room: 'Ruang 204' },
      { id: 'sch-4', day: 'Senin', startTime: '12:15', endTime: '14:30', subject: 'Pemrograman Web', teacher: 'Guru Produktif', room: 'Lab Komputer 2' },

      { id: 'sch-5', day: 'Selasa', startTime: '07:00', endTime: '09:00', subject: 'Teknologi Layanan Jaringan', teacher: 'Guru Produktif', room: 'Lab Jaringan 2' },
      { id: 'sch-6', day: 'Selasa', startTime: '09:15', endTime: '11:00', subject: 'Bahasa Indonesia', teacher: 'Guru Bahasa', room: 'Ruang 204' },
      { id: 'sch-7', day: 'Selasa', startTime: '11:30', endTime: '13:30', subject: 'Bahasa Inggris', teacher: 'Guru Bahasa Inggris', room: 'Ruang 204' },

      { id: 'sch-8', day: 'Rabu', startTime: '07:00', endTime: '09:30', subject: 'Basis Data & SQL', teacher: 'Guru Produktif', room: 'Lab Komputer 1' },
      { id: 'sch-9', day: 'Rabu', startTime: '09:45', endTime: '11:30', subject: 'Pendidikan Pancasila', teacher: 'Guru PPKn', room: 'Ruang 204' },
      { id: 'sch-10', day: 'Rabu', startTime: '12:15', endTime: '14:00', subject: 'Keamanan Jaringan Dasar', teacher: 'Guru Produktif', room: 'Lab Jaringan 1' },

      { id: 'sch-11', day: 'Kamis', startTime: '07:00', endTime: '09:15', subject: 'Administrasi Infrastruktur Jaringan', teacher: 'Guru Produktif', room: 'Lab Jaringan 1' },
      { id: 'sch-12', day: 'Kamis', startTime: '09:30', endTime: '11:30', subject: 'Produk Kreatif & Kewirausahaan', teacher: 'Guru PKK', room: 'Ruang 204' },
      { id: 'sch-13', day: 'Kamis', startTime: '12:15', endTime: '14:15', subject: 'Matematika Terapan', teacher: 'Guru Matematika', room: 'Ruang 204' },

      { id: 'sch-14', day: 'Jumat', startTime: '07:00', endTime: '08:00', subject: 'Jumat Bersih & Literasi Pagi', teacher: 'Pengurus Kelas', room: 'Ruang 204' },
      { id: 'sch-15', day: 'Jumat', startTime: '08:15', endTime: '10:30', subject: 'Proyek Kolaborasi Web Kelas', teacher: 'Guru Produktif', room: 'Lab Komputer 2' },
      { id: 'sch-16', day: 'Jumat', startTime: '10:45', endTime: '11:45', subject: 'Pendidikan Agama & Budi Pekerti', teacher: 'Guru Agama', room: 'Ruang 204' },
    ],
    piket: [
      { day: 'Senin', focusArea: 'Papan tulis, lantai depan & merapikan meja guru', studentIds: ['s-11', 's-12', 's-13', 's-14', 's-15', 's-16', 's-17', 's-18'] },
      { day: 'Selasa', focusArea: 'Jendela kaca, rak buku & sapu area tengah', studentIds: ['s-19', 's-20', 's-21', 's-22', 's-23', 's-24', 's-25', 's-26'] },
      { day: 'Rabu', focusArea: 'Pel lantai, tempat sampah & cek kabel proyektor', studentIds: ['s-27', 's-28', 's-29', 's-30', 's-31', 's-32', 's-33', 's-34'] },
      { day: 'Kamis', focusArea: 'Lantai belakang, loker kelas & kipas angin', studentIds: ['s-35', 's-36', 's-37', 's-38', 's-39', 's-40', 's-07', 's-08'] },
      { day: 'Jumat', focusArea: 'Pembersihan menyeluruh mingguan & tanaman teras', studentIds: ['s-01', 's-02', 's-03', 's-04', 's-05', 's-06', 's-09', 's-10'] },
    ],
    tasks: [
      {
        id: 't-01',
        title: 'Konfigurasi Routing Statis & VLAN Trunking',
        subject: 'Administrasi Infrastruktur Jaringan',
        createdAt: getOffsetDateIso(-3),
        dueDate: getOffsetDateIso(2),
        description: 'Buat topologi 3 router di Packet Tracer lengkap dengan verifikasi ping antar VLAN dan laporan PDF.',
        status: 'Berjalan',
        completedByIds: [],
        history: [
          {
            id: 'th-01',
            date: getOffsetDateIso(-3),
            time: '08:15',
            actor: 'Sekretaris 1',
            action: 'Tugas Dibuat',
            detail: 'Tugas ditambahkan ke daftar kelas dengan status Belum Dimulai.',
          },
          {
            id: 'th-02',
            date: getOffsetDateIso(-2),
            time: '10:30',
            actor: 'Ketua Kelas',
            action: 'Status Diubah',
            detail: 'Status diperbarui dari Belum Dimulai menjadi Berjalan.',
          },
        ],
      },
      {
        id: 't-02',
        title: 'Desain Landing Page Portofolio Kelompok',
        subject: 'Pemrograman Web',
        createdAt: getOffsetDateIso(-1),
        dueDate: getOffsetDateIso(4),
        description: 'Implementasi layout responsif menggunakan komponen semantik dan kumpulkan tautan repositori.',
        status: 'Berjalan',
        completedByIds: [],
        history: [
          {
            id: 'th-03',
            date: getOffsetDateIso(-1),
            time: '09:00',
            actor: 'Sekretaris 2',
            action: 'Tugas Dibuat',
            detail: 'Tugas Pemrograman Web diterbitkan untuk seluruh kelas.',
          },
        ],
      },
      {
        id: 't-03',
        title: 'Normalisasi Tabel Basis Data Perpustakaan',
        subject: 'Basis Data & SQL',
        createdAt: getOffsetDateIso(-10),
        dueDate: getOffsetDateIso(-2),
        completedAt: getOffsetDateIso(-2),
        description: 'Ubah tabel unnormalized hingga bentuk 3NF beserta skrip DDL SQL.',
        status: 'Selesai',
        completedByIds: students.map((s) => s.id),
        history: [
          {
            id: 'th-04',
            date: getOffsetDateIso(-10),
            time: '07:45',
            actor: 'Sekretaris 1',
            action: 'Tugas Dibuat',
            detail: 'Tugas Basis Data & SQL ditambahkan.',
          },
          {
            id: 'th-05',
            date: getOffsetDateIso(-2),
            time: '14:20',
            actor: 'Sekretaris 1',
            action: 'Tugas Selesai',
            detail: 'Seluruh 40 siswa telah mengumpulkan tugas dan status ditandai Selesai.',
          },
        ],
      },
    ],
    transactions: [
      {
        id: 'tx-01',
        date: today,
        type: 'Masuk',
        category: 'Saldo Awal',
        description: 'Saldo kas awal kelas (40 siswa)',
        amount: 200000,
        recordedBy: 'Bendahara 1',
      },
    ],
    weeklyDuesPaidIds: [],
    announcements: [
      {
        id: 'ann-01',
        title: 'Pembaruan Daftar 40 Siswa & Struktur Pengurus Kelas',
        body: 'Data kelas telah diperbarui untuk 40 siswa. Sekretaris 1 & 2 silakan lengkapi nama masing-masing siswa pada menu Siswa & Absensi.',
        author: 'Ketua Kelas',
        date: today,
        pinned: true,
      },
    ],
    anonymousNotes: [],
    gallery: [
      {
        id: 'gal-01',
        title: 'Diskusi Proyek Pemrograman Web',
        caption: 'Sesi kolaborasi kelompok mengerjakan antarmuka aplikasi kelas di ruang belajar.',
        date: getOffsetDateIso(-2),
        imageUrl: galleryGroupProjectImg,
      },
      {
        id: 'gal-02',
        title: 'Studi Lapangan Taman Sekolah',
        caption: 'Observasi dan penyusunan catatan proyek kolaborasi lintas mata pelajaran.',
        date: getOffsetDateIso(-6),
        imageUrl: galleryFieldStudyImg,
      },
      {
        id: 'gal-03',
        title: 'Presentasi Analisis Topologi & Desain',
        caption: 'Pemaparan hasil perancangan sistem oleh perwakilan kelompok di depan kelas.',
        date: getOffsetDateIso(-10),
        imageUrl: galleryPresentationImg,
      },
      {
        id: 'gal-04',
        title: 'Suasana Belajar Pagi Kelas',
        caption: 'Kegiatan belajar mandiri sebelum sesi praktikum laboratorium dimulai.',
        date: getOffsetDateIso(-14),
        imageUrl: classBannerImg,
      },
    ],
    notifications: [
      {
        id: 'notif-01',
        title: 'Struktur 40 Siswa & Akun Pengurus Aktif',
        message:
          'Akun Ketua, Wakil Ketua, Sekretaris 1-2, dan Bendahara 1-2 siap digunakan. Silakan lengkapi nama 40 siswa di menu Siswa & Absensi.',
        category: 'Pengumuman',
        senderRole: 'Ketua Kelas',
        createdAt: `${today} · 07:00`,
        read: false,
        targetTab: 'students',
      },
      {
        id: 'notif-02',
        title: 'Iuran Kas Minggu Ini Dibuka',
        message:
          'Bendahara 1 & 2 dapat mulai mencatat pembayaran iuran mingguan 40 siswa melalui Dasbor Bendahara atau menu Kas Kelas.',
        category: 'Kas',
        senderRole: 'Bendahara 1',
        createdAt: `${today} · 07:15`,
        read: false,
        targetTab: 'treasury',
      },
    ],
  };
}
