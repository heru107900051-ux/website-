import { OfficerRole, StructureOfficerRole, UserRole } from '../types/classroom';

export const ADMIN_ROLE: OfficerRole = 'admin';

export const STRUCTURE_OFFICER_ROLES: StructureOfficerRole[] = [
  'ketua',
  'wakil',
  'sekretaris1',
  'sekretaris2',
  'bendahara1',
  'bendahara2',
];

export const OFFICER_ROLES: OfficerRole[] = [
  ADMIN_ROLE,
  ...STRUCTURE_OFFICER_ROLES,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  tamu: 'Belum Masuk',
  anggota: 'Anggota Kelas',
  admin: 'Admin Kelas',
  ketua: 'Ketua Kelas',
  wakil: 'Wakil Ketua Kelas',
  sekretaris1: 'Sekretaris 1',
  sekretaris2: 'Sekretaris 2',
  bendahara1: 'Bendahara 1',
  bendahara2: 'Bendahara 2',
};

export const ROLE_GROUPS: Record<UserRole, 'Tamu' | 'Anggota' | 'Admin' | 'Struktur'> = {
  tamu: 'Tamu',
  anggota: 'Anggota',
  admin: 'Admin',
  ketua: 'Struktur',
  wakil: 'Struktur',
  sekretaris1: 'Struktur',
  sekretaris2: 'Struktur',
  bendahara1: 'Struktur',
  bendahara2: 'Struktur',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  tamu:
    'Mode lihat saja sebelum masuk akun. Masuk dengan akun Anggota, Struktur, atau Admin untuk akses penuh sesuai peran.',
  anggota:
    'Akun siswa anggota kelas: akses Dasbor Anggota pribadi (absensi, status iuran kas, jadwal piket, progres tugas), kirim pesan anonim, dan ubah password sendiri.',
  admin:
    'Administrator sistem (di luar struktur 40 siswa): kelola pengaturan kelas, akun & PIN Admin/Struktur, akun & password seluruh Anggota, reset/backup data, serta supervisi penuh.',
  ketua:
    'Struktur inti kelas: koordinasi harian kelas, pantau absensi 40 siswa, jadwal, piket, tugas, pengumuman, moderasi galeri/pesan, dan supervisi kas.',
  wakil:
    'Struktur inti kelas: mendampingi Ketua Kelas dalam koordinasi absensi, daftar siswa, jadwal, piket, tugas, pengumuman, dan moderasi.',
  sekretaris1:
    'Struktur inti kelas: kelola absensi harian, daftar 40 siswa, jadwal pelajaran, piket kebersihan, tugas, riwayat tugas, dan pengumuman.',
  sekretaris2:
    'Struktur inti kelas: kelola absensi harian, daftar 40 siswa, jadwal pelajaran, piket kebersihan, tugas, riwayat tugas, dan pengumuman.',
  bendahara1:
    'Struktur inti kelas: kelola transaksi kas masuk/keluar, checklist iuran mingguan 40 siswa, pengumuman kas, dan ekspor laporan keuangan.',
  bendahara2:
    'Struktur inti kelas: kelola transaksi kas masuk/keluar, checklist iuran mingguan 40 siswa, pengumuman kas, dan ekspor laporan keuangan.',
};

export function isAuthenticatedRole(role: UserRole): boolean {
  return role !== 'tamu';
}

export function isMemberRole(role: UserRole): boolean {
  return role === 'anggota';
}

export function isAdminRole(role: UserRole): boolean {
  return role === 'admin';
}

export function isStructureOfficerRole(role: UserRole): boolean {
  return role !== 'tamu' && role !== 'anggota' && role !== 'admin';
}

export function isOfficerRole(role: UserRole): boolean {
  return role !== 'tamu' && role !== 'anggota';
}

export function isLeaderRole(role: UserRole): boolean {
  return role === 'ketua' || role === 'wakil';
}

export function isSecretaryRole(role: UserRole): boolean {
  return role === 'sekretaris1' || role === 'sekretaris2';
}

export function isTreasurerRole(role: UserRole): boolean {
  return role === 'bendahara1' || role === 'bendahara2';
}

export function canManageStudentsAndAttendance(role: UserRole): boolean {
  return isAdminRole(role) || isLeaderRole(role) || isSecretaryRole(role);
}

export function canManageScheduleAndPiket(role: UserRole): boolean {
  return isAdminRole(role) || isLeaderRole(role) || isSecretaryRole(role);
}

export function canManageTasks(role: UserRole): boolean {
  return isAdminRole(role) || isLeaderRole(role) || isSecretaryRole(role);
}

export function canManageTreasury(role: UserRole): boolean {
  return isAdminRole(role) || isTreasurerRole(role) || role === 'ketua';
}

export function canManageAnnouncements(role: UserRole): boolean {
  return isOfficerRole(role);
}

export function canSendNotifications(role: UserRole): boolean {
  return isOfficerRole(role);
}

export function canModerateCommunity(role: UserRole): boolean {
  return isAdminRole(role) || isLeaderRole(role) || isSecretaryRole(role);
}

export function canSendAnonymousNotes(role: UserRole): boolean {
  return isAuthenticatedRole(role);
}

export function canManageSettings(role: UserRole): boolean {
  return isAdminRole(role);
}
